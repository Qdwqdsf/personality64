# 星軌心譜｜64 型原創人格測驗（PROJECT_NOTES）

## 1. 項目目標與定位
- **品牌名稱**：星軌心譜（原創品牌與設計，無抄襲任何現有測驗網站）。
- **定位**：純靜態、手機優先、完全免費、不鎖結果、無訂閱與登入牆的繁體中文 64 型人格測驗網站。
- **部署相容性**：不需 build step、不依賴外部 CDN（離線可用，採用系統字體堆疊與 `Noto Sans TC` fallback），全部採用相對路徑（`./`），可直接部署於 GitHub Pages subpath（如 `https://<user>.github.io/personality64/`）。

---

## 2. 檔案結構與說明

| 檔案路徑 | 職責說明 |
| --- | --- |
| `index.html` | 單頁三視圖結構（首頁 `#view-home`、作答頁 `#view-quiz`、結果頁 `#view-result`），含背景星點軌道裝飾、四分頁標籤卡與提示 toast。 |
| `favicon.svg` | 原創 SVG 四芒星軌圖示，供瀏覽器分頁標籤使用，避免 favicon 404。 |
| `css/style.css` | 手機優先響應式樣式表；深色星空漸變背景、玻璃擬態卡片（backdrop-filter）、六維彩色徽章、50% 中線光譜條與無障礙對比度。 |
| `js/questions.js` | 掛載 `window.P64.DIMENSIONS`（六大維度定義）與 `window.P64.QUESTIONS`（60 題原創生活化繁體中文題目，六維度各 10 題、兩端各 5 題、交錯排列）。 |
| `js/types.js` | 掛載 `window.P64.GROUPS`（四大學派星群）、`window.P64.TYPES`（16 個基本型原創稱號、標語、簡介、3 項核心優勢、3 項盲點）與 `window.P64.SUFFIXES`（A/O、C/H 後綴標籤與描述）。 |
| `js/content.js` | 第 2 輪原創深度內容庫：掛載 `P64.COGNITIVE_FUNCTIONS`（8 個榮格功能定義）、`P64.MATCH_RULES`（系統化配對法則）、`P64.SUFFIX_MODIFIERS` & `P64.SUFFIX_COMBOS`（64 型後綴進階微調）、`P64.CONTENT`（16 基本型各自原創星軌註記、榮格八維堆疊與壓力爆發、職場角色/風格/注意位、戀愛相處/心動/磨合與 3 組推薦配對）。 |
| `js/app.js` | 計分引擎（`calculateResult`）、結果文字格式化（`formatCopyText`）、`localStorage` 存取驗證、動態六軸雷達星圖 SVG 生成、作答導航、四分頁真內容動態渲染與後綴微調邏輯。 |
| `PROJECT_NOTES.md` | 項目架構、計分公式、進度與第 2 輪規劃紀錄。 |

---

## 3. 計分方法與同分規則

### 六大維度
1. `EI`：精力方向（外向 `E` / 內向 `I`）
2. `SN`：獲取資訊（實感 `S` / 直覺 `N`）
3. `TF`：做出決策（理性 `T` / 共情 `F`）
4. `JP`：生活方式（規劃 `J` / 隨性 `P`）
5. `AO`：處事節奏（果斷 `A` / 糾結 `O`）
6. `CH`：互動溫度（溫暖 `C` / 高冷 `H`）

### 題目與計分公式
- 每題採用 5 級量表：`1`（非常不同意）至 `5`（非常同意）。
- 每個維度共有 **10 題**：其中 5 題 `target` 指向左端極性，5 題 `target` 指向右端極性。
- 設單題作答值為 `v ∈ {1, 2, 3, 4, 5}`：
  - 若 `target === 左端字母`：`leftScore += (v - 1)`，`rightScore += (5 - v)`
  - 若 `target === 右端字母`：`rightScore += (v - 1)`，`leftScore += (5 - v)`
- 每題貢獻固定總分 `4`，每個維度 10 題總分恆為 `40`：
  - `leftPct = Math.round((leftScore / 40) * 100)`
  - `rightPct = 100 - leftPct`（確保兩端加總必定等於 `100%`）
- **同分（50% / 50%）處理**：若 `leftScore === rightScore`，`isBalanced` 標記為 `true`，判定字母固定採左向（`E / S / T / J / A / C`），確保全部「中立」或全部「非常同意」皆有穩定可重現結果（`ESTJ-A-C`）。
- **最終代碼格式**：`<E/I><S/N><T/F><J/P>-<A/O>-<C/H>`（例如 `ESTP-O-H`）。

