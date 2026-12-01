// pages.js — comic-page geometry and composition. One SVG per page, used for the Story
// preview, the PNG export and the print sheets alike.
import { renderStory } from '../stage.js';
import { LAYOUTS } from '../catalog.js';
import { INK, PAPER } from '../ink.js';
import { esc } from './ui.js';

export const PAGE_W = 800, PAGE_H = 1180, MARGIN = 34, GUTTER = 14, TITLE_H = 96, FOOT_H = 30;

// Cells as [x, y, w, h] fractions of the page's art area, in reading order.
const half = 0.5, third = 1 / 3;
export const CELLS = {
  splash: [[0, 0, 1, 1]],
  'two-tier': [[0, 0, 1, half], [0, half, 1, half]],
  'three-tier': [[0, 0, 1, third], [0, third, 1, third], [0, 2 * third, 1, third]],
  'l-shape': [[0, 0, 0.6, 1], [0.6, 0, 0.4, half], [0.6, half, 0.4, half]],
  'strip-3': [[0, 0, third, 1], [third, 0, third, 1], [2 * third, 0, third, 1]],
  'grid-4': [[0, 0, half, half], [half, 0, half, half], [0, half, half, half], [half, half, half, half]],
  five: [[0, 0, 0.45, 0.32], [0.45, 0, 0.55, 0.32], [0, 0.32, 1, 0.36], [0, 0.68, 0.55, 0.32], [0.55, 0.68, 0.45, 0.32]],
  // a wide banner over two or three panels, two over a banner, and a short top over a tall bottom
  'banner-2': [[0, 0, 1, 0.42], [0, 0.42, half, 0.58], [half, 0.42, half, 0.58]],
  'banner-3': [[0, 0, 1, 0.45], [0, 0.45, third, 0.55], [third, 0.45, third, 0.55], [2 * third, 0.45, third, 0.55]],
  'two-banner': [[0, 0, half, 0.5], [half, 0, half, 0.5], [0, 0.5, 1, 0.5]],
  'big-bottom': [[0, 0, 1, 0.36], [0, 0.36, 1, 0.64]],
  six: [[0, 0, half, third], [half, 0, half, third], [0, third, half, third], [half, third, half, third], [0, 2 * third, half, third], [half, 2 * third, half, third]],
};
const ART_H = { 'strip-3': 300 }; // a strip is a short, wide page

export const layoutN = id => LAYOUTS.find(l => l.id === id)?.n || CELLS[id]?.length || 1;
export const layoutFor = n => LAYOUTS.find(l => l.n === n)?.id || (n > 6 ? 'six' : 'splash');

// Page size and cell rectangles (in page units). first: page 1 carries the title band.
export function geom(layout, first = false) {
  const cells = CELLS[layout] || CELLS.splash;
  const top = MARGIN + (first ? TITLE_H : 0);
  const artW = PAGE_W - 2 * MARGIN;
  const artH = ART_H[layout] ?? (PAGE_H - top - FOOT_H - MARGIN * 0.4); // every full page is the same size
  const H = top + artH + FOOT_H + MARGIN * 0.4;
  const g = GUTTER / 2;
  const rects = cells.map(([fx, fy, fw, fh]) => {
    const x0 = MARGIN + fx * artW, y0 = top + fy * artH, x1 = MARGIN + (fx + fw) * artW, y1 = top + (fy + fh) * artH;
    const l = fx > 0 ? g : 0, t = fy > 0 ? g : 0, r = fx + fw < 0.999 ? g : 0, b = fy + fh < 0.999 ? g : 0;
    return { x: x0 + l, y: y0 + t, w: x1 - x0 - l - r, h: y1 - y0 - t - b };
  });
  return { W: PAGE_W, H: Math.round(H), cells: rects, top, artH };
}

// The aspect ratio a panel is drawn at: its cell's (or 4:3 if it falls outside the layout).
export function panelAspect(story, pi, ni) {
  const page = story.pages[pi];
  const c = page && geom(page.layout, pi === 0).cells[ni];
  return c ? c.w / c.h : 4 / 3;
}

