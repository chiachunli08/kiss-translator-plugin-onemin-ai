import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildManifest } from "../scripts/build.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifestText = fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8");
const manifest = JSON.parse(manifestText);
const service = manifest.services[0];
const rules = service.implementation.rules;
const LOCALES = ["zh", "en", "zh_TW", "ja", "ko", "tr", "vi", "ru"];
const TEMP_MODELS_YES = [
  "gpt-3.5-turbo",
  "gpt-4-turbo",
  "gpt-4.1-mini",
  "gpt-4o-mini",
  "GPT-4.1-MINI",
  "qwen-plus",
  "qwen3.8-max",
  "mistral-large-latest",
  "magistral-small-latest",
  "ministral-14b-latest",
  "open-mistral-nemo",
  "meta/muse-spark-1.1",
  "meta/muse-ember",
];
const TEMP_MODELS_NO = [
  "gpt-5",
  "gpt-5.6-sol",
  "gpt-6-luna",
  "gpt-6.3-astra",
  "o3",
  "o3-mini",
  "deepseek-flash",
  "deepseek-v4-pro",
  "glm-5",
  "glm-5.3-flash",
  "moonshotai/kimi-k2.6",
  "moonshotai/kimi-k3.1-pro",
  "some-custom-model",
  "",
];

test("manifest.json 與 src/ 同步且為可匯入的單檔外掛", () => {
  const built = buildManifest();
  assert.equal(built.text, manifestText, "請執行 node scripts/build.mjs 重新產生");
  assert.ok(Buffer.byteLength(manifestText, "utf8") <= 2 * 1024 * 1024);
  assert.equal(manifest.id, "onemin-ai");
  assert.match(manifest.id, /^[a-z][a-z0-9-]{1,100}$/);
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(manifest.apiVersion, 3);
  assert.equal(manifest.freeTier, "quota-limited");
  assert.equal(Object.hasOwn(manifest, "manifestVersion"), false);
  assert.equal(Object.hasOwn(manifest, "rulesVersion"), false);
  for (const s of manifest.services) {
    assert.equal(s.implementation.kind, "declarative");
    assert.ok(s.implementation.rules && typeof s.implementation.rules === "object");
    assert.equal(s.implementation.entry, undefined);
  }
});

test("圖示為內嵌 PNG（128x128）且未超過 256 KiB", () => {
  assert.equal(manifest.icon.mimeType, "image/png");
  const bytes = Buffer.from(manifest.icon.data, "base64");
  assert.ok(bytes.length > 0 && bytes.length <= 256 * 1024);
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(bytes.readUInt32BE(16), 128);
  assert.equal(bytes.readUInt32BE(20), 128);
});

test("網路權限僅包含 1min.AI，且金鑰只經 $secret 引用", () => {
  assert.deepEqual(manifest.permissions, {
    network: ["https://api.1min.ai"],
    endpointFields: ["baseUrl"],
  });
  const apiKey = manifest.sharedSettings.find((f) => f.key === "apiKey");
  assert.equal(apiKey.type, "password");
  assert.equal(apiKey.isSecret, true);
  assert.equal(apiKey.required, true);
  assert.equal(apiKey.defaultValue, undefined);
  assert.ok(!manifestText.includes("sk-"));
  for (const handler of Object.values(rules.handlers)) {
    assert.deepEqual(handler.request.auth, {
      type: "bearer",
      secret: { $secret: "apiKey" },
    });
    assert.deepEqual(handler.request.baseUrl, { $ref: "config.baseUrl" });
    assert.deepEqual(handler.request.model, { $ref: "config.model" });
    assert.equal(handler.protocol, "openai-chat-completions");
  }
});

test("四個 handler 與能力宣告一一對應", () => {
  assert.equal(rules.format, "protocol");
  assert.deepEqual(Object.keys(rules.handlers).sort(), [
    "chat",
    "dictionary",
    "segmentSubtitle",
    "translate",
  ]);
  for (const [name, descriptor] of Object.entries(service.capabilities)) {
    assert.equal(descriptor.handler, name);
    assert.equal(rules.handlers[descriptor.handler].task, name);
  }
  assert.deepEqual(service.capabilities, {
    chat: { handler: "chat", inputModalities: ["text"], outputModes: ["complete", "stream"] },
    translate: { handler: "translate", batch: { supported: true }, outputModes: ["complete", "stream"] },
    dictionary: { handler: "dictionary", outputModes: ["complete", "stream"] },
    segmentSubtitle: { handler: "segmentSubtitle", outputModes: ["complete"] },
  });
  for (const [name, handler] of Object.entries(rules.handlers)) {
    const allowed = ["protocol", "task", "request"];
    assert.ok(Object.keys(handler).every((k) => allowed.includes(k)), name);
    assert.ok(
      Object.keys(handler.request).every((k) =>
        ["baseUrl", "model", "auth", "parameters"].includes(k),
      ),
      name,
    );
  }
});

