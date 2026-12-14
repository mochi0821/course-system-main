# 北護智慧預選課與課程規劃系統 (NTUNHS Course Planner)

本專案針對國立臺北護理健康大學現行「課程查詢系統」之痛點進行前後端重構與優化，主要網站應用位於 [`ntunhs-planner/`](./ntunhs-planner)，並已部署至正式環境：**[https://ntunhs-planner.onrender.com](https://ntunhs-planner.onrender.com)**。

## 系統架構圖

```mermaid
flowchart LR
  User["使用者瀏覽器 / 手機 (RWD / Material UI)"] -->|"HTTPS / JSON"| Frontend["React 19 + MUI + Tailwind CSS 前端"]
  Frontend -->|"/api/* (AJAX + 300ms Debounce)"| Backend["Node.js + Express 後端 API"]
  Backend -->|"Helmet + RateLimit + JWT + scrypt"| Auth["身份驗證與資安中介層"]
  Backend -->|"Parameterized SQL + 14-bit Bitmask"| DB[("SQLite 資料庫 (courses.db)")]
```

## 資料庫關聯圖 (ERD)

```mermaid
erDiagram
  USERS ||--o{ USER_SCHEDULES : "plans"
  COURSES ||--o{ USER_SCHEDULES : "scheduled_in"
  COURSES ||--o{ COURSE_PROGRAMS : "belongs_to"
  PROGRAMS ||--o{ COURSE_PROGRAMS : "contains"
  USERS {
    int id PK
    string username UK
    string password_hash
    string role
    string department
    int grade
    string completed_courses
  }
  COURSES {
    int id PK
    string code UK
    string semester
    string department
    string name_zh
    int credits
    string category
    int weekday
    string periods
    int period_mask
  }
  PROGRAMS {
    int id PK
    string code UK
    string name
    int required_credits
  }
```

## 核心功能與 Use Case

1. **輕量化多條件檢索**：支援關鍵字、學期、系所、課別、年級、課程分類、學程與節次篩選（300ms 防抖 AJAX 局部更新與伺服器端分頁）。
2. **14-bit 位元遮罩節次比對**：支援嚴格／彈性節次篩選，並於預選時即時檢查衝堂與學分上限（25 學分）。
3. **預排週課表與空堂找課**：點擊課表空堂格位（`+ 找課`）自動帶入時段篩選，支援無個資課表分享連結。
4. **畢業門檻進度與學程追蹤**：依據 113 資管系四技畢業門檻（總學分 128、通識必修 28、專業必修 62、專業選修 19、一般選修 19、跨系/跨域 4、雙學程擇一 20）即時計算已修及格與模擬進度。
5. **中／英雙語與深色模式**：支援雙語切換、深色／淺色主題、手機版 RWD 卡片與 Material Design 工作區。

## API 規格摘要

| 方法 | 路徑 | 說明 | 權限 |
| --- | --- | --- | --- |
| `GET` | `/api/health` | 服務健康檢查 | Public |
| `GET` | `/api/courses/meta` | 取得學期、系所、課別與學程清單 | Public |
| `GET` | `/api/courses` | 多條件分頁查詢課程（含資格預審） | Optional Auth |
| `POST` | `/api/courses` | 新增課程 | Admin |
| `PUT` | `/api/courses/:id` | 修改課程 | Admin |
| `DELETE` | `/api/courses/:id` | 刪除課程 | Admin |
| `POST` | `/api/auth/login` | 使用者登入（回傳 JWT） | Public |
| `POST` | `/api/auth/register` | 註冊學生帳號 | Public |
| `GET` | `/api/auth/me` | 取得目前登入使用者資料 | Auth |
| `POST` | `/api/auth/completed-courses/toggle` | 標記／取消已修過課程 | Auth |
| `GET` | `/api/schedule` | 取得個人預排課表 | Auth |
| `POST` | `/api/schedule` | 加入課程至預排課表（含衝堂與年級檢查） | Auth |
| `DELETE` | `/api/schedule/:courseId` | 自預排課表移除課程 | Auth |
| `POST` | `/api/schedule/share` | 產生去識別化課表分享連結 | Auth |

## 本地部署與啟動說明

### 1. 環境需求
- Node.js 22.5+（建議 v24，內建 `node:sqlite`）

### 2. 安裝與建置
```bash
cd ntunhs-planner
npm ci
npm --prefix client ci
cp .env.example .env
npm run build
```

### 3. 環境變數設定（`.env`）
請於 `ntunhs-planner/.env` 設定以下變數（切勿將 `.env` 提交至 GitHub）：
- `PORT=3001`
- `JWT_SECRET=<請填入隨機長字串>`
- `DEMO_STUDENT_PASSWORD=<選填，測試學生帳號密碼>`
- `DEMO_ADMIN_PASSWORD=<選填，測試管理者帳號密碼>`

### 4. 啟動伺服器與執行測試
```bash
npm test
npm start
```
啟動後可於瀏覽器開啟 `http://localhost:3001`。

## 雲端部署（Render）
- **Root Directory**：`ntunhs-planner`
- **Build Command**：`npm ci && npm --prefix client ci --include=dev && npm run build`
- **Start Command**：`npm start`
- **Environment Variables**：設定 `NODE_VERSION=22.14.0`、`JWT_SECRET`、`DEMO_STUDENT_PASSWORD`、`DEMO_ADMIN_PASSWORD`

## 資安合規與弱點掃描
- 無任何硬編碼金鑰、密碼或資料庫連線字串（全面改用 `process.env` 注入，預設測試帳號若未設定環境變數則於執行期以 `crypto.randomBytes` 隨機產生）。
- SQLite 查詢全面使用參數化查詢（Prepared Statements）防止 SQL Injection。
- 使用 `helmet` 設定 CSP 與安全標頭，並以 `express-rate-limit` 防護暴力破解。
- 密碼採 `crypto.scryptSync` 加鹽雜湊與 `crypto.timingSafeEqual` 比對。
- 本專案已透過 `npm audit` 與靜態原始碼檢測（SAST），達到 **0 Critical / 0 High / 0 Medium** 風險標準。
