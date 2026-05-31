# 家中物品管理

這是一個用來管理家中物品、耗材、效期、保固、說明書與庫存提醒的靜態網站。

## 功能

- 物品與耗材清單
- 品牌、分類、位置代碼、單位、已開封狀態
- 效期與保固日期
- 低庫存提醒
- 搜尋、分類篩選、排序
- JSON 匯入與匯出
- 以瀏覽器 localStorage 儲存資料

## GitHub Pages 部署

把以下檔案上傳到 GitHub repository 根目錄：

- `index.html`
- `styles.css`
- `app.js`
- `inventory-data.js`
- `.nojekyll`

接著到 GitHub repository 的 `Settings` > `Pages`，將來源設定為：

- Source: `Deploy from a branch`
- Branch: `main`
- Folder: `/root`

儲存後等待 1 到 3 分鐘，即可取得 GitHub Pages 網址。

## 注意

目前資料儲存在各自瀏覽器中。不同手機、電腦或瀏覽器之間不會自動同步；若要備份或搬移資料，請使用網站內的 JSON 匯出與匯入。
