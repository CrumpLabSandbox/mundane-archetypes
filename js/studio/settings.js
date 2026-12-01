// settings.js — the Settings dialog: Claude key or proxy, model, shared library, dry run.
import { S, MODELS, saveSettings } from './store.js';
import { h, btn, field, select, modal } from './ui.js';
import { testConnection } from './claude.js';

export function openSettings(onChange = () => { }) {
  const st = S.settings;
  const key = h('input', { type: 'password', value: st.apiKey, placeholder: 'sk-ant-…', autocomplete: 'off', spellcheck: false });
  const show = h('input', { type: 'checkbox' });
  show.addEventListener('change', () => { key.type = show.checked ? 'text' : 'password'; });
  const proxy = h('input', { type: 'url', value: st.proxy, placeholder: 'https://your-worker.example.workers.dev' });
  const lib = h('input', { type: 'url', value: st.library, placeholder: 'https://… (optional)' });
  const dry = h('input', { type: 'checkbox', checked: st.dryRun });
  let model = st.model;
  const out = h('p.result', { 'aria-live': 'polite' });
  const keyNote = h('p.hint');
  const sync = () => { keyNote.textContent = proxy.value.trim() ? 'A proxy is set, so the key is optional: leave it empty if your proxy adds its own.' : ''; };
  proxy.addEventListener('input', sync); sync();

  const apply = () => {
    Object.assign(S.settings, { apiKey: key.value.trim(), proxy: proxy.value.trim(), library: lib.value.trim(), model, dryRun: dry.checked });
    saveSettings(); onChange();
  };
  for (const el of [key, proxy, lib]) el.addEventListener('change', apply);
  dry.addEventListener('change', apply);

  const body = h('div.settings',
    h('div.note',
      h('p', h('b', 'Claude is optional. '), 'Every dropdown, preview and export works without it. To describe characters, panels and pages in words, add your own Anthropic API key.'),
      h('p', 'Your key stays in this browser (localStorage). It is sent only to the Anthropic API, or to your proxy if you set one, never to this site. Anyone who uses this browser profile could read it, so use a key with a spending limit and remove it when you are done.')),
    field('Anthropic API key', h('div.keyrow', key, h('label.chk', show, 'show')), { cls: 'full' }),
    keyNote,
    field('Proxy base URL (optional)', proxy, { cls: 'full' }),
    h('p.hint', 'For a server-side proxy (e.g. a Cloudflare Worker) that forwards to the Anthropic API. It is used as the SDK\'s base URL.'),
    field('Model', select(MODELS, model, v => { model = v; apply(); }, { label: 'Model' })),
    field('Shared library URL (optional)', lib, { cls: 'full' }),
    h('p.hint', 'If set, characters and stories get a "Save to shared library" button that POSTs them there as JSON.'),
    h('label.chk.fld', dry, 'Dry run: show the request instead of sending it'),
    h('div.row', btn('Test connection', async e => {
      apply();
      const b = e.currentTarget; b.disabled = true; out.className = 'result'; out.textContent = 'Testing…';
      try { out.textContent = await testConnection(); out.className = 'result ok'; } catch (err) { out.textContent = err.message; out.className = 'result err'; } finally { b.disabled = false; }
    }), btn('Forget key', () => { key.value = ''; apply(); out.textContent = 'Key removed from this browser.'; out.className = 'result ok'; }, { cls: 'danger' })),
    out);
  const { close } = modal('Settings', body, [btn('Done', () => { apply(); close(); }, { cls: 'primary' })]);
}
