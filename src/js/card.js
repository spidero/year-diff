// The shareable card: a self-contained SVG string, also rasterised to PNG.
import { heatLevel } from './stats.js';

export const THEMES = {
  light: { bg: '#fafbfc', ink: '#14232b', soft: '#51626b', del: '#dc7365', delBg: '#fae6e2', add: '#00693f', addBg: '#dcefe7', heat: ['#e8edef', '#b9dccd', '#79b89f', '#338b67', '#00693f'] },
  dark: { bg: '#1c2833', ink: '#eaf0f2', soft: '#a5b5bf', del: '#b5473d', delBg: '#3a2f38', add: '#47b384', addBg: '#20403f', heat: ['#26343f', '#2c5752', '#3a7b6b', '#3f9771', '#47b384'] },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const W = 1200, H = 630;

export function cardSvg(data, { t, f, title, theme = 'light', fonts = [] }) {
  const c = THEMES[theme];
  const out = [];
  const text = (x, y, size, content, { weight = 400, fill = c.ink, anchor = 'start', stretch = 75 } = {}) =>
    out.push(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" style="font-stretch:${stretch}%">${esc(content)}</text>`);
  const rect = (x, y, w, height, fill) => out.push(`<rect x="${x}" y="${y}" width="${w}" height="${height}" fill="${fill}"/>`);

  text(56, 116, Math.min(76, 1088 / (data.login.length * 0.62)), data.login, { weight: 800 });
  text(56, 164, 24, title ? `${title[0]}: ${title[1]}` : `${data.year - 1} / ${data.year}`, { fill: c.soft });

  const keys = ['all', 'commits', 'prs', 'merged', 'issues', 'repos'].filter((k) => data.counts[k]).slice(0, 4);
  const barW = 520;
  keys.forEach((key, i) => {
    const y = 206 + i * 92;
    const [before, now] = data.counts[key];
    const top = Math.max(before, now, 1);
    text(56, y + 14, 17, t.rows[key], { fill: c.soft });
    text(56 + barW, y + 14, 17, f.change([before, now]), { weight: 700, anchor: 'end' });
    [[before, c.del, c.delBg, '−', data.year - 1], [now, c.add, c.addBg, '+', data.year]].forEach(([n, fill, back, sign, year], j) => {
      const ry = y + 24 + j * 27;
      rect(56, ry, barW, 25, back);
      rect(56, ry, 8, 25, fill);
      rect(196, ry, ((barW - 140 - 90) * n) / top, 25, fill);
      text(74, ry + 18, 16, `${sign} ${year}`);
      text(204 + ((barW - 140 - 90) * n) / top, ry + 18, 17, f.num(n), { weight: 800 });
    });
  });

  const left = 640, cell = 14.2, rowH = 27;
  if (data.days) {
    const max = Math.max(1, ...Object.values(data.days));
    for (let m = 0; m < 12; m += 1) {
      const y = 230 + m * rowH;
      text(left, y + 17, 14, f.month(m), { fill: c.soft });
      const length = new Date(Date.UTC(data.year, m + 1, 0)).getUTCDate();
      for (let d = 1; d <= length; d += 1) {
        const iso = `${data.year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        if (iso <= data.window.cur.to) rect((left + 50 + (d - 1) * cell).toFixed(1), y, 12.2, rowH - 3, c.heat[heatLevel(data.days[iso], max)]);
      }
    }
  } else if (data.months) {
    const max = Math.max(1, ...data.months);
    data.months.forEach((n, m) => {
      const y = 230 + m * rowH;
      text(left, y + 17, 14, f.month(m), { fill: c.soft });
      rect(left + 50, y, (350 * n) / max, rowH - 3, c.add);
      text(left + 58 + (350 * n) / max, y + 17, 14, f.num(n));
    });
  }
  text(56, 604, 15, `spidero.github.io/year-diff/${t.locale.slice(0, 2)}/${data.login}/${data.year}`, { fill: c.soft });

  const faces = fonts.map((src) => `@font-face{font-family:"Martian Mono";src:url(${src.url}) format("woff2");font-weight:100 800;font-stretch:75% 112.5%;${src.range ? `unicode-range:${src.range};` : ''}}`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t.cardAlt(data.login, data.year))}" font-family="'Martian Mono',ui-monospace,monospace"><style>${faces}</style><rect width="${W}" height="${H}" fill="${c.bg}"/>${out.join('')}</svg>`;
}

let fontCache = null;
// An SVG used as an image cannot load external files, so the fonts travel inside it.
export function loadFonts() {
  fontCache ??= Promise.all([
    ['fonts/martian-mono-latin.woff2', null],
    ['fonts/martian-mono-latin-ext.woff2', 'U+0100-02BA,U+1E00-1E9F'],
  ].map(async ([path, range]) => {
    const blob = await (await fetch(path)).blob();
    const url = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.replace(/^data:[^;,]*/, 'data:font/woff2'));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    return { url, range };
  })).catch(() => { fontCache = null; return []; });
  return fontCache;
}

export async function svgToPng(svg, scale = 2) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Embedded fonts may finish decoding one frame after the image itself.
    await new Promise((resolve) => setTimeout(resolve, 150));
    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
