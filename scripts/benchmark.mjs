#!/usr/bin/env node
// 用你的 1min.AI API Key 實測各模型在「外掛實際使用的情境」下的延遲：
// 送出一批 6 段文字、使用 manifest.json 裡的預設聚合翻譯提示詞、開啟串流，
// 量測 TTFT（首個譯文 token 出現時間）與總完成時間，並檢查回傳是否為合法 JSON。
//
// 用法：
//   ONEMIN_API_KEY=sk-... node scripts/benchmark.mjs
//   ONEMIN_API_KEY=sk-... node scripts/benchmark.mjs --runs 3 --models qwen3.7-flash,qwen3.8-flash,gpt-6-luna
//   ONEMIN_API_KEY=sk-... node scripts/benchmark.mjs --gap 1000 --to en --target-json   # 其他選項見 --help
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
const service = manifest.services[0];
const translateRule = service.implementation.rules.handlers.translate;
const baseUrl = manifest.sharedSettings.find((f) => f.key === "baseUrl").defaultValue;

const DEFAULT_MODELS = [
  "qwen3.7-flash",
  "qwen3.8-flash",
  "gpt-6-luna",
  "gpt-4o-mini",
  "gpt-4.1-mini",
  "glm-5.3-flash",
  "deepseek-flash",
  "mistral-small-latest",
  "open-mistral-nemo",
];
const SAMPLE_TEXTS = [
  "KISS Translator is a minimalist, open-source bilingual translation extension for web pages.",
  "It supports inline translation, selection lookup, input box translation, and YouTube bilingual subtitles.",
  "Plugins are declarative JSON files, so the host can validate every network endpoint before running them.",
  "Streaming responses reduce perceived latency, especially when translating long paragraphs.",
  "Batching several paragraphs into one request cuts the number of round trips dramatically.",
  "Choose a lightweight, non-reasoning model for the best cost and speed on everyday translation.",
];

