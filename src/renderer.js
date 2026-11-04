// Geometry ported from the original titleGenerator.py (GPL-3.0).
export const layouts = {
  horizontal: {
    width: 1937, height: 1022, angle: 155,
    xy: [[-.4189,-.2725],[-.2630,-.2079],[-.1631,-.2920],[.0100,-.2607],[.2235,-.2162],[.4091,-.2118],[-.3170,.2392],[-.0836,.1898],[.1153,.1815],[.3273,.2255]],
    size: [.4471,.3023,.2084,.4784,.3757,.3297,.5000,.3992,.4099,.5430],
    rect: [.258,.48], small: [.014197212183789365,.45401174168297453,.09001956947162426],
  },
  vertical: {
    width: 822, height: 1860, angle: 135,
    xy: [[.2537,-.4113],[.3571,-.2560],[.1655,-.1974],[.2695,-.04839],[.2713,.1401],[.2707,.3025],[-.2257,-.1608],[-.1429,.03468],[-.1758,.1928],[-.2215,.3863],[-.2342,-.1592]],
    size: [.22,.13,.12,.2,.19,.175,.22,.17,.18,.24,.26],
    rect: [.5267,.2333], small: [-.4586374695863747,.12123655913978494,.29838709677419356],
  },
};
export const defaults = { text1: '魔術', text2: '禁書目録', subtitle: '', direction: 'horizontal', theme: 'magic', color1: '#07098a', color2: '#3faed4', angle: 155, box: 'white', background: 'transparent', bgColor: '#ffffff', scale: 1, format: 'png' };
export function normalize(input) {
  const value = { ...defaults, ...input };
  value.direction = value.direction === 'vertical' ? 'vertical' : 'horizontal';
  if (!['magic','science','custom'].includes(value.theme)) value.theme = 'magic';
  // Two + four fixed slots are required by the source layout.
  value.text1 = Array.from(String(value.text1)).slice(0, 2).join('');
  value.text2 = Array.from(String(value.text2)).slice(0, 4).join('');
  value.subtitle = Array.from(String(value.subtitle)).slice(0, 24).join('');
  value.angle = Math.max(0, Math.min(360, Number(value.angle) || 0));
  value.scale = [1, 2, 3].includes(Number(value.scale)) ? Number(value.scale) : 1;
  for (const key of ['color1','color2','bgColor']) if (!/^#[0-9a-f]{6}$/i.test(value[key])) value[key] = defaults[key];
  if (!['white','alpha','outline'].includes(value.box)) value.box = 'white';
  if (!['transparent','solid','image'].includes(value.background)) value.background = 'transparent';
  if (!['png','jpg','svg'].includes(value.format)) value.format = 'png';
  return value;
}
export function gradientVector(width, height, angle) {
  const dx = Math.sin(angle * Math.PI / 180), dy = Math.cos(angle * Math.PI / 180);
  const offsets = [0, (width - 1) * dx, (height - 1) * dy, (width - 1) * dx + (height - 1) * dy];
  const min = Math.min(...offsets), max = Math.max(...offsets);
  return { x1: dx * min, y1: dy * min, x2: dx * max, y2: dy * max };
}
function glyphPath(font, char, x, y, size) {
  // Pillow's default anchor is left/ascender, not the glyph bounding-box top.
  const ascender = Math.ceil(font.ascender * size / font.unitsPerEm);
  return font.getPath(char, x, y + ascender, size, { kerning: false }).toPathData(3);
}
export function makeSVG(raw, fonts, backgroundImage = '') {
  const state = normalize(raw);
  const l = layouts[state.direction], { width: w, height: h } = l;
  const chars = [...Array.from('とある'), ...Array.from(state.text1), ...Array(2 - Array.from(state.text1).length).fill(' '), 'の', ...Array.from(state.text2)];
  let body = '', boxed = '', rectangle = '';
  const missing = new Set();
  const check = (font, char) => { if (char.trim() && font.charToGlyphIndex(char) === 0) missing.add(char); };
  chars.forEach((char, i) => {
    const size = Math.trunc(h * l.size[i]);
    check(fonts.main, char);
    const glyph = fonts.main.charToGlyph(char);
    const metrics = glyph.getMetrics();
    const ratio = size / fonts.main.unitsPerEm;
    const left = Math.min(0, Math.floor(metrics.xMin * ratio));
    const right = Math.max(Math.round(glyph.advanceWidth * ratio), Math.ceil(metrics.xMax * ratio));
    const x = Math.trunc(w / 2 + l.xy[i][0] * w - (right - left) / 2);
    const y = Math.trunc(h / 2 + l.xy[i][1] * h - size / 2);
    const path = `<path d="${glyphPath(fonts.main, char, x, y, size)}"/>`;
    if (i === 6) {
      const cx = Math.trunc(w / 2 + l.xy[i][0] * w), cy = Math.trunc(h / 2 + l.xy[i][1] * h);
      rectangle = `<rect x="${cx - l.rect[0] * w / 2}" y="${cy - l.rect[1] * h / 2}" width="${l.rect[0] * w}" height="${l.rect[1] * h}"/>`;
      boxed = path;
    } else body += path;
  });
  const smallChars = Array.from(state.subtitle);
  if (smallChars.length) {
    const size = Math.trunc(h * l.small[2]);
    const bx = Math.trunc(w / 2 + l.small[0] * w), by = Math.trunc(h / 2 + l.small[1] * h);
    const total = size * smallChars.length * 1.2;
    smallChars.forEach((char, i) => {
      check(fonts.small, char);
      const horizontal = state.direction === 'horizontal';
      const step = total / Math.max(smallChars.length - 1, 1);
      const x = Math.trunc(horizontal ? bx - total / 2 + i * step : bx - size / 2);
      const y = Math.trunc(horizontal ? by - size / 2 : by - total / 2 + i * step);
      body += `<path d="${glyphPath(fonts.small, char, x, y, size)}"/>`;
    });
  }
  const vector = gradientVector(w,h,state.angle);
  const color1 = state.theme === 'science' ? '#e60020' : state.theme === 'magic' ? '#07098a' : state.color1;
  const color2 = state.theme === 'science' ? '#f29038' : state.theme === 'magic' ? '#3faed4' : state.color2;
  let bg = state.background === 'solid' ? `<rect width="${w}" height="${h}" fill="${state.bgColor}"/>` : '';
  if (state.background === 'image' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(backgroundImage)) bg = `<image href="${backgroundImage}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
  const outline = state.box === 'outline' ? ` stroke="${color1}" stroke-width="${h * .005}" paint-order="stroke" stroke-linejoin="round"` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * state.scale}" height="${h * state.scale}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="gradient" gradientUnits="userSpaceOnUse" ${Object.entries(vector).map(([k,v]) => `${k}="${v}"`).join(' ')}><stop offset="0" stop-color="${color1}"/><stop offset=".3" stop-color="${color1}"/><stop offset=".7" stop-color="${color2}"/><stop offset="1" stop-color="${color2}"/></linearGradient><mask id="cutout" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="white"/><g fill="black">${boxed}</g></mask></defs>${bg}<g fill="url(#gradient)">${body}<g mask="url(#cutout)">${rectangle}</g></g>${state.box !== 'alpha' ? `<g fill="white"${outline}>${boxed}</g>` : ''}</svg>`;
  return { svg, width: w * state.scale, height: h * state.scale, missing: [...missing] };
}