### localStorage 儲存規格
- Key：`personality64_result_v1`
- 內容：`{ version: 1, completedAt, code, baseType, suffixes: [ao, ch], dimensions: {...}, answers: [...] }`
- 重新測驗完成後會自動覆寫該 key；首頁會自動偵測並顯示「睇返上次結果」卡片。

---

## 4. 第 1 輪已完成事項
- 建立完全原創品牌「星軌心譜」與相對路徑靜態架構。
- 完成 60 題原創繁體中文題庫（六維度各 10 題、正反各半、交錯出題）。
- 完成 16 基本型原創稱號、描述、優勢與盲點，以及 A/O、C/H 四種後綴短述。
- 完成響應式深色玻璃擬態介面、進度條、上一題/修改答案、防漏答檢查。
- 完成結果頁：動態六軸星圖徽章、六維彩色百分比條、一鍵複製結果文字、四分頁切換（基本畫像為完整真內容，其餘三分頁為精緻第 2 輪預告佔位）、`localStorage` 保存與讀取。

---

## 5. 第 2 輪已完成事項（2026-12-16）
- [x] **新增 `js/content.js` 完整 16 型原創內容庫**：移除三個分頁的「第 2 輪加入」佔位，補齊全部 16 基本型繁體中文原創內容（無抄襲、無共用模板）。
- [x] **榮格八維分頁**：16 型嚴格依標準 MBTI 四功能堆疊排序（主導 / 輔助 / 第三 / 劣勢），附原創功能實戰解釋、依實測分數微調且嚴格遞減的強弱條形圖，以及劣勢功能壓力爆發狀態與降壓建議。
- [x] **職場小結分頁**：16 型各自提供職場定位總結、3 個適合角色與原因、3 項工作風格、3 項協作注意位。
- [x] **戀愛錦囊與系統化配對分頁**：16 型各自提供親密關係總結、3 項相處模式、3 項心動訊號、3 項磨合關鍵位，以及 3 個不重複、不配返自己的推薦配對基本型＋原創理由。
  - **系統化配對原則（`MATCH_RULES`）**：
    1. 黃金互補 `(!EI, SN, !TF, !JP)`：同享 `S/N` 頻道，其餘三軸互補。
    2. 靈魂共振 `(!EI, SN, TF, !JP)`：共享 `S/N` 與 `T/F` 核心視角，`E/I` 與 `J/P` 互補。
    3. 跨維啟發 `(EI, !SN, !TF, !JP)`：相近社交頻率配對互補認知視角（共享同一組四個榮格功能、排序互補）。
- [x] **64 型後綴動態修飾**：`A（果斷）/ O（糾結）` 與 `C（溫暖）/ H（高冷）`（嚴守定義不調轉）於基本畫像（含 4 種雙後綴組合短評）、榮格八維、職場小結、戀愛錦囊四處動態疊加，讓 `16 × 4 = 64` 型各有獨立組合。
- [x] **星軌 UI 視覺與手機驗證**：加入原創線條 SVG 圖示徽章、主題分色頂飾線與配對星群發光卡片；維持 `personality64_result_v1` 舊紀錄完全相容，於 390×844 Headless Chromium 完成 60 題全答、切齊 4 tab 及驗證 `ESTP-A-C` / `INFJ-O-H` / `INTJ-A-H`（0 console error、0 page error、390/390 零橫向溢位）。
- 本地第 2 輪驗證截圖：`screenshot-r2-profile.png` / `screenshot-r2-functions.png` / `screenshot-r2-career.png` / `screenshot-r2-love.png`（390×844）

---

## 6. 第 3 輪待做清單（留待後續規劃）
- [ ] **原創類型插圖**：為 4 大星群或 16 基本型設計原創 SVG 角色/星象徽章。
- [ ] **結果分享圖匯出**：以純前端 Canvas 生成適合 IG Story / 手機保存的 64 型結果圖卡。

## 部署狀態（第 2 輪已 push 並上線，2026-12-16）
- GitHub repo：https://github.com/Qdwqdsf/personality64
- GitHub Pages live URL：https://qdwqdsf.github.io/personality64/ （第 2 輪線上版本，已驗證 content.js 200、佔位文字消失）
- 本地第 1 輪截圖：screenshot-home.png / screenshot-quiz.png / screenshot-result.png（390x844）