test("模型目錄：58 個目前可用的文件列出模型、允許自訂、預設模型在目錄內", () => {
  assert.equal(service.id, "chat-completions");
  assert.equal(service.modelField, "model");
  assert.equal(service.allowCustomModel, true);
  assert.equal(service.models.length, 58);
  assert.equal(new Set(service.models.map((m) => m.id)).size, 58);
  assert.ok(service.models.every((m) => typeof m.id === "string" && m.id && m.name === m.id));
  const modelSetting = service.settings.find((s) => s.key === "model");
  assert.equal(modelSetting.type, "text");
  assert.equal(modelSetting.required, true);
  assert.equal(modelSetting.defaultValue, "qwen3.7-flash");
  assert.ok(service.models.some((m) => m.id === modelSetting.defaultValue));
  for (const id of [
    "gpt-4.1-mini", "gpt-4o-mini", "gpt-5.4-nano", "gpt-5.6-sol", "gpt-6-luna", "gpt-6.3-astra",
    "deepseek-flash", "deepseek-v4-pro",
    "qwen-flash", "qwen3.7-flash", "qwen3.8-flash", "qwen4-max",
    "glm-5", "glm-5.3-flash",
    "mistral-large-4", "open-mistral-nemo",
    "moonshotai/kimi-k2.6", "moonshotai/kimi-k3.1-pro",
    "meta/muse-wonder", "meta/muse-ember",
  ]) {
    assert.ok(service.models.some((m) => m.id === id), `缺少模型 ${id}`);
  }
});

test("baseUrl 預設指向 1min.AI 的 OpenAI 相容端點", () => {
  const baseUrl = manifest.sharedSettings.find((f) => f.key === "baseUrl");
  assert.equal(baseUrl.defaultValue, "https://api.1min.ai/openai/v1");
  assert.equal(baseUrl.required, true);
  // 宿主會在 baseUrl 後接 /chat/completions
  assert.equal(
    `${baseUrl.defaultValue.replace(/\/+$/, "")}/chat/completions`,
    "https://api.1min.ai/openai/v1/chat/completions",
  );
});

test("temperature 僅對已知接受此參數的模型家族送出", () => {
  const evaluate = (node, config) => {
    if (node === null || typeof node !== "object") return node;
    if (Array.isArray(node)) return node.map((v) => evaluate(v, config));
    if (Object.hasOwn(node, "$if")) {
      const cond = node.$if;
      const raw = cond.$ref.split(".").slice(1).reduce((o, k) => o?.[k], config);
      const norm = (v) => (cond.caseInsensitive && typeof v === "string" ? v.trim().toLowerCase() : v);
      let ok;
      if (Object.hasOwn(cond, "equals")) ok = norm(raw) === norm(cond.equals);
      else if (Object.hasOwn(cond, "in")) ok = typeof raw === "string" && cond.in.some((i) => norm(i) === norm(raw));
      else if (Object.hasOwn(cond, "startsWith")) ok = typeof raw === "string" && cond.startsWith.some((p) => norm(raw).startsWith(norm(p)));
      else ok = raw;
      const branch = ok ? "then" : "else";
      return Object.hasOwn(node, branch) ? evaluate(node[branch], config) : undefined;
    }
    if (Object.hasOwn(node, "$ref")) {
      const value = node.$ref.split(".").slice(1).reduce((o, k) => o?.[k], config);
      if (node.omitIfEmpty && (value === undefined || value === null || value === "")) return undefined;
      if (node.omitValues?.includes(value)) return undefined;
      return value;
    }
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      const resolved = evaluate(v, config);
      if (resolved !== undefined) out[k] = resolved;
    }
    return out;
  };
  const paramsFor = (model, translationTemperature = 0.2) =>
    evaluate(rules.handlers.translate.request.parameters, {
      model,
      translationTemperature,
    });
  for (const model of TEMP_MODELS_YES) {
    assert.deepEqual(paramsFor(model), { temperature: 0.2 }, model);
  }
  for (const model of TEMP_MODELS_NO) {
    assert.deepEqual(paramsFor(model), {}, model);
  }
  // 預設模型 qwen3.7-flash 屬於會送出溫度的 Qwen 系列
  assert.deepEqual(paramsFor("qwen3.7-flash", 0), { temperature: 0 });
  assert.deepEqual(paramsFor("gpt-4o-mini", null), {});
  // 其餘 handler 永不送 temperature
  for (const name of ["chat", "dictionary", "segmentSubtitle"]) {
    assert.equal(rules.handlers[name].request.parameters, undefined, name);
  }
  // 條件運算子符合 Plugin API 3：startsWith 白名單 ≤ 64 項
  const condition = rules.handlers.translate.request.parameters.temperature.$if;
  assert.equal(condition.$ref, "config.model");
  assert.ok(Array.isArray(condition.startsWith));
  assert.ok(condition.startsWith.length > 0 && condition.startsWith.length <= 64);
  assert.equal(condition.caseInsensitive, true);
});