function parseArgs(argv) {
  const args = {
    runs: 3,
    gap: 600,
    models: DEFAULT_MODELS,
    to: "zh-TW",
    timeout: 60000,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") args.help = true;
    else if (a === "--runs") args.runs = Math.max(1, Number(argv[++i]) || 3);
    else if (a === "--gap") args.gap = Math.max(0, Number(argv[++i]) || 0);
    else if (a === "--to") args.to = String(argv[++i] || "zh-TW");
    else if (a === "--timeout") args.timeout = Math.max(1000, Number(argv[++i]) || 60000);
    else if (a === "--models") args.models = String(argv[++i] || "").split(",").map((s) => s.trim()).filter(Boolean);
    else {
      console.error(`未知參數：${a}（使用 --help 查看用法）`);
      process.exit(2);
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log(`用法：ONEMIN_API_KEY=sk-... node scripts/benchmark.mjs [選項]

選項：
  --models a,b,c   要測試的模型 IDs（預設：${DEFAULT_MODELS.join(", ")}）
  --runs N         每個模型測幾次，取中位數（預設 3）
  --gap MS         每次請求之間的間隔毫秒（預設 600，避免撞到每分鐘 60 次限速）
  --to LANG        目標語言（預設 zh-TW）
  --timeout MS     單次請求逾時毫秒（預設 60000）

提示：請用和 KISS Translator 相同的網路環境執行，結果才有參考價值。`);
  process.exit(0);
}

const apiKey = process.env.ONEMIN_API_KEY || process.env.API_KEY;
if (!apiKey) {
  console.error("缺少 API Key：請設定環境變數 ONEMIN_API_KEY，例如：\n  ONEMIN_API_KEY=sk-... node scripts/benchmark.mjs");
  process.exit(2);
}

// 與宿主相同的模板展開規則：整行只有空 placeholder 時移除該行，其餘替換成字面值。
function renderTemplate(template, values) {
  return String(template ?? "")
    .replace(/^[ \t]*\{\{([A-Za-z][\w]*)\}\}[ \t]*(?:\r?\n|$)/gm, (match, key) =>
      Object.hasOwn(values, key) && (values[key] ?? "") === "" ? "" : match,
    )
    .replace(/\{\{([A-Za-z][\w]*)\}\}/g, (match, key) =>
      Object.hasOwn(values, key) ? String(values[key] ?? "") : match,
    );
}

// 依 manifest 的宣告式規則解析 parameters（僅支援本外掛用到的 $if/startsWith/$ref/omitIfEmpty）。
function resolveRule(node, config) {
  if (node === null || typeof node !== "object") return node;
  if (Array.isArray(node)) return node.map((v) => resolveRule(v, config));
  if (Object.hasOwn(node, "$if")) {
    const cond = node.$if;
    const raw = cond.$ref.split(".").slice(1).reduce((o, k) => o?.[k], config);
    const norm = (v) => (cond.caseInsensitive && typeof v === "string" ? v.trim().toLowerCase() : v);
    let ok = raw;
    if (Object.hasOwn(cond, "equals")) ok = norm(raw) === norm(cond.equals);
    else if (Object.hasOwn(cond, "in")) ok = typeof raw === "string" && cond.in.some((v) => norm(v) === norm(raw));
    else if (Object.hasOwn(cond, "startsWith")) ok = typeof raw === "string" && cond.startsWith.some((p) => norm(raw).startsWith(norm(p)));
    const branch = ok ? "then" : "else";
    return Object.hasOwn(node, branch) ? resolveRule(node[branch], config) : undefined;
  }
  if (Object.hasOwn(node, "$ref")) {
    const value = node.$ref.split(".").slice(1).reduce((o, k) => o?.[k], config);
    if (node.omitIfEmpty && (value === undefined || value === null || value === "")) return undefined;
    if (node.omitValues?.includes(value)) return undefined;
    return value;
  }
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    const resolved = resolveRule(v, config);
    if (resolved !== undefined) out[k] = resolved;
  }
  return out;
}

function buildBody(model) {
  const preset = service.defaultPrompts.batch[0];
  const values = {
    title: "",
    description: "",
    summary: "",
    context: "",
    glossary: "",
    tone: "",
    to: args.to,
    segments: JSON.stringify(SAMPLE_TEXTS.map((text, i) => ({ id: String(i), text }))),
  };
  const messages = [
    { role: "system", content: renderTemplate(preset.systemPrompt, values) },
    { role: "user", content: renderTemplate(preset.userPrompt, values) },
  ];
  const parameters = resolveRule(translateRule.request.parameters || {}, {
    model,
    translationTemperature: service.settings.find((s) => s.key === "translationTemperature").defaultValue,
  });
  return { model, messages, ...parameters, stream: true };
}

async function measure(model) {
  const body = buildBody(model);
  const started = performance.now();
  const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(args.timeout),
  });
  if (!res.ok) {
    let detail = "";
    try {
      const j = await res.json();
      detail = j?.error?.message || j?.error?.code || "";
    } catch {}
    const err = new Error(`HTTP ${res.status}${detail ? `: ${detail}` : ""}`);
    err.httpStatus = res.status;
    throw err;
  }
  let ttft = null;
  let content = "";
  let reasoning = "";
  let sawDone = false;
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    let idx;
    while ((idx = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") {
        sawDone = true;
        continue;
      }
      let json;
      try {
        json = JSON.parse(data);
      } catch {
        continue;
      }
      const delta = json?.choices?.[0]?.delta;
      if (delta?.content) {
        if (ttft === null) ttft = performance.now() - started;
        content += delta.content;
      }
      if (delta?.reasoning_content) reasoning += delta.reasoning_content;
    }
  }
  const total = performance.now() - started;
  let valid = false;
  try {
    const parsed = JSON.parse(content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
    valid = Array.isArray(parsed) && parsed.length === SAMPLE_TEXTS.length &&
      parsed.every((it) => typeof it?.text === "string" && it.text.trim());
  } catch {}
  return { ttft: ttft ?? total, total, chars: content.length, reasoningChars: reasoning.length, valid, sawDone };
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const fmtMs = (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
for (const model of args.models) {
  const runs = [];
  const errors = [];
  for (let i = 0; i < args.runs; i++) {
    try {
      runs.push(await measure(model));
    } catch (err) {
      errors.push(err?.message || String(err));
      if (err?.httpStatus === 401) {
        console.error("API Key 無效（HTTP 401），中止。");
        process.exit(1);
      }
      // 429 的時候多等一點，讓後續模型仍有機會完成
      if (err?.httpStatus === 429) await sleep(2000);
    }
    if (i < args.runs - 1 || model !== args.models.at(-1)) await sleep(args.gap);
  }
  const ok = runs.length > 0;
  results.push({
    model,
    ok,
    ttft: ok ? median(runs.map((r) => r.ttft)) : null,
    total: ok ? median(runs.map((r) => r.total)) : null,
    chars: ok ? Math.round(median(runs.map((r) => r.chars))) : null,
    valid: runs.filter((r) => r.valid).length,
    passed: runs.length,
    reasoning: runs.some((r) => r.reasoningChars > 0),
    errors,
  });
  const r = results.at(-1);
  console.log(
    r.ok
      ? `✓ ${model}: TTFT ${fmtMs(r.ttft)} / 總計 ${fmtMs(r.total)} / JSON 合法 ${r.valid}/${r.passed}${r.reasoning ? " / 含思考" : ""}${r.errors.length ? ` / 失敗 ${r.errors.length}` : ""}`
      : `✗ ${model}: ${r.errors[0]}`,
  );
}

results.sort((a, b) => (a.ok === b.ok ? (a.total ?? Infinity) - (b.total ?? Infinity) : a.ok ? -1 : 1));
console.log("\n=== 排名（依總完成時間中位數，越快越前）===");
console.log("模型".padEnd(30), "TTFT".padEnd(10), "總時間".padEnd(10), "輸出字元", "JSON", "備註");
for (const r of results) {
  console.log(
    r.model.padEnd(30),
    (r.ok ? fmtMs(r.ttft) : "-").padEnd(10),
    (r.ok ? fmtMs(r.total) : "-").padEnd(10),
    String(r.chars ?? "-").padEnd(8),
    r.ok ? `${r.valid}/${r.passed}` : "-",
    r.ok
      ? [r.reasoning && "有思考內容（較慢）", r.errors.length && `另有 ${r.errors.length} 次失敗`].filter(Boolean).join("；")
      : r.errors[0],
  );
}
console.log("\n提示：把最快的模型填入 KISS Translator 的「文字模型」欄位；TTFT 是首個譯文 token 的時間，總時間是完整譯文完成時間。");
