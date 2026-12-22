# 1min.AI 插件 for KISS Translator（簡約翻譯）

這是一個給 [KISS Translator（簡約翻譯）](https://kiss-translator.rayjar.com/) 使用的**純宣告式單檔 JSON 介面插件**，透過 [1min.AI](https://1min.ai/zh-TW/free-ai-api-for-developers) 的 **OpenAI 相容端點**（`https://api.1min.ai/openai/v1`）使用你的 1min.AI API Key 進行：

- 網頁雙語對照翻譯（批次 JSON 與單段文字、完整與串流）
- 對話（Chat）
- 劃詞 AI 詞典
- YouTube 字幕 AI 斷句

> 外掛 ID：`onemin-ai`　版本：`1.1.0`　Plugin API：`3`（需 KISS Translator **v2.2.9 以上**，建議 v2.2.10+）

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
   - **文字模型**：預設 `qwen3.7-flash`（1min.AI 目前標示為免費無限額度；可從清單改選或直接輸入其他模型 ID）
3. 儲存後，在實例下方進行**能力測試**：
   - `chat`：輸入 `Hello` → 應回覆文字。
   - `translate`：輸入 `Hello` → 應得到中文翻譯。
   - 分別關閉／開啟串流測試一次。
4. 到「網頁翻譯／劃詞翻譯／字幕／詞典／AI 翻譯」等場景，選擇剛剛建立的 1min.AI 實例即可。

> 切換模型或修改設定後，別忘了在場景中也選用同一個實例；既有實例不會因插件模板更新而自動改變。

---

## 讓反應更快（加速技巧）

依影響大小排序：

1. **開啟「聚合翻譯」**（最重要，整頁翻譯可快數倍）
   - 位置：**服務配置 → 你的 1min.AI 實例 →「聚合翻譯」開關**。外掛實例預設是**關閉**的。
   - 關閉時：KISS Translator 每個段落各發一次 HTTP 請求；60 段就是 60 次往返，還可能撞到 1min.AI 每分鐘 60 次請求的限流。
   - 開啟後：宿主會把段落合併成批次（預設每次最多 20 段、10,000 字元、等待 400ms 湊批），60 段只需約 3 次請求。外掛內建的「聚合翻譯」JSON 提示詞已為批次最佳化。
2. **保持「流式輸出」開啟**（預設開啟）。可較早收到資料、降低長回應逾時風險。
   - 進階：KISS Translator 對插件實例預設不顯示未完成的串流文字（`streamRenderMode` 為 `disabled`，且插件實例介面沒有這個選項）。若想在網頁上邊收邊看譯文，可在設定的備份 JSON 中把該實例的 `"streamRenderMode"` 改為 `"realtime"` 後匯入（非必要，請先備份設定）。
3. **改用非推理的輕量模型**。`gpt-5*`、`gpt-6-astra`/`gpt-6-sol`、`o3*`、DeepSeek、GLM、Kimi 等預設可能先思考再回答，首字延遲高出許多；翻譯請用 `qwen3.7-flash`、`qwen3.8-flash`、`gpt-6-luna`、`gpt-4o-mini`、`gpt-4.1-mini`、`mistral-small-latest` 這類模型。`qwen3.7-flash` 免費，但免費池在尖峰時段可能較慢或觸發限流，若覺得慢可改 `qwen3.8-flash` 或 `gpt-6-luna`。
4. **關閉「智慧上下文」**（若翻譯場景不需要）。啟用後批次並行數會被固定為 1（依序執行）且每段都多帶上下文 token，整頁翻譯會變慢。
5. **全域設定微調**（設定 → 一般設定）：「翻譯間隔時間」預設 100ms，可降到約 1–20ms；「最小翻譯字元數」可調高一點，跳過導覽列等短字串以減少請求數。
6. **需要整頁時用「立即全部翻譯」**（右鍵選單／浮動按鈕選單），不必等滾動觸發才開始翻。
7. **避開限流**：OpenAI 相容端點文件載明每使用者每分鐘 60 次請求，短時間大量逐段請求會遇到 429 反而更慢；開啟「聚合翻譯」把多段合併是一次解決請求數與限流最有效的做法。

### 用你的 API Key 實測哪個模型最快

專案附了一支 benchmark 腳本，會用**與外掛相同的批次提示詞、6 段文字、串流模式**呼叫各模型，量測 TTFT（首個譯文 token 的時間）與總完成時間，並檢查回傳 JSON 是否合法：

```sh
cd kiss-translator-plugin-onemin-ai
ONEMIN_API_KEY=sk-... node scripts/benchmark.mjs --runs 3
```

- 預設測試 `qwen3.7-flash`、`qwen3.8-flash`、`gpt-6-luna`、`gpt-4o-mini`、`gpt-4.1-mini`、`glm-5.3-flash`、`deepseek-flash`、`mistral-small-latest`、`open-mistral-nemo`。
- 可用 `--models a,b,c` 自訂清單、`--runs N` 調整次數、`--gap MS` 調整請求間隔（預設 600ms 以免撞限速）、`--to en` 改目標語言。
- 請在**與 KISS Translator 相同的網路環境**執行；把排名最前的模型填入實例的「文字模型」欄位即可（不同時段結果可能不同，建議隔一陣子再測一次）。

## 設定欄位

| 欄位 | 類型 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `baseUrl`（API 基礎位址） | 文字 | `https://api.1min.ai/openai/v1` | 必須包含 `/openai/v1`，**不要**填到 `/chat/completions`。插件會自動接上 `/chat/completions`。 |
| `apiKey`（1min.AI API Key） | 密碼（密文） | 無 | 必填。只以密文保存於本機，請求時作為 Bearer 權杖注入。 |
| `model`（文字模型） | 文字 | `qwen3.7-flash` | 必填。可從 58 個目前可用的文件模型選，或自訂模型 ID。 |
| `translationTemperature`（翻譯採樣溫度） | 數字（0–2） | `0` | 只在 `translate` 能力顯示；僅對支援 `temperature` 的模型送出（見下方說明）。 |

---

## 模型

預設模型為 **`qwen3.7-flash`**：1min.AI 的公開模型目錄目前把它標示為 `UNIFY_CHAT_WITH_AI`（本站使用的對話功能）**免費無限額度**，且具備 1M 上下文、65K 最大輸出，Qwen 系列對繁體中文支援良好，是日常翻譯 CP 值最高的選擇。

插件內建 1min.AI OpenAI 相容文件列出的模型中**目前仍在 1min.AI 公開目錄為 ACTIVE** 的 58 個（2026-12-22 擷取），並允許自訂模型 ID：

| 供應商 | 模型 ID |
| --- | --- |
| OpenAI GPT-4 | `gpt-4.1`、`gpt-4.1-mini`、`gpt-4o`、`gpt-4o-mini` |
| OpenAI GPT-5 | `gpt-5.1`、`gpt-5.2`、`gpt-5.4`、`gpt-5.4-mini`、`gpt-5.4-nano`、`gpt-5.5`、`gpt-5.6-luna`、`gpt-5.6-terra`、`gpt-5.6-sol` |
| OpenAI GPT-6 | `gpt-6-astra`、`gpt-6-sol`、`gpt-6-luna`、`gpt-6.1-sol`、`gpt-6.1-terra`、`gpt-6.2-astra`、`gpt-6.2-sol`、`gpt-6.3-astra` |
| DeepSeek | `deepseek-flash`、`deepseek-v4-pro` |
| Alibaba Qwen | `qwen-flash`、`qwen-plus`、`qwen-max`、`qwen3.6-flash`、`qwen3.6-plus`、`qwen3.7-flash`、`qwen3.7-max`、`qwen3.7-plus`、`qwen3.8-flash`、`qwen3.8-max`、`qwen4-max` |
| Z.AI GLM | `glm-5`、`glm-5.1`、`glm-5.2`、`glm-5.3`、`glm-5.3-flash` |
| Mistral | `magistral-medium-latest`、`magistral-small-latest`、`ministral-14b-latest`、`mistral-large-2512`、`mistral-large-4`、`mistral-large-latest`、`mistral-medium-3-5`、`mistral-medium-latest`、`mistral-small-2603`、`mistral-small-latest`、`open-mistral-nemo` |
| Kimi（OpenRouter） | `moonshotai/kimi-k2.6`、`moonshotai/kimi-k2.7-code`、`moonshotai/kimi-k3.1-pro` |
| Muse（OpenRouter） | `meta/muse-spark-1.1`、`meta/muse-spark-1.2`、`meta/muse-spark-1.3`、`meta/muse-wonder`、`meta/muse-ember` |

> 文件列出的 `gpt-3.5-turbo`、`gpt-4-turbo`、`gpt-4.1-nano`、`gpt-5`、`gpt-5-mini`、`gpt-5-nano`、`o3`、`o3-mini`、`qwen-vl-plus`、`qwen-vl-max`、`qwen3-max`、`qwen3-8b`、`qwen3-vl-flash`、`qwen3-vl-plus`、`qwen3.6-max-preview` 目前已不在 1min.AI 的 ACTIVE 目錄中，因此未列入下拉清單；若你的帳號仍可使用，直接輸入模型 ID 即可（插件允許自訂模型）。

**實際可用清單以 1min.AI 的 `/openai/v1/models` 為準**（模型可能下架或依帳號方案而異）。可用下列指令查詢：

```sh
curl -s https://api.1min.ai/openai/v1/models \
  -H "Authorization: Bearer $ONEMIN_API_KEY"
```

把回傳的 `id` 直接填入「文字模型」欄位即可（即使不在上面的清單中）。

### 模型推薦（CP 值）

以下依 1min.AI 公開端點 `https://api.1min.ai/models?feature=ALL` 的 `creditMetadata` 與 `https://api.1min.ai/models/credit-calculator?feature=UNIFY_CHAT_WITH_AI` 回傳的 `creditPerUnit`（每輸出單位的相對點數成本，**越低越省**）整理，資料擷取於 **2026-12-22**；方案與價格可能隨時調整，仍以 1min.AI 當時顯示為準：

| 模型 | 成本指標 | 上下文 / 最大輸出 | 評語 |
| --- | --- | --- | --- |
| **`qwen3.7-flash`**（預設） | **0（免費無限）** | 1M / 65K | **首選**。0 點數、1M 上下文、Qwen 對繁中穩定；適合網頁／劃詞／字幕等大量翻譯。 |
| `qwen3.8-flash` | 2 | 1M / 131K | 比 3.7-flash 更新一代、仍極便宜；若免費模型品質或穩定度不足時改用它。 |
| `mistral-small-latest` | 2 | 32K / 4K | 便宜、歐語系不錯，但上下文與輸出上限小。 |
| `gpt-6-luna` | 3 | 1M / 128K | OpenAI 最新世代低價位，繁中與指令遵循穩定；偏好 OpenAI 時首選。 |
| `glm-5.3-flash` | 3 | 1M / 128K | 便宜、長上下文（1min.AI 固定低推理強度）。 |
| `gpt-4o-mini` | 3 | 128K / 16K | 成熟便宜的 OpenAI 選擇。 |
| `deepseek-flash` | 5 | 1M / 384K | 中文系表現好，成本中等。 |
| `gpt-4.1-mini` | 7 | 1M / 32K | 1.0.x 版的舊預設，品質穩定；成本約 `qwen3.8-flash` 的 3.5 倍。 |
| `open-mistral-nemo`、`ministral-14b-latest` | 1 | 128K / 4K | 最便宜的付費模型，但屬小模型且最大輸出僅 4K，只適合短句。 |
| `gpt-6-astra`、`gpt-6.2/6.3-astra`、`gpt-5.6-sol`、`gpt-5.5` | 121–201 | — | 頂規推理模型，翻譯完全不需要，CP 值極低。 |

**建議**

1. **日常翻譯先用 `qwen3.7-flash`**（免費、1M 上下文、繁中友善）。這是 1.1.0 起的預設模型。
2. 若發現偶爾格式不聽話或品質不足 → 改 **`qwen3.8-flash`**（成本指標 2）或偏好 OpenAI 風格的譯文 → **`gpt-6-luna`**（3）；需要最穩定的批次 JSON 輸出 → **`gpt-4.1-mini`**（7）。
3. 不建議把 `gpt-6-astra`、`gpt-5.6-sol`、`o3`/`gpt-5*` 等重推理模型用於網頁批次翻譯：速度慢、額度消耗高，推理 token 還可能吃光輸出上限造成截斷。

> 免費／無限額度與各模型點數單價屬 1min.AI 的方案政策，可能變動；每分鐘請求數上限（OpenAI 相容端點文件為 60 次／分鐘）仍適用。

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
- **推理模型較慢且耗額度**：`gpt-5*`、`gpt-6*`、`o3*`、DeepSeek、GLM、Kimi 等預設可能帶思考流程，回應較慢、消耗較多額度；網頁批次翻譯建議使用 `qwen3.7-flash`、`qwen3.8-flash`、`gpt-4.1-mini` 等輕量模型。
- **內容審核**：依 1min.AI 文件，OpenAI 內容審核會套用於所有供應商，文字也會送往 OpenAI 進行審核。
- **隱私**：輸入訊息、模型輸出與用量紀錄會保留在 1min.AI 的紀錄中，依其保留政策處理；請勿翻譯高度敏感內容。
- **批次大小**：1min.AI 限制單次請求最多 200 則訊息、總字元數 100,000。若一次批次過大或模型上下文較小，請在 KISS Translator 的翻譯設定中調低批次大小。

---

## 疑難排解

| 現象 | 可能原因與處理方式 |
| --- | --- |
| 安裝時顯示 `SDK_VERSION_UNSUPPORTED` 或無法辨識插件 | KISS Translator 版本低於 v2.2.9，請先更新擴充功能。 |
| 測試時出現 `HTTP 401` / `invalid_api_key` | API Key 錯誤、已撤銷或未啟用；請重新在 app.1min.ai 建立金鑰並貼上（注意不要有多餘空白）。 |
| `HTTP 404` / 找不到模型 | 模型 ID 不在目前帳號可用清單；用 `/openai/v1/models` 查詢正確 ID，或改用 `qwen3.7-flash`、`gpt-4.1-mini`。 |
| `HTTP 429` / `insufficient_quota` / `RATE_LIMITED` | 免費額度不足或超過速率限制；請稍後再試、降低批次大小、改用免費無限額度的 `qwen3.7-flash`，或檢查 1min.ai 帳號額度。 |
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
│   ├── benchmark.mjs        # 用你的 API Key 實測各模型延遲（TTFT／總時間）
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

## 版本紀錄

- **1.1.0**（2026-12-22）：預設模型改為 `qwen3.7-flash`（1min.AI 免費無限額度）；模型下拉清單更新為 1min.AI 公開目錄目前 ACTIVE 的 58 個文件模型；README 新增 CP 值推薦。
- **1.0.0**（2026-12-22）：首版，支援 chat、translate（批次／單段、完整／串流）、dictionary、segmentSubtitle，內建 73 個文件模型。

## 授權與資料來源

- 本插件以 [MIT License](./LICENSE) 釋出。
- 預設提示詞取自 [fishjar/kiss-translator-plugins](https://github.com/fishjar/kiss-translator-plugins)（MIT）的通用翻譯／詞典／字幕模板。
- 1min.AI API 規格參考：[OpenAI-compatible API](https://docs.1min.ai/docs/api/openai-compatible)、[Chat with AI API](https://docs.1min.ai/docs/api/chat-with-ai-api)、[免費 AI API 給開發者](https://1min.ai/zh-TW/free-ai-api-for-developers)。
- KISS Translator 插件開發規格：[plugin-development-guide.md](https://github.com/fishjar/kiss-translator-plugins/blob/main/docs/plugin-development-guide.md)。
