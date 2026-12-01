// claude.js — the Studio's calls to Claude, from the browser, with the official SDK.
// The visitor's key lives in localStorage only and is sent only to the API (or their proxy).
import { catalogText, LAYOUTS } from '../catalog.js';
import { S } from './store.js';
import { characterSchema, panelSchema, pageSchema } from './validate.js';
import { h, btn, modal, esc } from './ui.js';

const SDK_URL = 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.8.0/+esm';
let sdk = null;
const loadSDK = () => (sdk ||= import(SDK_URL).then(m => m.default).catch(e => { sdk = null; throw new Error('Could not load the Anthropic SDK from jsDelivr. Check your connection. (' + e.message + ')'); }));

const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5']);

// ---- the system prompt: a stable block + the catalogue, cached ------------------------
const INSTRUCTIONS = `You are the art director of "Mundane Archetypes", a graphic novel of ordinary life in Brooklyn and New York City. Every panel is drawn by code from a small JSON record, so you answer with JSON only, matching the schema you are given.

What you make:
- CHARACTER: an invented New Yorker. name, age in years, pronouns, hood (neighbourhood), role (job or situation), bio (two or three plain sentences, specific and unglamorous), and look (every look field).
- PANEL: one comic panel. Either "location" (a location id) with "scene" and "kind" empty, or "scene" (a classic scene id) with an optional "kind" and "location" empty.
- PAGE: "layout" (a page layout id) and the list of panels, in reading order. The number of panels must equal the layout's panel count.

Rules:
- Use ids exactly as written in the catalogue below. Never invent an id. Use "" for an empty or unused string field and 0 for an unused integer.
- t is a 24-hour time "HH:MM". wx is a weather id. crowd is 0 (empty) to 3 (packed).
- cast[].who is one of the story character ids you are given, or an extra written "extra:" plus sex and age, e.g. "extra:f-elder", "extra:m-adult", "extra:child". Put the speaking characters first.
- cast[].slot is a slot name for the location (left, center, right, back-left, back-center, back-right, plus any extra slots listed for the location); use "" to let the stage choose. Seated poses use seat slots when the location has them.
- cast[].face: 1 faces right, -1 faces left, 0 toward the reader, 2 away. Two people talking usually face each other: the one on the left faces 1, the one on the right faces -1.
- cast[].arm is the near arm, arm2 the far arm; prop is held in the near hand ("" for none).
- camera.focus is a cast index. Close and extreme-close shots need a focus. Use over-shoulder only with two or more cast members.
- balloons[].who is a cast index. Types caption and sfx ignore who. Keep each balloon under about 14 words; people in this book talk like real New Yorkers, briefly. At most three balloons per panel.
- caption is the narrator's box (time, place, a dry observation) or "".
- Set dressing (set[]) is for props placed in the scene, not held.
- Keep it mundane, specific, warm and dry. Everyone is invented; never depict real, identifiable people.

The catalogue of every option follows.

`;

let SYSTEM = null;
const system = () => (SYSTEM ||= INSTRUCTIONS + catalogText());

// One request body; the SDK sends it as is (betas becomes the anthropic-beta header).
export function buildRequest(userText, schema, o = {}) {
  const model = S.settings.model || 'claude-opus-5-5';
  const body = {
    model,
    max_tokens: 16000,
    thinking: { type: 'adaptive' },
    output_config: { effort: o.effort || 'medium', format: { type: 'json_schema', schema } },
    system: [{ type: 'text', text: system(), cache_control: { type: 'ephemeral' } }],
    messages: [{ role: 'user', content: userText }],
  };
  if (FALLBACK_MODELS.has(model)) { body.betas = ['server-side-fallback-2026-07-01']; body.fallbacks = 'default'; }
  return body;
}

async function client() {
  const Anthropic = await loadSDK();
  const { apiKey, proxy } = S.settings;
  if (!apiKey && !proxy) throw new Error('Add your Anthropic API key (or a proxy URL) in Settings first. Dropdowns work without one.');
  const opts = { dangerouslyAllowBrowser: true, maxRetries: 1 };
  if (proxy) opts.baseURL = proxy.replace(/\/+$/, '');
  if (apiKey) opts.apiKey = apiKey;
  else { opts.apiKey = null; opts.defaultHeaders = { authorization: null, 'x-api-key': null }; } // the proxy adds the key
  return { Anthropic, c: new Anthropic(opts) };
}

function friendly(e, Anthropic) {
  console.warn('[studio] Claude call failed', e, e?.cause);
  if (!Anthropic || !(e instanceof Error)) return e instanceof Error ? e : new Error(String(e));
  if (e instanceof Anthropic.AuthenticationError) return new Error('Claude did not accept that API key. Check it in Settings.');
  if (e instanceof Anthropic.PermissionDeniedError) return new Error('This key is not allowed to use that model. Try another model in Settings.');
  if (e instanceof Anthropic.RateLimitError) return new Error('Claude is rate-limiting this key. Wait a minute and try again.');
  if (e instanceof Anthropic.NotFoundError) return new Error('Model or endpoint not found. Check the model and proxy URL in Settings.');
  if (e instanceof Anthropic.BadRequestError) return new Error('Claude rejected the request: ' + (e.error?.error?.message || e.message));
  if (e instanceof Anthropic.APIConnectionTimeoutError) return new Error('Claude took too long to answer. Try again, or pick a faster model.');
  if (e instanceof Anthropic.APIConnectionError) return new Error('Could not reach Claude' + (S.settings.proxy ? ' through your proxy' : '') + '. Check your connection' + (S.settings.proxy ? ' and the proxy URL.' : '.'));
  if (e instanceof Anthropic.InternalServerError) return new Error('Claude had a server problem (' + e.status + '). Try again in a moment.');
  if (e instanceof Anthropic.APIError) return new Error(`Claude returned an error (${e.status ?? '?'}): ${e.message}`);
  return e;
}

