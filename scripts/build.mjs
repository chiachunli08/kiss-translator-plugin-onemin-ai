#!/usr/bin/env node
// 將 src/ 的原始 Manifest、規則檔與圖示打包成根目錄的單檔 manifest.json。
// 用法：
//   node scripts/build.mjs           產生 ./manifest.json
//   node scripts/build.mjs --check   只檢查 ./manifest.json 是否與 src/ 同步（不寫入）
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const OUT = path.join(ROOT, "manifest.json");
const MAX_PACKAGE_BYTES = 2 * 1024 * 1024;
const MAX_ICON_BYTES = 256 * 1024;
const ICON_MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};
const SAFE_PATH = /^[\w./-]+$/;

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function safeRelative(relative) {
  if (
    typeof relative !== "string" ||
    !SAFE_PATH.test(relative) ||
    relative.startsWith("/") ||
    relative.split("/").some((part) => ["", ".", ".."].includes(part))
  ) {
    throw new Error(`不安全的相對路徑：${JSON.stringify(relative)}`);
  }
  return relative;
}

export function buildManifest() {
  const source = readJson(path.join(SRC, "manifest.json"));
  const entries = [];

  for (const [key, value] of Object.entries(source)) {
    if (key === "icon") {
      // 單檔外掛的圖示必須以 Base64 內嵌，不能是相對路徑。
      const iconPath = safeRelative(value);
      const bytes = fs.readFileSync(path.join(SRC, iconPath));
      const mimeType = ICON_MIME[path.extname(iconPath).toLowerCase()];
      if (!mimeType) throw new Error(`圖示格式不支援：${iconPath}`);
      if (bytes.length > MAX_ICON_BYTES)
        throw new Error(`圖示超過 256 KiB：${iconPath}`);
      entries.push([
        "icon",
        { data: bytes.toString("base64"), mimeType },
      ]);
      continue;
    }
    if (key === "services") {
      const services = value.map((service) => {
        const impl = service.implementation;
        if (impl?.kind === "declarative" && typeof impl.entry === "string") {
          const entry = safeRelative(impl.entry);
          const rules = readJson(path.join(SRC, entry));
          const { entry: _entry, ...rest } = impl;
          return {
            ...service,
            implementation: { ...rest, kind: "declarative", rules },
          };
        }
        return service;
      });
      entries.push(["services", services]);
      continue;
    }
    entries.push([key, value]);
  }

  const manifest = Object.fromEntries(entries);
  const text = JSON.stringify(manifest, null, 2) + "\n";
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes > MAX_PACKAGE_BYTES)
    throw new Error(`單檔外掛超過 2 MiB（目前 ${bytes} bytes）`);
  return { manifest, text, bytes };
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const { manifest, text, bytes } = buildManifest();
  if (process.argv.includes("--check")) {
    const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
    if (current !== text) {
      console.error("manifest.json 與 src/ 不同步，請執行：node scripts/build.mjs");
      process.exit(1);
    }
    console.log(
      `manifest.json 已同步（${manifest.id}@${manifest.version}，${bytes} bytes）`,
    );
  } else {
    fs.writeFileSync(OUT, text, "utf8");
    console.log(
      `已產生 manifest.json（${manifest.id}@${manifest.version}，${bytes} bytes）`,
    );
  }
}
