# 1min.AI 插件 for KISS Translator（簡約翻譯）

這是一個給 [KISS Translator（簡約翻譯）](https://kiss-translator.rayjar.com/) 使用的**純宣告式單檔 JSON 介面插件**，透過 [1min.AI](https://1min.ai/zh-TW/free-ai-api-for-developers) 的 **OpenAI 相容端點**（`https://api.1min.ai/openai/v1`）使用你的 1min.AI API Key 進行：

- 網頁雙語對照翻譯（批次 JSON 與單段文字、完整與串流）
- 對話（Chat）
- 劃詞 AI 詞典
- YouTube 字幕 AI 斷句

> 外掛 ID：`onemin-ai`　版本：`1.0.0`　Plugin API：`3`（需 KISS Translator **v2.2.9 以上**，建議 v2.2.10+）

---

## 功能一覽

| 能力 | 說明 | 輸出模式 |
| --- | --- | --- |
| `translate` | 網頁雙語翻譯；支援聚合批次（JSON）與單段（文字），自動帶入術語表、上下文、語氣與文件資訊 | 完整 / 串流 |
| `chat` | 一般對話 | 完整 / 串流 |
| `dictionary` | 劃詞查詞／AI 詞典（自動判斷查詞或整句翻譯） | 完整 / 串流 |
| `segmentSubtitle` | YouTube 字幕斷句與翻譯 | 完整 |

一個服務實例（`chat-completions`）同時提供以上四種能力，可分別在實例中開關；不需要為每個能力重複建立實例。

---

## 需求

1. **KISS Translator v2.2.9 或更新版本**（插件 API 3）。舊版宿主不支援 `apiVersion: 3`，請先更新擴充功能。
2. 一個 **1min.AI 帳號與 API Key**：
   - 前往 [app.1min.ai](https://app.1min.ai/) 註冊／登入（免費額度會在建立 API Key 時綁定到團隊帳號）。
   - 在帳號／團隊設定中建立 **API Key**。
   - 金鑰只會存在你的瀏覽器設定中，並由插件以 `Authorization: Bearer <API Key>` 送往 `https://api.1min.ai`。

---

## 安裝

### 方法 A：本機匯入單檔 JSON（最快）

1. 下載本專案根目錄的 [`manifest.json`](./manifest.json)。
2. 開啟 KISS Translator 的 **設定 → 接口插件**。
3. 點「**匯入 JSON**」，選擇 `manifest.json`。
4. 插件列表會出現「**1min.AI**」（標示「限額免費」）。

> 請匯入**根目錄**的 `manifest.json`。這是已內嵌規則與圖示的單檔版本（約 48 KB），`src/` 目錄只是原始碼，不是插件包。

### 方法 B：從 GitHub 或 HTTPS JSON 安裝

若你把這個專案推到公開 GitHub 儲存庫（根目錄要有 `manifest.json`），可在「接口插件」頁輸入：

- GitHub 專案網址：`https://github.com/<你的帳號>/<repo>`（勿用 `tree` 或子目錄網址）
- 或直接托管的 HTTPS JSON 網址

KISS Translator 會讀取倉庫預設分支根目錄的 `manifest.json`。

---

## 建立服務實例並開始使用

1. 開啟 **設定 → 服務配置 → 新增 → 插件接口**，選擇「**1min.AI**」的「**對話與翻譯（LLM）**」。
2. 填寫：
   - **API 基礎位址**：保持預設 `https://api.1min.ai/openai/v1`
   - **1min.AI API Key**：貼上你的金鑰
   - **文字模型**：預設 `gpt-4.1-mini`（可從清單選或直接輸入其他模型 ID）
3. 儲存後，在實例下方進行**能力測試**：
   - `chat`：輸入 `Hello` → 應回覆文字。
   - `translate`：輸入 `Hello` → 應得到中文翻譯。
   - 分別關閉／開啟串流測試一次。
4. 到「網頁翻譯／劃詞翻譯／字幕／詞典／AI 翻譯」等場景，選擇剛剛建立的 1min.AI 實例即可。

> 切換模型或修改設定後，別忘了在場景中也選用同一個實例；既有實例不會因插件模板更新而自動改變。

---

## 設定欄位

| 欄位 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `baseUrl`（API 基礎位址） | 文字 | `https://api.1min.ai/openai/v1` | 必須包含 `/openai/v1`，**不要**填到 `/chat/completions`。插件會自動接上 `/chat/completions`。 |
| `apiKey`（1min.AI API Key） | 密碼（密文） | 無 | 必填。只以密文保存於本機，請求時作為 Bearer 權杖注入。 |
| `model`（文字模型） | 文字 | `gpt-4.1-mini` | 必填。可從 73 個文件列出的模型選，或自訂模型 ID。 |
| `translationTemperature`（翻譯採樣溫度） | 數字（0–2） | `0` | 只在 `translate` 能力顯示；僅對支援 `temperature` 的模型送出（見下方說明）。 |

---

## 模型

預設模型為 **`gpt-4.1-mini`**（速度快、成本低、多語翻譯穩定）。插件內建 1min.AI 文件列出的 73 個文字模型（2026-12 整理），並允許自訂模型 ID：

| 供應商 | 模型 ID |
| --- | --- |
| OpenAI GPT-3.5 / GPT-4 | `gpt-3.5-turbo`、`gpt-4-turbo`、`gpt-4.1`、`gpt-4.1-mini`、`gpt-4.1-nano`、`gpt-4o`、`gpt-4o-mini` |
| OpenAI GPT-5 | `gpt-5`、`gpt-5-mini`、`gpt-5-nano`、`gpt-5.1`、`gpt-5.2`、`gpt-5.4`、`gpt-5.4-mini`、`gpt-5.4-nano`、`gpt-5.5`、`gpt-5.6-luna`、`gpt-5.6-terra`、`gpt-5.6-sol` |
| OpenAI GPT-6 / o3 | `gpt-6-astra`、`gpt-6-sol`、`gpt-6-luna`、`gpt-6.1-sol`、`gpt-6.1-terra`、`gpt-6.2-astra`、`gpt-6.2-sol`、`gpt-6.3-astra`、`o3`、`o3-mini` |
| DeepSeek | `deepseek-flash`、`deepseek-v4-pro` |
| Alibaba Qwen | `qwen-flash`、`qwen-plus`、`qwen-max`、`qwen-vl-plus`、`qwen-vl-max`、`qwen3-max`、`qwen3-8b`、`qwen3-vl-flash`、`qwen3-vl-plus`、`qwen3.6-flash`、`qwen3.6-max-preview`、`qwen3.6-plus`、`qwen3.7-flash`、`qwen3.7-max`、`qwen3.7-plus`、`qwen3.8-flash`、`qwen3.8-max`、`qwen4-max` |
| Z.AI GLM | `glm-5`、`glm-5.1`、`glm-5.2`、`glm-5.3`、`glm-5.3-flash` |
| Mistral | `magistral-medium-latest`、`magistral-small-latest`、`ministral-14b-latest`、`mistral-large-2512`、`mistral-large-4`、`mistral-large-latest`、`mistral-medium-3-5`、`mistral-medium-latest`、`mistral-small-2603`、`mistral-small-latest`、`open-mistral-nemo` |
| Kimi（OpenRouter） | `moonshotai/kimi-k2.6`、`moonshotai/kimi-k2.7-code`、`moonshotai/kimi-k3.1-pro` |
| Muse（OpenRouter） | `meta/muse-spark-1.1`、`meta/muse-spark-1.2`、`meta/muse-spark-1.3`、`meta/muse-wonder`、`meta/muse-ember` |

**實際可用清單以 1min.AI 的 `/openai/v1/models` 為準**（模型可能下架或依帳號方案而異）。可用下列指令查詢：

```sh
curl -s https://api.1min.ai/openai/v1/models \
  -H "Authorization: Bearer $ONEMIN_API_KEY"
```

把回傳的 `id` 直接填入「文字模型」欄位即可（即使不在上面的清單中）。

> 模型供應商與方案會影響免費額度消耗速度。若只是想省額度，可先試 `gpt-4.1-mini`、`deepseek-flash`、`qwen-flash` 等較輕量的模型。

---

## 請求參數與相容性處理

插件透過 1min.AI 的 OpenAI 相容 Chat Completions 端點呼叫：

```
POST https://api.1min.ai/openai/v1/chat/completions
Authorization: Bearer <API Key>
Content-Type: application/json
```

請求主體只包含：

```json
{ "model": "<模型 ID>", "messages": [ ... ], "stream": false }
```

- **不送出** `reasoning_effort`、`response_format`、`top_p`、`stop`、`frequency_penalty`、`presence_penalty`、`max_tokens`、`max_completion_tokens` 等選填欄位，沿用 1min.AI 與各模型的預設值，避免不相容的參數造成 400 錯誤。
- 翻譯結果的 JSON 陣列是靠提示詞要求模型輸出，不依賴 `response_format`（1min.AI 的 Kimi 等模型不支援 JSON mode）。
- 推理模型的思考內容（`reasoning_content`）會與正文（`content`）分開處理：正文用於翻譯／回答，思考內容只在對話介面作為推理增量顯示。

### 翻譯採樣溫度（`temperature`）

1min.AI 的 OpenAI 相容端點對某些模型**會直接拒絕** `temperature` 等取樣參數。插件只對「已知接受 `temperature`」的模型送出此參數，其他模型自動省略（不影響翻譯功能，只是沿用模型預設溫度）：

| 會送出 `temperature`（`translationTemperature` 預設 `0`） | 自動省略 `temperature` |
| --- | --- |
| `gpt-3.5*`、`gpt-4*`（GPT-3.5 / GPT-4 / GPT-4o / GPT-4.1 系列） | `gpt-5*`、`gpt-6*`、`o3*`（OpenAI 推理模型） |
| `qwen*`（Qwen 全系列） | `deepseek-*`（DeepSeek） |
| `mistral*`、`magistral*`、`ministral*`、`open-mistral*`（Mistral 系列） | `glm-*`（Z.AI GLM） |
| `meta/muse*`（Muse 系列） | `moonshotai/kimi-*`（Kimi）與所有自訂模型 ID |

大小寫不拘。這項條件判斷使用 Plugin API 3 的 `$if` + `startsWith` 運算子，全部由宿主安全宣告式解析，沒有可執行腳本。

---

## 預設提示詞

插件公開四組預設提示詞（可在接口插件頁唯讀預覽，採自 KISS Translator 官方插件庫的通用模板）：

| 槽位 | 名稱 | 協議 | 用途 |
| --- | --- | --- | --- |
| `batch` | 聚合翻譯 | JSON | 批次翻譯多段文字，維持穩定 ID |
| `nobatch` | 單段翻譯 | 文字 | 未開啟聚合時逐段翻譯 |
| `dictionary` | 標準詞典 | — | 單字／片語詞典分析，長句自動轉為純翻譯 |
| `subtitle` | 字幕斷句 | — | 將逐字字幕合併為雙語字幕段落 |

若你已在「提示詞管理」建立自訂提示詞，實例設定中選擇的提示詞優先；插件預設提示詞只作為未指定時的後備。

---

## 限制與注意事項

- **僅支援文字**：1min.AI 的 OpenAI 相容端點目前所有模型（包含名稱含 `vl` 的 Qwen 視覺模型）都只接受文字輸入，因此本插件**不提供圖片 OCR／圖片翻譯**能力。
- **Claude、Gemini 等模型不在此端點**：1min.AI 原生 `/api/chat-with-ai` 端點上的一些模型（例如 Claude、Gemini 系列）並未列入 `/openai/v1/models`。若日後 1min.AI 將它們加入 OpenAI 相容端點，可直接在模型欄輸入其 ID 使用，無需修改插件。
- **免費額度有限**：`freeTier` 標示為「限額免費」。1min.AI 的免費額度、可用模型與速率限制（OpenAI 相容端點文件為每使用者每分鐘 60 次請求）依其方案與當時政策而定，用完後需在 1min.AI 調整方案。
- **推理模型較慢且耗額度**：`gpt-5*`、`gpt-6*`、`o3*`、DeepSeek、GLM、Kimi 等預設可能帶思考流程，回應較慢、消耗較多額度；網頁批次翻譯建議使用 `gpt-4.1-mini`、`deepseek-flash`、`qwen-flash` 等非推理或輕量模型。
- **內容審核**：依 1min.AI 文件，OpenAI 內容審核會套用於所有供應商，文字也會送往 OpenAI 進行審核。
- **隱私**：輸入訊息、模型輸出與用量紀錄會保留在 1min.AI 的紀錄中，依其保留政策處理；請勿翻譯高度敏感內容。
- **批次大小**：1min.AI 限制單次請求最多 200 則訊息、總字元數 100,000。若一次批次過大或模型上下文較小，請在 KISS Translator 的翻譯設定中調低批次大小。

---

## 疑難排解

| 現象 | 可能原因與處理方式 |
| --- | --- |
| 安裝時顯示 `SDK_VERSION_UNSUPPORTED` 或無法辨識插件 | KISS Translator 版本低於 v2.2.9，請先更新擴充功能。 |
| 測試時出現 `HTTP 401` / `invalid_api_key` | API Key 錯誤、已撤銷或未啟用；請重新在 app.1min.ai 建立金鑰並貼上（注意不要有多餘空白）。 |
| `HTTP 404` / 找不到模型 | 模型 ID 不在目前帳號可用清單；用 `/openai/v1/models` 查詢正確 ID，或改用 `gpt-4.1-mini`。 |
| `HTTP 429` / `insufficient_quota` / `RATE_LIMITED` | 免費額度不足或超過速率限制；請稍後再試、降低批次大小，或檢查 1min.ai 帳號額度。 |
| `HTTP 400`（參數錯誤） | 確認「API 基礎位址」只填到 `/openai/v1`；若是自訂模型 ID，清除「翻譯採樣溫度」或改用清單內的模型。 |
| 翻譯回傳 `INCOMPLETE_RESPONSE`（`length`） | 模型輸出被長度上限截斷（常見於推理模型把額度用在思考）；改用非推理模型或縮小批次。 |
| 串流中斷／`Stream ended without a normal terminator` | 網路中斷或 1min.AI 串流未正常結束；插件會拒絕把不完整結果當成成功，重試即可。 |
| 更新插件後行為沒變 | 模板更新不會改動既有實例；請在「服務配置」使用「升級服務實例」或重新建立實例。 |

---

## 開發

```sh
# 重新產生根目錄單檔 manifest.json（由 src/ 內嵌規則與圖示）
npm run build

# 檢查 manifest.json 是否與 src/ 同步，並執行離線測試
npm run check
```

目錄結構：

```text
.
├── manifest.json            # 建置產物：可直接匯入的單檔插件（內嵌 rules 與 Base64 圖示）
├── package.json
├── scripts/
│   ├── build.mjs            # 由 src/ 產生 manifest.json（支援 --check）
│   └── make-icon.py         # 產生 src/assets/icon.png（開發用）
├── src/                     # 原始碼
│   ├── manifest.json        # 插件 Manifest（icon 為路徑、rules 以 entry 引用）
│   ├── services/chat.json   # openai-chat-completions 協議規則
│   └── assets/icon.png      # 128×128 圖示
└── tests/plugin.test.mjs    # 離線結構與條件規則測試（node --test）
```

- 修改 `src/` 後請執行 `npm run build` 更新根目錄 `manifest.json`，並遞增 `version`（三段數字）。
- 規則全部是純宣告式 JSON（`format: "protocol"` + `openai-chat-completions`），沒有 `.js` 腳本，符合 Manifest V3 與 Chrome Web Store 政策。
- 本插件已在 KISS Translator v2.2.10 原始碼的宿主 SDK（`parseProviderJson`、`runDeclarative`、`withDefaultPromptInput`）上以模擬 HTTP 傳輸完成完整、串流、批次、詞典、字幕與錯誤格式驗證；發佈前仍建議用真實 API Key 在瀏覽器中各測試一次。

---

## 授權與資料來源

- 本插件以 [MIT License](./LICENSE) 釋出。
- 預設提示詞取自 [fishjar/kiss-translator-plugins](https://github.com/fishjar/kiss-translator-plugins)（MIT）的通用翻譯／詞典／字幕模板。
- 1min.AI API 規格參考：[OpenAI-compatible API](https://docs.1min.ai/docs/api/openai-compatible)、[Chat with AI API](https://docs.1min.ai/docs/api/chat-with-ai-api)、[免費 AI API 給開發者](https://1min.ai/zh-TW/free-ai-api-for-developers)。
- KISS Translator 插件開發規格：[plugin-development-guide.md](https://github.com/fishjar/kiss-translator-plugins/blob/main/docs/plugin-development-guide.md)。
