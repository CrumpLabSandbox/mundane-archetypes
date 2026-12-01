// node dev/validate.mjs [data/exp-A.js ...] — checks experience files against the vocabulary.
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
const root = path.dirname(path.dirname(url.fileURLToPath(import.meta.url)));
const V = JSON.parse(fs.readFileSync(path.join(root, 'dev/vocab.json')));
const { ARCHETYPES } = await import(path.join(root, 'data/taxonomy.js'));
const people = ['marisol', 'mateo', 'desmond', 'weiling', 'yusuf', 'rachel', 'mendel', 'andre', 'oksana', 'lucho', 'priya', 'dolores', 'tyrell', 'fatima', 'joe', 'minji', 'abdul', 'nadia', 'sam', 'rosa', 'imran', 'malik', 'jade', 'tenzin'];
const files = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(root, 'data')).filter(f => /^exp-.*\.js$/.test(f)).map(f => 'data/' + f);
let errs = 0;
const err = m => { errs++; if (errs < 60) console.log('  ✗ ' + m); };
const ids = new Set(ARCHETYPES.map(a => a.id));
for (const f of files) {
  const list = (await import(path.resolve(root, f) + '?' + Date.now())).default;
  const perA = {}, perW = {}, seen = new Set();
  list.forEach((e, i) => {
    const at = `${f}#${i} (${e.a})`;
    if (!ids.has(e.a)) err(`${at}: unknown archetype`);
    perA[e.a] = (perA[e.a] || 0) + 1;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.t || '')) err(`${at}: bad time ${e.t}`);
    if (!e.h) err(`${at}: no neighbourhood`);
    if (e.w) { if (!people.includes(e.w)) err(`${at}: unknown person ${e.w}`); perW[e.w] = (perW[e.w] || 0) + 1; }
    const words = (e.x || '').trim().split(/\s+/).length;
    if (words < 9 || words > 34) err(`${at}: caption is ${words} words`);
    if (seen.has(e.x)) err(`${at}: duplicate caption`); seen.add(e.x);
    const v = e.v || {};
    if (!V.scenes[v.scene]) err(`${at}: unknown scene ${v.scene}`);
    else if (v.kind && !V.scenes[v.scene].includes(v.kind)) err(`${at}: ${v.scene} has no kind ${v.kind}`);
    if (v.scene === 'phone' && !V.screens.includes(v.screen)) err(`${at}: phone needs a screen`);
    if (v.scene === 'still' && !v.prop) err(`${at}: still needs a prop`);
    if (v.prop && !V.props.includes(v.prop)) err(`${at}: unknown prop ${v.prop}`);
    if (v.pose && !V.poses.includes(v.pose)) err(`${at}: unknown pose ${v.pose}`);
    if (v.wx && !V.wx.includes(v.wx)) err(`${at}: unknown wx ${v.wx}`);
    for (const w of String(v.wear || '').split('+').filter(Boolean)) if (!V.wear.includes(w)) err(`${at}: unknown wear ${w}`);
    for (const w of v.with || []) if (!V.with.includes(w) && !people.includes(w)) err(`${at}: unknown companion ${w}`);
    if (!e.w && !/^[fmx](-(child|teen|adult|elder))?$/.test(v.who || '')) err(`${at}: anonymous entries need v.who like "f-elder"`);
    for (const k of Object.keys(v)) if (!['scene', 'kind', 'who', 'wear', 'wx', 'pose', 'prop', 'crowd', 'with', 'sign', 'screen', 'staff'].includes(k)) err(`${at}: unknown option ${k}`);
  });
  const bad = Object.entries(perA).filter(([, n]) => n !== 14);
  if (bad.length) err(`${f}: archetypes without exactly 14 entries: ${bad.map(b => b.join('=')).join(', ')}`);
  const wbad = people.filter(p => (perW[p] || 0) !== 3);
  if (wbad.length) err(`${f}: people without exactly 3 entries: ${wbad.map(p => `${p}=${perW[p] || 0}`).join(', ')}`);
  console.log(`${f}: ${list.length} entries, ${Object.keys(perA).length} archetypes`);
}
console.log(errs ? `${errs} problems` : 'ok');
process.exit(errs ? 1 : 0);
