// track.js — page-view counting with GoatCounter (no cookies, no personal data).
// The site routes by URL hash, so each view is counted under its own path: '/canon', '/a/II.4', '/story/<id>', '/studio/panel'.
export const GC = 'https://mundane-archetypes.goatcounter.com';

window.goatcounter = { no_onload: true };
const tag = document.createElement('script');
tag.async = true;
tag.src = 'https://gc.zgo.at/count.js';
tag.dataset.goatcounter = GC + '/count';
document.head.append(tag);

let last = '';
// event: true counts an action (for example finishing a story) instead of a page view.
export function track(path, title, event = false) {
  if (!event) { if (path === last) return; last = path; }
  const go = () => { try { window.goatcounter.count({ path, title: title || document.title, event }); } catch { /* blocked or offline */ } };
  if (window.goatcounter.count) go(); else tag.addEventListener('load', go, { once: true });
}

// Public view count for one path (needs "Allow adding visitor counts on your website" in GoatCounter's settings).
// Resolves to a number, 0 when the path has no views yet, or null when counts are unavailable.
export async function views(path) {
  try {
    const r = await fetch(`${GC}/counter/${encodeURIComponent(path)}.json`);
    if (r.status === 404) return 0;
    if (!r.ok) return null;
    return +String((await r.json()).count).replace(/[^\d]/g, '') || 0;
  } catch { return null; }
}