// Show what would be sent (Settings → dry run). The system text is shortened on screen only.
export function showDryRun(body, label) {
  const shown = { ...body, system: body.system.map(b => ({ ...b, text: b.text.slice(0, 1800) + `\n… [${b.text.length.toLocaleString()} characters in total: the instructions plus the catalogue]` })) };
  const full = JSON.stringify(body, null, 2);
  const pre = h('pre.json', JSON.stringify(shown, null, 2));
  const headers = h('p.hint', 'Headers: Authorization: Bearer <your key> (added by the SDK; left out when a proxy is set without a key), anthropic-version (set by the SDK), anthropic-dangerous-direct-browser-access: true' + (body.betas ? `, anthropic-beta: ${body.betas.join(',')}` : '') + `. Endpoint: ${esc((S.settings.proxy || 'https://api.anthropic.com').replace(/\/+$/, ''))}/v1/messages`);
  modal(`Dry run: ${label}`, h('div', h('p.hint', 'Nothing was sent. This is the request body the Studio would send to client.beta.messages.create(). Turn dry run off in Settings to call Claude.'), headers, pre),
    [btn('Copy full JSON', () => navigator.clipboard?.writeText(full).then(() => { }, () => { }))]);
}

export class DryRun extends Error { constructor() { super('Dry run: request shown, nothing sent.'); this.dry = true; } }

// Send, check stop_reason, parse the JSON text block.
export async function ask(userText, schema, label) {
  const body = buildRequest(userText, schema);
  if (S.settings.dryRun) { showDryRun(body, label); throw new DryRun(); }
  const { Anthropic, c } = await client().catch(e => { throw e; });
  let res;
  try { res = await c.beta.messages.create(body); } catch (e) { throw friendly(e, Anthropic); }
  if (res.stop_reason === 'refusal') throw new Error('Claude declined this one' + (res.stop_details?.explanation ? ': ' + res.stop_details.explanation : '.') + ' Try describing it differently.');
  if (res.stop_reason === 'max_tokens') throw new Error('Claude ran out of room before finishing (max_tokens). Try asking for less at once.');
  const text = res.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
  if (!text) throw new Error('Claude answered without any JSON. Try again.');
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Claude\'s answer was not valid JSON. Try again.'); }
  console.info('[studio] Claude', label, { model: res.model, usage: res.usage });
  return data;
}

// ---- the three tasks ------------------------------------------------------------
const lookLine = L => Object.entries(L || {}).filter(([k, v]) => typeof v === 'string' && !v.startsWith('#') && k !== 'g').map(([k, v]) => `${k} ${v}`).join(', ');
export const charLine = c => `${c.id}: ${c.name}${c.age !== '' && c.age != null ? `, ${c.age}` : ''}${c.role ? `, ${c.role}` : ''}${c.hood ? ` (${c.hood})` : ''}; look: ${lookLine(c.look)}`;

export function characterRequest(text, current) {
  return `TASK: CHARACTER\nDescription from the visitor:\n${text}\n\n${current ? `The character currently in the form (change what the description asks for; keep the rest when it fits):\n${JSON.stringify({ name: current.name, age: current.age, pronouns: current.pronouns, hood: current.hood, role: current.role, bio: current.bio, look: current.look })}` : ''}`;
}
export function panelRequest(text, chars, panel, slots) {
  return `TASK: PANEL\nDescription from the visitor:\n${text}\n\nStory characters (id: summary):\n${chars.map(charLine).join('\n') || '(none yet: use extras)'}\n\nThe panel as it is now (revise it to match the description):\n${JSON.stringify(panel)}\n\nSlots at the current location: ${slots.join(', ')}`;
}
export function pageRequest(text, chars, layoutHint) {
  return `TASK: PAGE\nDescription from the visitor:\n${text}\n\nStory characters (id: summary):\n${chars.map(charLine).join('\n') || '(none yet: use extras)'}\n\nPage layouts and their panel counts: ${LAYOUTS.map(l => `${l.id} (${l.n})`).join(', ')}.${layoutHint ? ` The visitor picked "${layoutHint}".` : ' Pick the layout that suits the beat count.'}`;
}

export const describeCharacter = (text, current) => ask(characterRequest(text, current), characterSchema(), 'character');
export const describePanel = (text, chars, panel, slots) => ask(panelRequest(text, chars, panel, slots), panelSchema(), 'panel');
export const describePage = (text, chars, layoutHint) => ask(pageRequest(text, chars, layoutHint), pageSchema(), 'page');

// Settings → Test connection: one tiny request, no schema.
export async function testConnection() {
  const model = S.settings.model || 'claude-opus-5-5';
  const body = { model, max_tokens: 1024, output_config: { effort: 'low' }, messages: [{ role: 'user', content: 'Reply with the single word OK.' }] };
  if (S.settings.dryRun) { showDryRun({ ...body, system: [] }, 'test connection'); return 'Dry run: request shown, nothing sent.'; }
  const { Anthropic, c } = await client();
  try {
    const res = await c.beta.messages.create(body);
    const t = res.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
    return `Connected: ${res.model} answered "${t.slice(0, 40) || res.stop_reason}".`;
  } catch (e) { throw friendly(e, Anthropic); }
}
