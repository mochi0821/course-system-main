# 原始碼檢測與弱點掃描證明報告 (SAST & Dependency Audit Report)

- **專案名稱**：北護智慧預選課與課程規劃系統 (`course-system` / `ntunhs-planner`)
- **正式部署網址**：https://ntunhs-planner.onrender.com
- **檢測日期**：2026-12-14
- **掃描範圍**：全專案原始碼（共 20 個 `.js` / `.jsx` / `.mjs` 檔案）與三層 `package.json` 套件相依性

---

## 一、總體檢測結果摘要（通過標準：0 Medium / 0 High / 0 Critical）

| 檢測項目 | Critical | High | Medium | Low / Info | 狀態 |
| --- | :---: | :---: | :---: | :---: | :---: |
| **原始碼靜態安全檢測 (SAST)** | **0** | **0** | **0** | 0 | **通過 ✓** |
| **根目錄相依套件掃描 (`npm audit`)** | **0** | **0** | **0** | 0 | **通過 ✓** |
| **`ntunhs-planner` 後端相依套件 (`npm audit`)** | **0** | **0** | **0** | 0 | **通過 ✓** |
| **`ntunhs-planner/client` 前端相依套件 (`npm audit`)** | **0** | **0** | **0** | 0 | **通過 ✓** |
| **自動化單元與資安整合測試 (`npm test`)** | — | — | — | — | **12 / 12 通過 ✓** |

---

## 二、已修復與驗證之資安項目說明

1. **零硬編碼金鑰與敏感憑證（Hardcoded Secrets）**：
   - `ntunhs-planner/server/middleware/auth.js`：JWT 密鑰由環境變數 `process.env.JWT_SECRET` 注入（未設定時於執行期以 `crypto.randomBytes(32)` 動態產生）。
   - `ntunhs-planner/server/db.js`：已移除預設範例密碼字串，改由 `process.env.DEMO_STUDENT_PASSWORD` / `process.env.DEMO_ADMIN_PASSWORD` 注入（未設定時以 `crypto.randomBytes(16)` 隨機產生），並採用 `crypto.scryptSync` 加鹽雜湊與 `crypto.timingSafeEqual` 驗證。
   - 根目錄 `server.js`：已移除範例連線字串，改由 `process.env.MONGODB_URI` 注入，並加上 `helmet` 與請求大小限制（`1mb`）。
2. **相依套件零已知漏洞（0 CVE）**：
   - 根目錄執行 `npm audit fix` 清除原有 6 項已知漏洞（含 3 Critical、2 High、1 Moderate）。
   - `ntunhs-planner` 已移除含高風險原型污染漏洞之 `xlsx` 套件，使前後端 `npm audit` 皆為 **0 vulnerabilities**。
3. **注入攻擊與 XSS 防護**：
   - 全數 SQLite 查詢皆採用參數化查詢（Prepared Statements）防範 SQL Injection。
   - 前端 React 全面使用 JSX 自動跳脫輸出，無 `dangerouslySetInnerHTML` 或 `innerHTML` 風險。
   - API 伺服器整合 `helmet`（CSP、X-Frame-Options）與 `express-rate-limit` 速率限制。
4. **自動化 CI 掃描**：
   - 已於 `.github/workflows/sast.yml` 設定 GitHub Actions（`npm audit --audit-level=moderate` + **GitHub CodeQL SAST**），每次推送至 `main` 分支皆會自動執行安全掃描。
