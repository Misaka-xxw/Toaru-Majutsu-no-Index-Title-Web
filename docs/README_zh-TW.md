# 某學都的標題工房 · 網頁版

[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![License: GPL-3.0](https://img.shields.io/github/license/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/LICENSE)
[![Deploy GitHub Pages](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml/badge.svg)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml)

![標題工房](title.png)

[简体中文](../README.md) | [繁體中文](README_zh-TW.md) | [English](README_en.md) | [日本語](README_jp.md) | [한국어](README_ko.md)

當科學與魔法交織之時，故事即將開始！

**[開啟標題工房](https://misaka-xxw.github.io/Toaru-Majutsu-no-Index-Title-Web/)**

模仿《魔法禁書目錄》《科學超電磁砲》風格的純前端標題產生器。改寫自[原版桌面專案](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title)，保留原版字型、主標題座標、字級比例、方框尺寸與漸層計算。無需Python或後端，文字與圖片皆在瀏覽器內處理。

## 功能

- 支援簡體中文、繁體中文、英語、日語與韓語。自動配合瀏覽器語言，並記住手動選擇；切換介面不會更動標題內容。
- 即時預覽、魔法／科學配色、自訂雙色漸層與0–360°角度。橫向 **1937 × 1022**、直向 **822 × 1860**。
- 「とある + 2字 + の + 主標題」，主標題最多16字，第五字起沿用第四字字級向右或向下延伸。支援自動配合畫布、移動與縮放，避免文字被裁切。
- 副標題最多64字，可左右對齊或置中，依實際字形邊界等比縮小；橫向基礎字級92 px、直向68 px。大小標題共用漸層，移動與縮放不改變字形顏色。
- 方框內白色填滿或透明鏤空。整組標題可加0–30 px白色描邊，每次開啟預設關閉；開啟描邊仍保留鏤空。
- 透明、純色或本機圖片背景，支援10 MB以內的PNG/JPG/WebP；保留原圖尺寸且不裁剪。可拖曳標題或調整位置及10%–150%倍率。
- PNG/JPG/SVG以1、2、3倍匯出；JPG透明區域填白。SVG文字轉為路徑並內嵌背景，無需安裝字型。
- 手機版面、鍵盤操作、深淺預覽底色與本機設定記憶。棋盤格不會匯出；圖片只保留於目前工作階段，重設可還原初始狀態。

## 本機開發

需要Node.js 22以上。Windows若受PowerShell執行原則限制，可使用 `npm.cmd`。

```sh
npm ci
npm test
npm run build
npm run dev
```

開啟 `http://127.0.0.1:4173`，可用 `PORT` 更改連接埠。修改後重新建置並重新整理。啟動服務後可執行瀏覽器測試：

```sh
npx playwright install chromium
npm run test:browser
```

測試涵蓋字型、排版、匯出、漸層、描邊、透明鏤空、背景、移動、手機版面及設定還原；產物寫入Git忽略的 `test-results/`。

## GitHub Pages

在[儲存庫設定](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/settings/pages)的 **Pages → Build and deployment → Source** 選擇 **GitHub Actions**。推送 `main` 後，`.github/workflows/pages.yml` 會安裝相依套件、測試、建置並部署 `dist/`。亦可手動執行 **Deploy GitHub Pages**。如有環境審核規則，請核准 `github-pages` 部署。資源使用相對路徑，支援子路徑，無需專用分支或自訂網域。

## 結構與效能

`index.html` 為表單，`src/app.js` 處理互動與匯出，`src/renderer.js` 產生SVG，`src/i18n.js` 提供翻譯，`src/style.css` 處理響應式版面。`public/fonts/` 保存字型，`scripts/` 包含建置工具，`tests/` 包含測試。

執行時使用 `opentype.js` 及原生SVG/Canvas；瀏覽器與Pillow的反鋸齒可能略有不同。字型按需下載，以SHA-256驗證後存入Cache Storage。使用JSDMirror固定標籤 `font-assets-v1`，延遲1.2秒啟動同源備援，15秒逾時。主字型核心約17 KB、副字型約25 KB；CDN僅提供字型，不上傳輸入內容。

快取最近12組字形；拖曳以Pointer Events及 `requestAnimationFrame` 更新SVG屬性，不重建路徑或重新解碼背景。描邊用單一SVG濾鏡，高解析度Canvas只於匯出時建立。翻譯本機打包，無額外框架或請求。

一般建置使用現成字型。修改時執行 `npm run fonts:prepare`，提交清單與子集、建立新的不可變標籤，並更新CDN參照；勿移動既有標籤。

## 來源與授權

作者：Misaka-xxw。程式碼採用 [GPL-3.0](../LICENSE)。字型權利與條件請見[字型說明](../public/fonts/README.md)及內嵌中繼資料；應用程式授權不取代字型授權。
