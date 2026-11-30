# とある学都のタイトル工房 · Web版

[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![License: GPL-3.0](https://img.shields.io/github/license/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/LICENSE)
[![Deploy GitHub Pages](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml/badge.svg)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml)

![タイトル工房](title.png)

[简体中文](../README.md) | [繁體中文](README_zh-TW.md) | [English](README_en.md) | [日本語](README_jp.md) | [한국어](README_ko.md)

科学と魔術が交差するとき、物語が始まる！

**[タイトル工房を開く](https://misaka-xxw.github.io/Toaru-Majutsu-no-Index-Title-Web/)**

「とある魔術の禁書目録」「とある科学の超電磁砲」風のタイトルをブラウザーで作成できます。[元のデスクトップ版](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title)のフォント、文字位置、サイズ比率、枠とグラデーション計算を引き継いでいます。Pythonやサーバーは不要です。文字や画像はブラウザー内だけで処理します。

## 機能

- 簡体字・繁体字中国語、英語、日本語、韓国語に対応。ブラウザーの言語を自動判定し、手動選択を保存します。表示言語を変えてもタイトル内容は変わりません。
- 元の横書き **1937 × 1022**、縦書き **822 × 1860** を再現。リアルタイムプレビュー、魔術・科学の配色、任意の2色と0～360°のグラデーション。
- 「とある + 2文字 + の + メインタイトル」。最大16文字で、5文字目から4文字目のサイズで右または下へ延長。自動調整、移動、拡大縮小でキャンバス内に収めます。
- サブタイトルは任意・最大64文字。両端揃えまたは中央揃え。実際の字形境界で縦横比を維持して縮小し、基本サイズは横書き92 px、縦書き68 pxです。大小の文字でグラデーションを共有し、移動・拡大縮小でも色を維持します。
- 枠内の白塗りまたは透明な切り抜き。全体に0～30 pxの白い縁取りを設定でき、ページを開くたびにオフになります。縁取りを付けても切り抜きは透明です。
- 透明・単色・ローカル画像の背景。PNG/JPG/WebP、最大10 MB。元の画像サイズを維持し、切り抜きません。ドラッグ、位置調整、10～150%の倍率に対応。端では移動を制限し、文字全体を表示します。
- PNG/JPG/SVGを1・2・3倍で出力。JPGの透明部分は白になります。SVGの文字はパス化され、背景も埋め込まれるためフォントのインストールは不要です。
- モバイル表示、キーボード操作、明暗プレビュー、ローカル設定保存。チェック柄は出力されず、画像は現在のセッションのみ保持されます。リセットで初期状態に戻ります。

## ローカル開発

Node.js 22以降が必要です。WindowsのPowerShellで制限がある場合は `npm.cmd` を使用してください。

```sh
npm ci
npm test
npm run build
npm run dev
```

`http://127.0.0.1:4173` を開きます。`PORT` でポートを変更できます。修正後は再ビルドして更新してください。サーバー起動後にブラウザーテストを実行できます。

```sh
npx playwright install chromium
npm run test:browser
```

フォント、配置、出力形式、グラデーション、縁取り、透明な切り抜き、背景、移動、モバイル表示、設定復元を検証します。生成物はGit管理対象外の `test-results/` に保存します。

## GitHub Pages

[リポジトリ設定](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/settings/pages)の **Pages → Build and deployment → Source** で **GitHub Actions** を選択します。`main` へのpushで `.github/workflows/pages.yml` が依存関係のインストール、テスト、ビルド、`dist/` のデプロイを行います。**Deploy GitHub Pages** の手動実行も可能です。必要なら `github-pages` 環境を承認してください。相対パスでサブパスに対応し、専用ブランチや独自ドメインは不要です。

## 構成とパフォーマンス

`index.html` はフォーム、`src/app.js` は操作と出力、`src/renderer.js` はSVG、`src/i18n.js` は翻訳、`src/style.css` はレスポンシブ表示を担当します。`public/fonts/` にフォント、`scripts/` にツール、`tests/` に自動テストがあります。

`opentype.js` と標準SVG/Canvasを使用します。Pillowとはアンチエイリアスが多少異なります。必要なフォントだけを読み込み、SHA-256で検証してCache Storageへ保存します。JSDMirrorの固定タグ `font-assets-v1` を使い、1.2秒後に同一オリジンへのフォールバックを開始、15秒でタイムアウトします。基本フォントはメイン約17 KB、サブ約25 KB。CDNにはフォントだけを要求し、入力内容は送信しません。

最新12配置をキャッシュし、ドラッグ中はPointer Eventsと `requestAnimationFrame` でSVG属性のみ更新。字形再生成や背景の再デコードは行いません。縁取りは単一のSVGフィルター、高解像度Canvasは出力時のみ使用。翻訳は追加フレームワークや通信なしで同梱します。

通常は収録済みフォントを使用します。変更時は `npm run fonts:prepare` を実行し、マニフェストとサブセットをコミットして新しい固定タグを作成し、CDN参照を更新してください。既存のタグは移動しないでください。

## 作者・ライセンス

作者：Misaka-xxw。コードは [GPL-3.0](../LICENSE)。フォントの条件は [フォント説明](../public/fonts/README.md) と埋め込みメタデータを参照してください。アプリのライセンスはフォントの利用条件を置き換えません。
