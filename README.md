<center>
<h1 align="center">
某学都的标题工房·网页版
</h1>
<h6 align="center">
当科学与魔法交织之时，故事即将开始!
</h6>
<div align="center">

[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/package.json)
[![License: GPL-3.0](https://img.shields.io/github/license/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/blob/main/LICENSE)
[![Deploy GitHub Pages](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml/badge.svg)](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/actions/workflows/pages.yml)


[简体中文](README.md) | [繁體中文](docs/README_zh-TW.md) | [English](docs/README_en.md) | [日本語](docs/README_jp.md) | [한국어](docs/README_ko.md)
</div>
</center>

![标题工房](docs/title.png)

とある、あなたの物語。纯前端的某系列风格标题生成器。模仿某科学的超电磁炮/魔法禁书目录风格

**在线使用：[打开标题工房](https://misaka-xxw.github.io/Toaru-Majutsu-no-Index-Title-Web/)**

基于 [原版桌面项目](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title) 重写，使用原版主标题字体、字符坐标、字号比例、方框尺寸与渐变计算，不需要 Python 或后端服务器。文字、背景图片均在浏览器内处理。

## 功能

- 支持简体中文、繁体中文、英语、日语及韩语界面，自动识别浏览器语言并记住手动选择；切换语言不会改变标题内容。

- 实时预览、魔法/科学配色、自定义双色渐变及 0–360° 角度。
- 原版横向 **1937 × 1022** / 纵向 **822 × 1860** 排版。
- 「とある + 2 字 + の + 主标题」：前四字保留原版字位，主标题最多 16 字；第五字开始沿用第四字的字号，横向向右、纵向向下延伸。可自动缩放整个标题以适配固定画布，也可关闭适配后自行移动与缩放。
- 可选副标题（64 字以内）：默认在参考区域两端对齐，也可居中；单字自动居中，长文字等比缩小。横版保留 92 px、竖版 68 px 基础字号，按真实字形边界控制端点，不拉伸字形。
- 主标题与副标题共享同一文字坐标中的渐变，类似整张文字蒙版；整体移动、缩放时字形颜色保持不变。
- 页面随魔法/科学配色切换为蓝青/红橙主题。
- 方框内白色填充或透明镂空；独立的 **0–30 px 整体白色描边** 在大小标题合成之后应用，不改变文字配色。镂空在描边之后裁切，开启描边也不会把字形重新填白。
- 透明、纯色或本地图片背景（PNG/JPG/WebP，10 MB 以内）；图片背景采用原图尺寸作为画布，不裁剪、不缩小原图。
- 可在预览中拖动整个标题，也可调整水平/垂直位置与 10%–150% 标题缩放；上传图片后自动启用拖动。标题移动到边缘时停止，放大超出画布时自动限制大小，保留完整文字。「恢复位置」可还原移动与缩放。
- **PNG / JPG / SVG** 导出，支持 1×、2×、3× 尺寸；JPG 的透明区域填充白色。
- SVG 全部文字转为路径，可独立打开及无损缩放，无需安装字体。
- 手机布局、键盘操作、深浅预览底色，以及浏览器本地设置记忆。

预览棋盘格及深色预览底色不会出现在导出文件中。背景图片仅在当前会话保留，不写入本地存储。设置保存在当前浏览器，点击「重置」恢复初始状态。描边每次打开页面默认关闭，不恢复旧的描边宽度，只有手动调节后才启用。

## 本地开发

需要 Node.js 22 或更新版本。Windows 如遇 PowerShell 执行策略限制，可将 `npm` 替换为 `npm.cmd`。

```sh
npm ci
npm test
npm run build
npm run dev
```

打开终端显示的 `http://127.0.0.1:4173`。修改后重新运行 `npm run build` 并刷新网页。可使用环境变量 `PORT` 更改端口。

端到端验证（先构建并启动本地服务）：

```sh
npx playwright install chromium
npm run test:browser
```

浏览器测试覆盖三种格式的实际下载、横竖布局、高清尺寸、副标题、背景图片、重置、缺失字形、手机页面及设置恢复。截图与导出样例写入被 Git 忽略的 `test-results/`。

还会逐像素验证副标题的全局渐变、大小标题外的白色描边，检查拖动时复用同一个 SVG/背景元素，以及长标题延伸后画布尺寸不变。

透明镂空回归测试覆盖横竖排版、移动与缩放、描边开关，以及透明、纯色和图片背景，验证镂空区域实际透明或正确露出背景；另检查旧描边偏好不会在打开页面时自动启用。

## GitHub Pages

本项目自带 `.github/workflows/pages.yml`：推送到 `main` 后自动安装依赖、运行单元测试、构建并部署 `dist/`。

在 [仓库 Pages 设置](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title-Web/settings/pages) 中，将 **Build and deployment → Source** 设为 **GitHub Actions**。然后推送代码，或在 Actions 的 **Deploy GitHub Pages** 中点击 **Run workflow**。不需要创建 `gh-pages` 分支，也不需要配置自定义域名。

如果仓库有环境审批规则，需要在 Actions 中允许 `github-pages` 环境部署。网站中所有资源均使用相对路径，兼容 GitHub Pages 仓库子路径。

## 项目结构

```text
index.html                  页面和表单
src/app.js                  交互、字体加载、预览、图片导出
src/renderer.js             原版排版与 SVG 矢量生成
src/style.css               响应式页面样式
public/fonts/               原版字体源文件及来源说明
scripts/build.mjs           JS 打包与字体无损 WOFF 压缩
scripts/serve.mjs            本地静态预览服务
scripts/import-fonts.mjs     原版字体迁移工具（正常开发不需要运行）
tests/                      排版/字体测试和浏览器测试
.github/workflows/pages.yml 自动部署
```

运行时仅依赖 `opentype.js` 解析字体，使用原生 SVG 与 Canvas 导出。主标题的字符字位和渐变数值保持一致，副标题另行修正排版；浏览器矢量栅格化与 Pillow 的字体 hinting、抗锯齿可能存在少量像素差异。

## 静态网页性能

- 字体按需加载、校验并缓存，使用低内存字形解析，不需要后端或运行时 CDN 脚本依赖。
- 字形路径缓存限定为最近 12 种排版；移动、缩放、角度、颜色、描边、导出倍率变化均不重新计算文字轮廓。
- 拖动使用 Pointer Events 与 `requestAnimationFrame`，每帧只调整 SVG 属性，不替换 SVG、不重新解码背景、不把整张图序列化。
- 白色描边使用单个原生 SVG 合成滤镜，仅开启时生效；处理范围固定为画布，不使用 JavaScript 全图像素循环。
- 只有点击导出时才生成当前设置的完整文件与高清 Canvas；导出文件中的图片背景内嵌，不依赖浏览器临时地址。

## 字体加载与国内加速

- 使用 [JSDMirror](https://github.com/jsdmirror/JSDMirror) 国内 CDN，并固定到仓库的 `font-assets-v1` 标签，避免分支缓存导致文件版本混用。
- 原版 TTF 按 Unicode 范围拆分为 WOFF；保留用到的原始 TrueType 字形字节、复合字形依赖、advance width 和字形边界。默认标题只加载约 **17 KB** 核心字体，副标题核心字体约 **25 KB**，其余字符按需并行下载。
- 每个文件使用构建时生成的 SHA-256 校验，验证后写入浏览器 Cache Storage，重复访问无需重新下载；存储不可用时仍可正常使用。
- CDN 请求异常或缓慢时自动请求同源副本（延迟 1.2 秒启动回退请求，单个请求最多 15 秒）；最快通过校验的响应生效。`localhost` 开发环境直接使用本地文件。
- 加速仅用于字体静态资源，输入内容和背景图片不上传。

字体资源已经包含在仓库内，正常构建无需重新生成。修改原始字体或拆分策略时运行 `npm run fonts:prepare`，提交 `public/fonts/manifest.json` 和 `public/fonts/subsets/`，并为新资源创建新的不可变标签，同时更新 `src/font-loader.js` 的 CDN 标签。不要移动已有字体标签。字体来源说明及原始文件仍保留在 `public/fonts/`。

## 来源与许可

原作者：Misaka-xxw。应用代码沿用 [GPL-3.0](LICENSE)。第三方字体的版权与使用条件见 [字体说明](public/fonts/README.md) 及字体内嵌元数据；应用许可证不替代字体自身许可。
