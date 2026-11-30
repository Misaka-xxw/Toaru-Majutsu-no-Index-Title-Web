import './i18n.js';
import { createFont } from './font-loader.js';
import { defaults, normalize, layouts, canvasSize, makeSVG, placement, gradientVector, gradientTransform, palette } from './renderer.js';

const form = document.querySelector('#editor');
const preview = document.querySelector('#preview');
const loading = document.querySelector('#loading');
const notice = document.querySelector('#notice');
const download = document.querySelector('#download');
const fonts = {};
let state = { ...defaults }, backgroundImage = '', result, frame, busy = false, imageVersion = 0;
let smallFontPromise;
let renderVersion = 0;
let previewFrame, drag;
let backgroundSize;
const storageKey = 'toaru-workshop-v1';

function message(text, error = false) {
  notice.textContent = text;
  notice.classList.toggle('error', error);
}
function smallFont() {
  if (!smallFontPromise) smallFontPromise = createFont('small').then(font => { fonts.small = font; return font; }).catch(error => { smallFontPromise = undefined; throw error; });
  return smallFontPromise;
}
function syncControls() {
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.style.setProperty('--custom-start',state.color1);
  document.documentElement.style.setProperty('--custom-end',state.color2);
  for (const [key, value] of Object.entries(state)) {
    const control = form.elements.namedItem(key);
    if (control?.type === 'checkbox') control.checked = Boolean(value);
    else if (control) control.value = String(value);
  }
  document.querySelector('#custom-colors').hidden = state.theme !== 'custom';
  document.querySelector('#solid-control').hidden = state.background !== 'solid';
  document.querySelector('#image-control').hidden = state.background !== 'image';
  document.querySelector('#angle-value').value = `${state.angle}°`;
  document.querySelector('#outline-width-value').value = state.outlineWidth ? `${state.outlineWidth} px` : '关闭';
  document.querySelector('#offset-x-value').value = `${Number(state.offsetX.toFixed(1))}%`;
  document.querySelector('#offset-y-value').value = `${Number(state.offsetY.toFixed(1))}%`;
  document.querySelector('#title-zoom-value').value = `${state.titleZoom}%`;
  preview.classList.toggle('drag-enabled',state.dragEnabled);
  document.querySelector('#layout-name').textContent = state.direction === 'horizontal' ? '横向排版' : '纵向排版';
  document.querySelector('#export-note').textContent = state.format === 'jpg' ? 'JPG 的透明区域将填白。' : state.format === 'svg' ? 'SVG 可无损缩放。' : 'PNG 支持透明背景。';
}
function updatePreview() {
  cancelAnimationFrame(previewFrame);
  previewFrame = requestAnimationFrame(()=>{
    if(!result) return;
    const svg=preview.querySelector('svg'),l=canvasSize(state,backgroundSize);
    const p=placement(state,result.geometryBounds,backgroundSize);
    const transform=`translate(${p.x} ${p.y}) scale(${p.scale})`;
    svg.querySelector('#title-position').setAttribute('transform',transform);
    svg.querySelector('#cutout-position').setAttribute('transform',transform);
    const composite=svg.querySelector('#title-composite');
    if(state.outlineWidth)composite.setAttribute('filter','url(#white-outline)');
    else composite.removeAttribute('filter');
    svg.querySelector('feMorphology').setAttribute('radius',state.outlineWidth);
    const gradient=svg.querySelector('#gradient');
    gradient.setAttribute('gradientTransform',gradientTransform(p));
    const original=layouts[state.direction];
    for(const [key,value] of Object.entries(gradientVector(original.width,original.height,state.angle))) gradient.setAttribute(key,value);
    const colors=palette(state);
    gradient.querySelectorAll('stop').forEach((stop,i)=>stop.setAttribute('stop-color',colors[i<2?0:1]));
    svg.querySelector('#canvas-background')?.setAttribute('fill',state.bgColor);
    svg.setAttribute('width',l.width*state.scale);svg.setAttribute('height',l.height*state.scale);
    document.querySelector('#dimensions').textContent=`${l.width*state.scale} × ${l.height*state.scale}`;
  });
}
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify({...state,outlineWidth:0})); } catch { /* Private browsing or storage full: editor still works. */ }
}
async function render() {
  cancelAnimationFrame(previewFrame);
  const version = ++renderVersion;
  download.disabled = true;
  result = undefined;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(async () => {
    if (!fonts.main) return;
    download.disabled = true;
    result = undefined;
    try {
      loading.hidden = false;
      loading.textContent = '正在准备标题字形…';
      const snapshot = {...state};
      await Promise.all([
        fonts.main.ensure(`とある${snapshot.text1}の${snapshot.text2}`),
        snapshot.subtitle ? smallFont().then(font=>font.ensure(snapshot.subtitle)) : Promise.resolve(),
      ]);
      if (version !== renderVersion) return;
      result = makeSVG(state, fonts, backgroundImage,backgroundSize);
      preview.innerHTML = result.svg;
      preview.setAttribute('aria-label', `とある${state.text1}の${state.text2}${state.subtitle ? `，${state.subtitle}` : ''}`);
      document.querySelector('#dimensions').textContent = `${result.width} × ${result.height}`;
      loading.hidden = true;
      message(result.missing.length ? `原版字体不含以下字符：${result.missing.join('、')}。请替换这些字符。` : state.background === 'image' && !backgroundImage ? '请选择一张背景图片；当前画布为透明背景。' : '');
      download.disabled = busy || result.missing.length > 0;
    } catch (error) {
      if (version !== renderVersion) return;
      loading.hidden = true;
      message(error.message || '预览失败，请刷新后重试。', true);
    }
  });
}
form.addEventListener('submit', event => event.preventDefault());
document.addEventListener('input', event => {
  if (event.target.form !== form) return;
  if (event.isComposing || form.dataset.composing) return;
  if (!event.target.name) return;
  const oldDirection = state.direction;
  state = normalize({...Object.fromEntries(new FormData(form)),fitExtended:form.elements.fitExtended.checked,dragEnabled:form.elements.dragEnabled.checked});
  if (state.direction !== oldDirection) state.angle = layouts[state.direction].angle;
  syncControls();
  persist();
  const paintOnly = new Set(['offsetX','offsetY','titleZoom','outlineWidth','fitExtended','dragEnabled','angle','theme','color1','color2','bgColor','format','scale']);
  if(result&&paintOnly.has(event.target.name)) updatePreview();
  else render();
});
// Avoid cutting an active Chinese/Japanese IME composition.
form.addEventListener('compositionstart', () => { form.dataset.composing = 'true'; });
form.addEventListener('compositionend', event => { delete form.dataset.composing; event.target.dispatchEvent(new Event('input', { bubbles: true })); });

