// library.js — optional shared library: POST a character or story as JSON to the URL in
// Settings. The endpoint is not built yet; the button only shows when a URL is set.
import { S } from './store.js';

export async function postToLibrary(kind, data) {
  const url = (S.settings.library || '').trim();
  if (!/^https?:\/\//.test(url)) throw new Error('Set a shared library URL (http or https) in Settings first.');
  let r;
  try {
    r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, data, v: 2, sent: new Date().toISOString() }) });
  } catch { throw new Error('Could not reach the shared library at ' + url + '.'); }
  if (!r.ok) throw new Error(`The shared library answered ${r.status} ${r.statusText}.`);
  return r.headers.get('content-type')?.includes('json') ? r.json() : r.text();
}
