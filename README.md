# 某学都的标题工房 · Web

とある、あなたの物語。纯前端的某系列风格标题生成器。

**在线使用：[打开标题工房](https://misaka-xxw.github.io/Toaru-Majutsu-no-Index-Title-Web/)**

基于 [原版桌面项目](https://github.com/Misaka-xxw/Toaru-Majutsu-no-Index-Title) 重写，使用原版字体、字符坐标、字号比例、方框尺寸与渐变计算，不需要 Python、服务器或第三方字体服务。文字、背景图片均在浏览器内处理。

## 功能

- 实时预览、魔法/科学配色、自定义双色渐变及 0–360° 角度。
- 原版横向 **1937 × 1022** / 纵向 **822 × 1860** 排版。
- 固定「とある + 2 字 + の + 4 字」字位；不足字数保留空位，超出自动截断，缺失字形会提示。
- 可选副标题（24 字以内，使用原版字体和排版算法）。
- 方框内白色填充、透明镂空或填充加描边。
- 透明、纯色或本地图片背景（PNG/JPG/WebP，10 MB 以内，居中裁切）。
- **PNG / JPG / SVG** 导出，支持 1×、2×、3× 尺寸；JPG 的透明区域填充白色。
- SVG 全部文字转为路径，可独立打开及无损缩放，无需安装字体。
- 手机布局、键盘操作、深浅预览底色，以及浏览器本地设置记忆。

预览棋盘格及深色预览底色不会出现在导出文件中。背景图片仅在当前会话保留，不写入本地存储。设置保存在当前浏览器，点击「重置」恢复初始状态。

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

运行时仅依赖 `opentype.js` 解析字体，使用原生 SVG 与 Canvas 导出。构建将原版 TTF 无损压缩为 WOFF，副标题字体按需加载，不使用 CDN。原版的字符字位和渐变数值保持一致；浏览器矢量栅格化与 Pillow 的字体 hinting、抗锯齿可能存在少量像素差异。

## 来源与许可

原作者：Misaka-xxw。应用代码沿用 [GPL-3.0](LICENSE)。第三方字体的版权与使用条件见 [字体说明](public/fonts/README.md) 及字体内嵌元数据；应用许可证不替代字体自身许可。