test("預設提示詞涵蓋批次、單句、詞典與字幕，且協議一致", () => {
  const prompts = service.defaultPrompts;
  assert.deepEqual(Object.keys(prompts).sort(), ["batch", "dictionary", "nobatch", "subtitle"]);
  for (const [slot, list] of Object.entries(prompts)) {
    assert.ok(Array.isArray(list) && list.length === 1, slot);
    const prompt = list[0];
    assert.equal(prompt.id, "default");
    assert.ok(prompt.name.trim());
    assert.ok(typeof prompt.systemPrompt === "string" || typeof prompt.userPrompt === "string");
    assert.ok(prompt.nameI18n.zh_TW?.trim());
    assert.ok(prompt.nameI18n.en?.trim());
  }
  assert.equal(prompts.batch[0].protocol, "json");
  assert.equal(prompts.nobatch[0].protocol, "text");
  assert.match(prompts.batch[0].userPrompt, /\{\{segments\}\}/);
  assert.match(prompts.nobatch[0].userPrompt, /\{\{text\}\}/);
  assert.match(prompts.dictionary[0].userPrompt, /\{\{text\}\}/);
  assert.match(prompts.subtitle[0].systemPrompt, /\{\{to\}\}/);
});

test("八種語言的介面文案齊全（名稱、描述、欄位標籤與說明）", () => {
  const checkMap = (obj, label) => {
    for (const locale of LOCALES) {
      assert.equal(typeof obj?.[locale], "string", `${label}.${locale}`);
      assert.ok(obj[locale].trim(), `${label}.${locale} 為空`);
    }
    for (const key of Object.keys(obj)) assert.ok(LOCALES.includes(key), `${label} 多餘語言 ${key}`);
  };
  checkMap(manifest.nameI18n, "nameI18n");
  checkMap(manifest.descriptionI18n, "descriptionI18n");
  checkMap(service.nameI18n, "service.nameI18n");
  for (const field of [...manifest.sharedSettings, ...service.settings]) {
    checkMap(field.labelI18n, `${field.key}.labelI18n`);
    assert.equal(field.label, field.labelI18n.zh_TW, `${field.key}.label 應與 zh_TW 一致`);
    if (field.helpText !== undefined) {
      checkMap(field.helpTextI18n, `${field.key}.helpTextI18n`);
      assert.equal(field.helpText, field.helpTextI18n.zh_TW);
    }
  }
  const stripLinks = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  for (const locale of LOCALES) {
    assert.ok(
      [...stripLinks(manifest.descriptionI18n[locale])].length <= 1000,
      `descriptionI18n.${locale} 超過 1000 字`,
    );
  }
  // 描述中的連結必須是絕對 HTTP(S) 網址
  for (const locale of LOCALES) {
    for (const m of manifest.descriptionI18n[locale].matchAll(/\]\(([^)]+)\)/g)) {
      assert.match(m[1], /^https:\/\//, `descriptionI18n.${locale} 連結 ${m[1]}`);
    }
  }
});

test("translationTemperature 欄位限制與可見能力正確", () => {
  const field = service.settings.find((s) => s.key === "translationTemperature");
  assert.equal(field.type, "number");
  assert.equal(field.defaultValue, 0);
  assert.equal(field.min, 0);
  assert.equal(field.max, 2);
  assert.deepEqual(field.visibleForCapabilities, ["translate"]);
  assert.ok(!field.required);
  const sharedKeys = manifest.sharedSettings.map((s) => s.key);
  const serviceKeys = service.settings.map((s) => s.key);
  assert.equal(new Set([...sharedKeys, ...serviceKeys]).size, sharedKeys.length + serviceKeys.length);
  assert.deepEqual(sharedKeys, ["baseUrl", "apiKey"]);
  assert.deepEqual(serviceKeys, ["model", "translationTemperature"]);
});
