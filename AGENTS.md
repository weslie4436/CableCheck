# CableCheck

GitHub Pages 靜態站，無建置步驟。`detect.js` 認板子與量燈、`verdict.js` 下結論、`app.js` 畫面。
改 js／圖後提高 `?v=`。測試照片放 `test/`（不進 git）。

## 紀錄存回家裡

- 每次判讀存在手機 IndexedDB，`sync.js` 自動送到家裡收件箱；送不到就留著，下次開啟或切回前景補送。
- 家裡端在 `home/`（不進這個公開庫，自己一個本地 git）：`vault_server.py`（127.0.0.1:8795，只收不給、無鑰匙、有格式檢查與容量上限）、`keep_vault.ps1`（開隧道、把網址寫進 `config.js` 並推 Pages；排程 `CableCheckVault`）。
- 收到的紀錄在 `home/records/`：`<id>.json`＋`<id>-photo.jpg`＋`<id>-board.jpg`。檢討判讀時讀這裡，`auto` 與 `final` 不同就是程式認錯的燈。
- 改門面後跑 `python home/bump.py`（一次改 `version.json`、所有 `?v=`、`APP_V`、畫面版本號），不要手改。`config.js` 的版本由 keep_vault 管。

## 給誰用、怎麼判（2026-12-22 定案）

- 使用者是完全不懂電腦的家人與長輩。畫面只有一個字（留／丟／試）加一句話，不放級別、稱號、術語、腳位。整理紀錄的功能全收在最下面的「紀錄」。
- 丟了收不回來：拿不準的不准說「丟」。
- 只能充電的線＝丟（家裡線太多）；四芯舊網路線＝丟。
- **iPhone（Lightning）線不能用供電燈判生死**：接頭裡有晶片擋在供電線上，供電燈會偏暗或不亮。GND、D+、D− 都亮但供電沒亮 → 「試」（拿去充手機）。12/21 的 11:35、12:15、12:16、12:47 四筆就是這種，曾被誤判成壞線。
- 供電與資料腳的門檻 170（`detect.js` 的 `MAIN`）：38 筆實拍裡真的亮最低 219，微亮最高 123。改門檻前先拿 `home/records/*-photo.jpg` 整批重跑。