document.querySelectorAll('[data-example]').forEach(button => button.addEventListener('click', () => {
  const examples = { magic: ['魔術','禁書目録','magic'], science: ['科学','超電磁砲','science'], workshop: ['學都','標題工房','magic'] };
  const [text1,text2,theme] = examples[button.dataset.example];
  Object.assign(state, { text1,text2,theme });
  syncControls(); persist(); render();
}));
document.querySelector('#reset').addEventListener('click', () => {
  state = { ...defaults }; backgroundImage = ''; backgroundSize=undefined; imageVersion++;
  document.querySelector('#background-file').value = '';
  document.querySelector('#file-note').textContent = 'PNG、JPG 或 WebP，最大 10 MB，保留原图尺寸。';
  syncControls(); persist(); render();
});
document.querySelector('#reset-position').addEventListener('click',()=>{
  Object.assign(state,{offsetX:0,offsetY:0,titleZoom:100});
  syncControls();persist();if(result)updatePreview();else render();
});
function canvasPoint(event) {
  const matrix=preview.querySelector('svg')?.getScreenCTM();
  return matrix ? new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse()) : null;
}
preview.addEventListener('pointerdown',event=>{
  if(!state.dragEnabled||!result||busy||event.button!==0)return;
  const point=canvasPoint(event);if(!point)return;
  event.preventDefault();preview.setPointerCapture(event.pointerId);
  drag={id:event.pointerId,point,x:state.offsetX,y:state.offsetY};
  preview.classList.add('dragging');download.disabled=true;
});
preview.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return;
  const point=canvasPoint(event);if(!point)return;
  const l=canvasSize(state,backgroundSize);
  state.offsetX=Math.max(-100,Math.min(100,drag.x+(point.x-drag.point.x)/l.width*100));
  state.offsetY=Math.max(-100,Math.min(100,drag.y+(point.y-drag.point.y)/l.height*100));
  form.elements.offsetX.value=state.offsetX;form.elements.offsetY.value=state.offsetY;
  document.querySelector('#offset-x-value').value=`${state.offsetX.toFixed(1)}%`;
  document.querySelector('#offset-y-value').value=`${state.offsetY.toFixed(1)}%`;
  updatePreview();
});
function endDrag(event) {
  if(!drag||drag.id!==event.pointerId)return;
  drag=undefined;preview.classList.remove('dragging');
  if(preview.hasPointerCapture(event.pointerId))preview.releasePointerCapture(event.pointerId);
  persist();download.disabled=busy||!result||result.missing.length>0;
}
preview.addEventListener('pointerup',endDrag);
preview.addEventListener('pointercancel',endDrag);
preview.addEventListener('lostpointercapture',endDrag);
document.querySelector('#preview-bg').addEventListener('click', event => {
  const dark = document.querySelector('#preview-stage').classList.toggle('dark');
  event.currentTarget.setAttribute('aria-pressed', String(dark));
  event.currentTarget.textContent = dark ? '切换浅色底 ◐' : '切换深色底 ◐';
});
document.querySelector('#background-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  const version = ++imageVersion;
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    message('请选择不超过 10 MB 的 PNG、JPG 或 WebP 图片。', true);
    event.target.value = ''; return;
  }
  try {
    // Decode and re-encode locally: reject malformed data and strip metadata.
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
    if (version !== imageVersion) return;
    backgroundImage = canvas.toDataURL('image/png');
    backgroundSize = {width:canvas.width,height:canvas.height};
    state.background = 'image';
    state.dragEnabled = true;
    document.querySelector('#file-note').textContent = `${file.name} · ${canvas.width} × ${canvas.height}，仅在本次会话保留。`;
    syncControls(); persist(); render();
  } catch { message('图片无法读取，请换一张图片重试。', true); }
});
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = filename;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
download.addEventListener('click', async () => {
  if (!result || busy) return;
  busy = true; download.disabled = true;
  // Generate the export from current state; dragging/painting only update DOM
  // attributes during preview and never rebuild/serialize paths per pointer event.
  const snapshot = makeSVG(state,fonts,backgroundImage,backgroundSize), format = state.format;
  const filename = `とある${state.text1}の${state.text2}`.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
  try {
    const svgBlob = new Blob([snapshot.svg], { type: 'image/svg+xml;charset=utf-8' });
    if (format === 'svg') saveBlob(svgBlob, `${filename}.svg`);
    else {
      const url = URL.createObjectURL(svgBlob);
      try {
        const image = new Image();
        await new Promise((resolve,reject) => { image.onload = resolve; image.onerror = () => reject(new Error('图片转换失败，请改用 SVG 导出。')); image.src = url; });
        const canvas = document.createElement('canvas');
        canvas.width = snapshot.width; canvas.height = snapshot.height;
        const ctx = canvas.getContext('2d');
        if (format === 'jpg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,canvas.width,canvas.height); }
        ctx.drawImage(image,0,0);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, format === 'jpg' ? 'image/jpeg' : 'image/png', .95));
        if (!blob) throw new Error('图片导出失败，请降低导出尺寸重试。');
        saveBlob(blob, `${filename}.${format}`);
      } finally { URL.revokeObjectURL(url); }
    }
    message(`${format.toUpperCase()} 已生成，正在下载。`);
  } catch (error) { message(error.message || '导出失败，请重试。', true); }
  finally { busy = false; download.disabled = !result || result.missing.length > 0; }
});
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
  if (saved && typeof saved === 'object') state = normalize({...saved,outlineWidth:0});
} catch { /* Invalid old settings should not prevent startup. */ }
syncControls();
try {
  fonts.main = await createFont('main');
  render();
} catch (error) { loading.textContent = `${error.message} 刷新页面可重新加载。`; message('原版字体未能加载，暂时无法导出。', true); }
