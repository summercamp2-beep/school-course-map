# 協會國小地圖｜雲端共用紀錄啟用說明

現有網址：https://summercamp2-beep.github.io/school-course-map/

**目前狀態：** 已建立登入、同步、權限、雲端資料庫 SQL 程式；**尚未連接真正的 Supabase 專案**。原來瀏覽器的紀錄仍保留。請務必按照下方步驟完成設定後，才會跨電腦同步。

## 第一步：建立協會專用 Supabase 專案
1. 到 https://supabase.com/dashboard 登入協會持有的帳號，按 New project。
2. 指定專案名稱、資料庫密碼與地區。**資料庫密碼切勿傳到聊天、GitHub 或任何公開網頁。**
3. 進入專案 SQL Editor，將 GitHub 儲存庫的 `supabase-setup.sql` **完整貼上並執行**。
4. 進入 Authentication → Providers / Sign In，**關閉公開註冊**（或依你的方案限制為僅管理員邀請），避免其他人任意建立協會帳號。

## 第二步：建立第一位協會管理員
1. 到 Authentication → Users，用 Invite user / Add user 建立第一個協會管理員帳號。
2. 確認帳號成功建立，之後回到 SQL Editor 執行下列 SQL，將 email 換成管理員的實際電子郵件：

```sql
insert into public.school_map_members(user_id,role)
select id,'admin' from auth.users where email='管理員電子郵件'
on conflict(user_id) do update set role='admin';
```

3. 後續同仁請先使用 Authentication → Users 受邀加入，再以 SQL 配置 `editor` 或 `viewer`，不要共用同一個密碼：

```sql
insert into public.school_map_members(user_id,role)
select id,'editor' from auth.users where email='同仁電子郵件'
on conflict(user_id) do update set role='editor';
```

角色：**admin** 管理員、**editor** 可更改狀態和紀錄、**viewer** 只能查看。

## 第三步：連接地圖
1. 到 Supabase 專案的 Settings → API Keys，取得 **Project URL** 和 **Publishable key**（例如 `sb_publishable_...`）。
2. 開啟 GitHub https://github.com/summercamp2-beep/school-course-map/blob/main/cloud-config.js
3. 點鉛筆 Edit，填入：
```js
window.SCHOOL_CLOUD_CONFIG = {
  url: "https://你的專案代碼.supabase.co",
  publishableKey: "sb_publishable_你的公開金鑰"
};
```
4. 按 Commit changes。GitHub Pages 部署成功後，開啟地圖，按 `☁️ 協會雲端共用紀錄`，使用受邀的帳密登入。

> **只能使用 Publishable key 或舊版 anon key。** `service_role`、secret key、資料庫密碼及登入密碼都是機密，**絕對不要放進 GitHub / cloud-config.js**。
> Publishable key 本身允許公開，但必須配合本專案的 Row Level Security (RLS) 規則。不可移除 RLS。

## 第四步：舊紀錄安全遷移
1. 在原本有紀錄的電腦，先按「匯出進度備份」，保存一份 JSON。
2. 使用協會帳號登入雲端。
3. 按「上傳本機舊紀錄」並確認；**雲端已存在的學校紀錄不會被覆蓋**。
4. 在另一台電腦登入同一協會授權帳號，按「重新同步」確認資料可讀取。
5. 上傳成功後不要立刻刪除本機備份。

## 安全與操作限制
- **GitHub Pages 仍是公開網站**：所有人能看到網站程式與公開學校清單，但不能透過雲端資料庫 API 閱讀受 RLS 保護的洽談紀錄。
- 本版資料同步方式為登入載入、手動按「重新同步」；不保證即時推送。
- 若兩人**同時編輯同一學校的同一組紀錄**，可能產生後存資料覆蓋先存資料，建議錯開編輯，並保留備份。
- 一個 Supabase 專案目前只設計給本協會使用；不支援公開自助註冊。
- 如果登出，網站會顯示目前瀏覽器原本本機保存的資料，不代表雲端紀錄被刪除。
- 任何涉及聯絡人個資的欄位請先確認組織的個資管理與授權政策，避免直接輸入個人敏感內容。
- 建議定期從登入後的雲端頁面使用「匯出進度備份」留存資料。

## GitHub 程式檔
- `index.html`：地圖與登入介面
- `data.js`、`other-schools.js`：原有793所學校與座標
- `crm.js`：本機／雲端狀態及歷史紀錄
- `cloud.js`：Supabase 登入、權限驗證與雲端同步
- `cloud-config.js`：公開的連線設定（預設空白）
- `supabase-setup.sql`：雲端資料表、角色與 RLS 規則

使用的 Supabase 文件：
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/reference/javascript/auth-signinwithpassword
