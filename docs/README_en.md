# Toaru Title Workshop · Web

[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![License: GPL-3.0](https://img.shields.io/github/license/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/LICENSE)
[![Deploy GitHub Pages](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml/badge.svg)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml)

![Toaru Title Workshop](title.png)

[简体中文](../README.md) | [繁體中文](README_zh-TW.md) | [English](README_en.md) | [日本語](README_jp.md) | [한국어](README_ko.md)

**[Open the workshop](https://misaka-xxw.github.io/Toaru-Majutsu-no-Index-Title-Web/)**

When science and magic cross paths, a story begins!

A browser-based title generator inspired by A Certain Magical Index and A Certain Scientific Railgun. Rewritten from the [original desktop project](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title), preserving its fonts, main-title positions, size ratios, boxes and gradient calculation. No Python or server is required. Text and images stay in your browser.

## Features

- Simplified Chinese, Traditional Chinese, English, Japanese and Korean UI. Automatic browser-language detection and remembered manual selection. Switching languages never changes title content.
- Live preview, magic/science palettes and custom two-color gradients with 0–360° angles. Original horizontal **1937 × 1022** and vertical **822 × 1860** layouts.
- Title structure: “とある + 2 characters + の + main title”. Main titles support up to 16 characters; characters after the fourth extend rightward or downward at the fourth character’s size. Automatic fitting and movement keep the title within the canvas.
- Optional subtitle up to 64 characters, justified or centered. Proportional fitting uses actual glyph bounds, with base sizes of 92 px horizontally and 68 px vertically. Both title sizes share a gradient that moves and scales with the text.
- White or transparent boxed character; optional 0–30 px white outline around the combined title. Outlines default to off on every page load; cutouts remain transparent with outlines enabled.
- Transparent, solid or local PNG/JPG/WebP background (up to 10 MB). Original image dimensions are preserved without cropping. Drag the title or adjust its position and 10%–150% scale.
- PNG/JPG/SVG downloads at 1×, 2× or 3×. JPG fills transparency with white. SVG embeds backgrounds and stores glyph paths, so no installed fonts are needed.
- Responsive layout, keyboard controls, light/dark preview and local settings. The checkerboard is not exported. Images remain only for the current session; Reset restores defaults.

## Local development

Requires Node.js 22 or later. On Windows use npm.cmd if PowerShell blocks npm.

```sh
npm ci
npm test
npm run build
npm run dev
```

Open http://127.0.0.1:4173 (or set PORT). Rebuild and refresh after changes. With the server running, execute browser tests:

```sh
npx playwright install chromium
npm run test:browser
```

Tests cover fonts, geometry, all export formats, gradients, outlines, transparent cutouts, images, movement, mobile layouts and settings. Generated artifacts are ignored under test-results/.

## GitHub Pages

In repository **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. Pushing to main runs .github/workflows/pages.yml to install dependencies, test, build and deploy dist/. You can also run **Deploy GitHub Pages** manually. Approve the github-pages environment if required. Relative paths support repository subpaths; no gh-pages branch or custom domain is needed.

## Structure and performance

index.html contains the form; src/app.js handles interaction and exports; src/renderer.js generates SVG; src/i18n.js provides translations; src/style.css handles responsive styling. public/fonts/ holds fonts, scripts/ holds build and preview tools, and tests/ holds automated checks.

Runtime uses opentype.js and native SVG/Canvas. Browser antialiasing may differ slightly from Pillow. Fonts load on demand with SHA-256 validation and Cache Storage. JSDMirror serves immutable font-assets-v1 assets, with same-origin fallback after 1.2 seconds and a 15-second timeout. Core subsets are approximately 17 KB for the main title and 25 KB for subtitles. Only font assets use the CDN; inputs are never uploaded.

Glyph geometry is cached for the latest 12 layouts. Dragging updates SVG attributes via Pointer Events and requestAnimationFrame, without rebuilding paths or decoding backgrounds. One SVG filter handles outlines, and full-resolution Canvas is created only on export. Translations are bundled locally without extra frameworks or network requests.

Normal builds use committed fonts. To change assets, run npm run fonts:prepare, commit the manifest and subsets, create a new immutable tag and update the CDN reference. Never move an existing tag.

## Credits and license

Author: Misaka-xxw. Application code uses [GPL-3.0](../LICENSE). See [font attribution](../public/fonts/README.md) and embedded metadata for separate font rights and conditions.