// Place a renderStory() <svg> into a cell: give it a position and size.
const place = (svg, c) => svg.replace(/^<svg\b[^>]*?viewBox="([^"]+)"[^>]*>/, (m, vb) => `<svg x="${c.x.toFixed(1)}" y="${c.y.toFixed(1)}" width="${c.w.toFixed(1)}" height="${c.h.toFixed(1)}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice">`);

// o: { ctx, defs (string of <defs>), style (CSS text), cls, interactive }
export function composePage(story, pi, o = {}) {
  const page = story.pages[pi], first = pi === 0;
  const G = geom(page.layout, first);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G.W} ${G.H}" width="${G.W}" height="${G.H}" class="${o.cls || 'comicpage'}" role="img" aria-label="${esc(story.title)}, page ${pi + 1}">`;
  if (o.style) s += `<style>${o.style}</style>`;
  if (o.defs) s += o.defs;
  s += `<rect width="${G.W}" height="${G.H}" fill="#fbf6e9"/>`;
  if (first) {
    const title = story.title || 'Untitled', fs = title.length > 30 ? 34 : 46;
    s += `<text x="${MARGIN}" y="${MARGIN + 50}" font-family="'Abril Fatface',Georgia,serif" font-size="${fs}" fill="${INK}">${esc(title)}</text>`;
    if (story.author) s += `<text x="${MARGIN + 2}" y="${MARGIN + 80}" font-family="'Patrick Hand SC','Patrick Hand',sans-serif" font-size="20" fill="${INK}">by ${esc(story.author)}</text>`;
    s += `<line x1="${MARGIN}" y1="${MARGIN + TITLE_H - 8}" x2="${G.W - MARGIN}" y2="${MARGIN + TITLE_H - 8}" stroke="${INK}" stroke-width="3"/>`;
  }
  G.cells.forEach((c, i) => {
    const p = page.panels[i];
    s += `<g class="cell" data-panel="${i}">`;
    if (p) {
      let art;
      try { art = renderStory(p, o.ctx || {}, c.w / c.h).svg; } catch (e) { console.error('panel', pi, i, e); art = `<svg viewBox="0 0 400 300"><rect width="400" height="300" fill="${PAPER}"/></svg>`; }
      s += place(art, c);
    } else {
      s += `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" fill="#f1ead6"/><text x="${c.x + c.w / 2}" y="${c.y + c.h / 2}" text-anchor="middle" font-family="'Patrick Hand SC',sans-serif" font-size="20" fill="#9a907f">empty panel</text>`;
    }
    // memory panels get a soft, rounded, thin border; the present keeps the hard ink frame
    s += p?.mood === 'imagined'
      ? `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="10" fill="none" stroke="#5f7f9c" stroke-width="2.6" stroke-dasharray="10 6"/>`
      : p?.mood === 'memory'
      ? `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="16" fill="none" stroke="#8a7a62" stroke-width="2.2"/>`
      : `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" fill="none" stroke="${INK}" stroke-width="4"/>`;
    if (o.interactive) s += `<rect class="hit" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" fill="transparent"/>`;
    s += `</g>`;
  });
  const footY = G.top + G.artH + FOOT_H - 6;
  s += `<text x="${MARGIN}" y="${footY}" font-family="'Patrick Hand SC','Patrick Hand',sans-serif" font-size="15" fill="#6f665a">${esc(story.title || '')}</text>`;
  s += `<text x="${G.W - MARGIN}" y="${footY}" text-anchor="end" font-family="'Patrick Hand SC','Patrick Hand',sans-serif" font-size="15" fill="#6f665a">${pi + 1}</text>`;
  if (page.panels.length > G.cells.length) s += `<text x="${G.W / 2}" y="${footY}" text-anchor="middle" font-family="'Patrick Hand',sans-serif" font-size="14" fill="#c2412f">${page.panels.length - G.cells.length} panel(s) don't fit this layout</text>`;
  return s + `</svg>`;
}
