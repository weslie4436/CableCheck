# CableCheck

GitHub Pages 靜態站，無建置步驟。`detect.js` 認板子與量燈、`verdict.js` 下結論、`app.js` 畫面。
改 js／圖後提高 `?v=`。測試照片放 `test/`（不進 git）。

## 紀錄存回家裡

- 每次判讀存在手機 IndexedDB，`sync.js` 自動送到家裡收件箱；送不到就留著，下次開啟或切回前景補送。
- 家裡端在 `home/`（不進這個公開庫，自己一個本地 git）：`vault_server.py`（127.0.0.1:8795，只收不給、無鑰匙、有格式檢查與容量上限）、`keep_vault.ps1`（開隧道、把網址寫進 `config.js` 並推 Pages；排程 `CableCheckVault`）。
- 收到的紀錄在 `home/records/`：`<id>.json`＋`<id>-photo.jpg`＋`<id>-board.jpg`。檢討判讀時讀這裡，`auto` 與 `final` 不同就是程式認錯的燈。
- 改門面後跑 `python home/bump.py`（一次改 `version.json`、所有 `?v=`、`APP_V`、畫面版本號），不要手改。`config.js` 的版本由 keep_vault 管。
