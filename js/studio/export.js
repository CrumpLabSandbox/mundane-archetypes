// export.js — story JSON, PNG pages and print sheets.
import { DEFS } from '../ink.js';
import { composePage } from './pages.js';
import { charMap, embedAll, clone } from './store.js';
import { download, slug } from './ui.js';

const FONTS = [
  ['Patrick Hand', 'fonts/patrickhand.woff2'],
  ['Patrick Hand SC', 'fonts/patrickhandsc.woff2'],
  ['Abril Fatface', 'fonts/abrilfatface.woff2'],
];
const b64 = buf => {
  let s = ''; const a = new Uint8Array(buf);
  for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
  return btoa(s);
};
let fontCSS = null;
// @font-face rules with the self-hosted fonts inlined, so a PNG keeps its lettering.
export function embeddedFonts() {
  return (fontCSS ||= Promise.all(FONTS.map(async ([fam, url]) => {
    const r = await fetch(new URL(url, document.baseURI));
    if (!r.ok) throw new Error('font ' + url);
    return `@font-face{font-family:'${fam}';src:url(data:font/woff2;base64,${b64(await r.arrayBuffer())}) format('woff2');font-display:block}`;
  })).then(x => x.join('')).catch(e => { fontCSS = null; throw e; }));
}
const defsOnly = () => (DEFS.match(/<defs>[\s\S]*<\/defs>/) || [''])[0];

// The story as a self-contained file (characters embedded).
export function storyJSON(story) {
  const s = clone(story);
  embedAll(s);
  const used = new Set(s.pages.flatMap(p => p.panels.flatMap(pn => (pn.cast || []).map(m => m.who))));
  s.characters = s.characters.filter(c => used.has(c.id) || !c.book);
  delete s.id;
  return { v: 2, title: s.title, author: s.author, characters: s.characters, pages: s.pages };
}
export const downloadStory = story => download(`${slug(story.title)}.story.json`, JSON.stringify(storyJSON(story), null, 2));

// One page → a standalone SVG string (fonts and patterns inside).
export async function pageSVG(story, pi) {
  const style = await embeddedFonts();
  return composePage(story, pi, { ctx: { characters: charMap(story) }, defs: defsOnly(), style });
}

export async function pagePNGBlob(story, pi, scale = 2) {
  const svg = await pageSVG(story, pi);
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const W = img.naturalWidth || 800, H = img.naturalHeight || 1180;
    const cv = document.createElement('canvas');
    cv.width = W * scale; cv.height = H * scale;
    const g = cv.getContext('2d');
    // draw twice: the first pass makes sure the embedded fonts are in use
    g.drawImage(img, 0, 0, cv.width, cv.height);
    await new Promise(r => setTimeout(r, 60));
    g.fillStyle = '#fbf6e9'; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(img, 0, 0, cv.width, cv.height);
    return await new Promise((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('PNG encoding failed'))), 'image/png'));
  } finally { URL.revokeObjectURL(url); }
}
export async function downloadPagePNG(story, pi) {
  const blob = await pagePNGBlob(story, pi);
  download(`${slug(story.title)}-page-${pi + 1}.png`, blob);
}
export async function downloadAllPNG(story) {
  for (let i = 0; i < story.pages.length; i++) { await downloadPagePNG(story, i); await new Promise(r => setTimeout(r, 250)); }
}

// Print / PDF: one comic page per sheet, then the browser's print dialog.
export function printStory(story, o = {}) {
  const root = document.getElementById('print-root');
  const ctx = { characters: charMap(story) };
  root.innerHTML = story.pages.map((_, i) => `<section class="sheet">${composePage(story, i, { ctx, cls: 'printpage' })}</section>`).join('');
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); root.innerHTML = ''; removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  if (!o.noDialog) setTimeout(() => window.print(), 80);
  return root;
}
