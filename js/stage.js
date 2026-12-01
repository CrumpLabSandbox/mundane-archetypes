// stage.js — composes a Studio story panel (dev/STUDIO.md §6):
// a set (or a book scene) + a cast + animals + set dressing + camera + balloons.
import { INK, P, PAPER, DEFS, rect, circle, ellipse, path, poly, line, text, g, hash, rng, scaled, mix } from './ink.js';
import * as F from './figure.js';
import { prop, PROPS } from './props.js';
import { makeContext, fallback, uid } from './panel.js';
import { SCENES } from './scenes/index.js';
import { BASES, LOCATION } from './sets/index.js';

const { person, makeLook, parseWho, animal, head } = F;
const RECORD = F.RECORD || { on: false, list: [] };
const SLOT_ORDER = ['center', 'left', 'right', 'back-center', 'back-left', 'back-right'];
const CROWD = [0, 2, 5, 9];

// Who is this cast member? A character id (looked up in ctx.characters), { look }, or 'extra:f-elder'.
function lookOf(who, ctx, r) {
  if (!who) return makeLook(r, {});
  if (typeof who === 'object') return { ...(who.look || who) };
  if (who.startsWith('extra:')) return makeLook(r, parseWho(who.slice(6)));
  const ch = ctx.characters?.[who];
  return ch ? { ...ch.look } : makeLook(rng(hash(who)), {});
}

// Map cast entries onto slots: explicit slots first, then the free standard ones.
function assign(cast, slots) {
  const used = new Set(), out = [];
  cast.forEach((m, i) => {
    let name = m.slot && slots[m.slot] ? m.slot : null;
    if (!name && m.pose === 'sit') name = Object.keys(slots).find(k => slots[k].seat && !used.has(k)) || null;
    if (name) used.add(name);
    out[i] = name;
  });
  cast.forEach((m, i) => {
    if (out[i]) return;
    const name = SLOT_ORDER.find(k => slots[k] && !used.has(k)) || Object.keys(slots).find(k => !used.has(k)) || 'center';
    used.add(name); out[i] = name;
  });
  return out;
}

// ---- camera ---------------------------------------------------------------
// The frame is a box in the 400 x 300 scene with the output's aspect ratio.
const SHOT = { wide: 1, medium: 0.58, close: 0.32, 'extreme-close': 0.19, 'over-shoulder': 0.6 };
function frame(camera = {}, heads, aspect, words = false) {
  const k = SHOT[camera.shot] || 1;
  let w = 400 * k, h = w / aspect;
  if (h > 300) { h = 300; w = h * aspect; }
  if (w > 400) { w = 400; h = w / aspect; }
  const f = heads[camera.focus ?? 0] || heads.find(Boolean);
  let cx = 200, cy = 150;
  if (f && camera.center) { cx = f.head[0]; cy = f.head[1]; }
  else if (f && k < 1) {
    cx = f.head[0];
    // close shots centre a little below the eyes; medium shots take in the torso
    cy = k < 0.4 ? f.head[1] + f.r * 0.6 : f.head[1] + f.h * 0.22;
  }
  // a wide frame that has to crop top and bottom keeps headroom above the faces for balloons
  if (f && words && k > 0.2) {
    const top = k === 1 ? Math.min(...heads.filter(Boolean).map(e => e.head[1] - e.r)) : f.head[1] - f.r;
    const want = top - h * 0.34 + h / 2;
    if (k < 1) cy = Math.min(cy, want); else if (h < 299) cy = want;
  }
  if (camera.angle === 'low') cy -= h * 0.12;
  if (camera.angle === 'high') cy += h * 0.12;
  const x = Math.max(0, Math.min(400 - w, cx - w / 2)), y = Math.max(0, Math.min(300 - h, cy - h / 2));
  return { x, y, w, h };
}

// ---- balloons -------------------------------------------------------------
const FONT = "'Patrick Hand','Comic Sans MS',sans-serif";
function wrap(s, max) {
  const words = String(s).split(/\s+/).filter(Boolean), lines = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}
const tspans = (lines, x, y0, lh) => lines.map((l, i) => `<tspan x="${x}" y="${(y0 + i * lh).toFixed(1)}">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</tspan>`).join('');

function burst(cx, cy, rx, ry, n = 18, r) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2, k = i % 2 ? 0.78 : 1.12 + (r ? r.range(-0.06, 0.08) : 0);
    pts.push([+(cx + Math.cos(a) * rx * k).toFixed(1), +(cy + Math.sin(a) * ry * k).toFixed(1)]);
  }
  return pts;
}

// Lay balloons out in the output space (W x H), top band first, avoiding each other.
function balloons(list, heads, map, W, H, r) {
  let out = '';
  const placed = [], fs = Math.max(11, Math.min(15, W / 30)), lh = fs * 1.08, cw = fs * 0.46;
  const hit = (a) => placed.some(b => a.x < b.x + b.w + 4 && a.x + a.w + 4 > b.x && a.y < b.y + b.h + 4 && a.y + a.h + 4 > b.y);
  for (const b of list) {
    if (!b || !b.text && b.type !== 'sfx') continue;
    const type = b.type || 'speech';
    if (type === 'caption') {
      const lines = wrap(b.text, Math.floor((W * 0.42) / cw)), w = Math.max(...lines.map(l => l.length)) * cw + 14, h = lines.length * lh + 9;
      let box = { x: 6, y: 6, w, h };
      while (hit(box) && box.y < H - h) box.y += 6;
      placed.push(box);
      out += rect(box.x, box.y, w, h, '#fbf3c9', { sw: 1.4 }) + `<text font-family="${FONT}" font-size="${fs}" fill="${INK}">${tspans(lines, box.x + 7, box.y + lh - 1, lh)}</text>`;
      continue;
    }
    if (type === 'sfx') {
      const x = b.x ?? r.range(W * 0.25, W * 0.75), y = b.y ?? r.range(H * 0.3, H * 0.6), size = fs * 2.4;
      out += `<text x="${x}" y="${y}" text-anchor="middle" font-family="'Abril Fatface',Georgia,serif" font-size="${size}" fill="${P.yellow}" stroke="${INK}" stroke-width="2.2" paint-order="stroke" transform="rotate(${r.range(-12, 8).toFixed(1)} ${x} ${y})">${String(b.text || 'BAM').replace(/</g, '&lt;')}</text>`;
      continue;
    }
    const sp = heads[b.who ?? 0];
    const mouth = sp ? map(sp.head[0] + sp.face * sp.r * 0.5, sp.head[1] + sp.r * 0.35) : [W / 2, H * 0.75];
    const headTop = sp ? map(sp.head[0], sp.head[1] - sp.r)[1] : H * 0.6;
    const lines = wrap(b.text, type === 'shout' ? 14 : 18);
    const tw = Math.max(...lines.map(l => l.length)) * cw, th = lines.length * lh;
    const pad = type === 'thought' ? 14 : type === 'shout' ? 16 : 10;
    const w = tw + pad * 2, h = th + pad * 1.5;
    // clouds and bursts draw outside the text box: collide on what is actually drawn
    const mx = type === 'thought' ? w * 0.1 : type === 'shout' ? w * 0.14 : 0, my = type === 'thought' ? h * 0.14 : type === 'shout' ? h * 0.24 : 0;
    const vis = b => ({ x: b.x - mx, y: b.y - my, w: w + 2 * mx, h: h + 2 * my });
    let box = { x: Math.max(4 + mx, Math.min(W - w - 4 - mx, mouth[0] - w / 2)), y: 6 + my, w, h };
    // slide right, then down, until clear of earlier balloons
    for (let tries = 0; hit(vis(box)) && tries < 400; tries++) {
      if (box.x + w + mx + 12 < W) { box.x += 12; continue; }
      // end of the row: drop to just below the highest balloon that was in the way
      const v = vis({ ...box, x: 4 + mx }), below = placed.filter(b => b.y + b.h + 4 > v.y && b.y < v.y + v.h + 4).map(b => b.y + b.h + 6 + my);
      box.x = 4 + mx; box.y = below.length ? Math.max(box.y + 4, Math.min(...below)) : box.y + 8;
    }
    const lower = headTop - h - my - 10;
    if (box.y + h + my > headTop - 6 && lower - my > 4 && !hit(vis({ ...box, y: lower }))) box.y = lower;
    placed.push(vis(box));
    const cx = box.x + w / 2, cy = box.y + h / 2;
    // the tail aims at the mouth and stops short of it
    const dx = mouth[0] - cx, dy = mouth[1] - cy, d = Math.hypot(dx, dy) || 1;
    const stop = Math.max(0, d - (sp ? sp.r * (W / 400) * 2.2 + 6 : 10));
    const tip = [cx + dx / d * stop, cy + dy / d * stop];
    const base = [cx + dx / d * h * 0.38, cy + dy / d * h * 0.38], nx = -dy / d * 6, ny = dx / d * 6;
    const fill = '#fffdf6', st = { sw: 1.5 };
    if (type === 'thought') {
      const rr = (dx2, dy2) => ellipse(cx + dx2, cy + dy2, w * 0.26, h * 0.36, fill, st);
      let cloud = '';
      for (const [a, bb] of [[-0.28, -0.12], [0, -0.22], [0.28, -0.12], [0.3, 0.16], [0, 0.24], [-0.3, 0.16]]) cloud += rr(a * w, bb * h);
      out += cloud + ellipse(cx, cy, w * 0.44, h * 0.38, fill, { sw: 0 });
      // the trail of dots starts outside the cloud and walks toward the thinker
      const ux = dx / d, uy = dy / d, edge = 1 / Math.hypot(ux / (w * 0.56), uy / (h * 0.62));
      for (let i = 0; i < 3; i++) { const at = Math.min(edge + 6 + i * 10, Math.max(edge + 4, stop)); out += circle(cx + ux * at, cy + uy * at, 3.6 - i, fill, { sw: 1.2 }); }
    } else if (type === 'shout') {
      out += poly(burst(cx, cy, w * 0.56, h * 0.62, 16, r), fill, { sw: 1.6 }) + poly([[base[0] + nx, base[1] + ny], tip, [base[0] - nx, base[1] - ny]], fill, { sw: 1.6 }) + poly(burst(cx, cy, w * 0.5, h * 0.54, 16), fill, { sw: 0 });
    } else {
      const dash = type === 'whisper' ? '4 3' : null;
      out += poly([[base[0] + nx, base[1] + ny], tip, [base[0] - nx, base[1] - ny]], fill, { sw: 1.5, dash })
        + rect(box.x, box.y, w, h, fill, { sw: 1.5, rx: Math.min(h / 2, 22), dash })
        + poly([[base[0] + nx * 0.8, base[1] + ny * 0.8], [cx + dx / d * h * 0.56, cy + dy / d * h * 0.56], [base[0] - nx * 0.8, base[1] - ny * 0.8]], fill, { sw: 0 });
    }
    out += `<text text-anchor="middle" font-family="${FONT}" font-size="${type === 'whisper' ? fs * 0.9 : fs}" font-weight="${type === 'shout' ? 700 : 400}" fill="${INK}">${tspans(lines, cx.toFixed(1), cy - th / 2 + lh * 0.8, lh)}</text>`;
  }
  return out;
}

// ---- flood water: { y } is the waterline in scene units (300 is the bottom edge) ----
function flood(w, c) {
  if (!w) return '';
  const y = Math.max(120, Math.min(295, w.y ?? 250)), r = rng(c.r.int(1, 1e9));
  let s = rect(0, y, 400, 300 - y, '#3b525c', { sw: 0, op: 0.72 }) + line(0, y, 400, y, { stroke: '#e8eef0', sw: 1.8, op: 0.9 });
  for (let i = 0; i < 26; i++) {
    const yy = y + 4 + r() * (300 - y - 4), xx = r() * 400, l = 8 + r() * 26;
    s += line(xx, yy, xx + l, yy, { stroke: '#dfe9ec', sw: 1.2, op: 0.7 });
  }
  return s;
}

// ---- compose ----------------------------------------------------------------
// panel: STUDIO.md §6. ctx: { characters: { id: character } }. aspect: width / height of the cell.
// Returns { svg, heads } where svg is a complete <svg> element.
export function renderStory(panel = {}, ctx = {}, aspect = 4 / 3) {
  const seed = panel.seed ?? hash(panel.id || 'panel');
  const r = rng(seed);
  const cast = (panel.cast || []).filter(Boolean);
  const looks = cast.map((m, i) => lookOf(m.who, ctx, rng(seed + 101 * (i + 1))));
  const loc = panel.location && LOCATION[panel.location];
  const base = loc ? BASES[loc.base] : panel.base && BASES[panel.base];
  const o = { ...(loc?.opts || {}), ...(panel.opts || {}), wx: panel.wx, crowd: panel.crowd ?? 0 };
  let body = '', heads = [], animalAt = [];
  RECORD.list = [];

  if (base) {
    const c = makeContext({ seed, t: panel.t, o, hero: looks[0], comp: [] });
    c.base = loc?.base || panel.base;
    let set;
    try { set = base.draw(c); } catch (e) { console.error('set', c.base, e); set = { back: fallback(c), slots: {} }; }
    const slots = { center: { x: 200, y: 270, s: 1.9 }, ...(set.slots || {}) };
    const where = assign(cast, slots);
    // background extras first, far to near
    // extras never take a spot within reach of where a cast member stands or sits
    const taken = where.map(k => slots[k]);
    const spots = (set.crowd || []).filter(sp => !taken.some(t => Math.abs(t.x - sp.x) < 26 * t.s && Math.abs(t.y - sp.y) < 18))
      .slice(0, CROWD[Math.max(0, Math.min(3, panel.crowd || 0))]);
    let crowd = '';
    // a crowd spot may give its own facing and pose, and a cut line (people behind a counter)
    for (const sp of spots) {
      let fig = person(c.extra(), { x: sp.x, y: sp.y, s: sp.s, face: sp.face ?? r.pick([1, -1, 0, 2]), pose: sp.pose || (sp.seat ? 'sit' : r.pick(['stand', 'stand', 'walk'])) });
      if (sp.cut != null) fig = c.clip(rect(0, 0, 400, sp.cut, '#fff', { sw: 0 }), fig);
      crowd += fig;
    }
    RECORD.list = [];
    RECORD.on = true;
    // set dressing and animals stand by their slot
    let dress = '';
    for (const d of panel.set || []) {
      const sl = slots[d.slot] || slots.center, def = PROPS[d.prop];
      if (def) dress += prop(d.prop, sl.x + (d.dx ?? 30), sl.y + (d.dy || 0), sl.s * (d.scale || 1), { flip: !!d.flip });
    }
    for (const a of panel.animals || []) {
      const sl = slots[a.slot] || slots.right || slots.center;
      const ax = sl.x + (a.dx ?? -26), ay = sl.y + (a.dy || 0), as = sl.s * (a.scale || 1);
      try { dress += animal(a.kind, ax, ay, as, a.color, a.face === -1); } catch (e) { console.warn('animal', a.kind, e); }
      animalAt.push([ax, ay - 12 * as]);
    }
    // the cast, painted far to near
    const order = cast.map((m, i) => i).sort((a, b) => slots[where[a]].y - slots[where[b]].y);
    let people = '';
    for (const i of order) {
      const m = cast[i], sl = slots[where[i]];
      const pose = m.pose || (sl.seat ? 'sit' : 'stand');
      const face = m.face ?? (sl.face ?? (sl.x < 200 ? 1 : -1));
      const n = RECORD.list.length;
      const at = { x: sl.x + (m.dx || 0), y: sl.y, s: sl.s * (m.scale || 1) };
      let fig;
      // a pose/arm/prop the figure library doesn't know yet falls back to a plain figure, not a blank panel
      try { fig = person(looks[i], { ...at, pose: pose === 'sit' && !sl.seat ? 'sitfloor' : pose, arm: m.arm, arm2: m.arm2, face, carry: m.prop, expression: m.expression }); }
      catch (e) { console.warn('cast', i, e); RECORD.list.length = n; try { fig = person(looks[i], { ...at, face }); } catch { fig = ''; } }
      if (sl.cut != null) fig = c.clip(rect(0, 0, 400, sl.cut, '#fff', { sw: 0 }), fig);
      people += fig;
      heads[i] = RECORD.list[n] || { head: [sl.x, sl.y - 95 * sl.s], r: 9 * sl.s, h: 100 * sl.s, face, feet: [sl.x, sl.y] };
    }
    RECORD.on = false;
    body = c.finish((set.back || '') + crowd + dress + people + flood(panel.water, c) + (set.front || ''));
  } else {
    // A book scene: the first cast member is the scene's hero, the rest its companions.
    const scene = panel.scene || 'street';
    const comp = looks.slice(1).map((L, i) => ({ kind: { baby: 'baby', toddler: 'child', child: 'child', preteen: 'child', teen: 'teen', elder: 'elder', old: 'elder' }[L.age] || 'adult', look: L }));
    for (const a of panel.animals || []) if (a.kind === 'dog' || a.kind === 'cat') comp.push({ kind: a.kind, color: a.color || P.wood });
    const m0 = cast[0] || {};
    const v = { ...o, scene, kind: panel.kind, pose: m0.pose, prop: m0.prop, sign: panel.sign, screen: panel.screen, staff: panel.staff };
    const c = makeContext({ seed, t: panel.t, o: v, hero: looks[0] || makeLook(r, {}), comp });
    RECORD.on = true;
    let inner;
    try { inner = (SCENES[scene] || fallback)(c); } catch (e) { console.error('scene', scene, e); inner = fallback(c); }
    RECORD.on = false;
    // find each cast member's figure by its look object
    const all = [c.hero, ...comp.map(k => k.look)];
    heads = all.map(L => RECORD.list.find(e => e.look === L)).slice(0, cast.length || 1);
    body = c.finish(inner + flood(panel.water, c));
  }

  // camera, then the over-the-shoulder silhouette and balloons in output space
  const W = 400, H = +(400 / aspect).toFixed(2);
  // the camera can also aim at a point ({ at: [x, y] }) or an animal ({ animal: i })
  const camAt = panel.camera?.at || (panel.camera?.animal != null ? animalAt[panel.camera.animal] : null);
  if (camAt) heads = [{ head: camAt, r: 10, h: 40, face: 1 }, ...heads.slice(1)];
  const fr = frame(camAt ? { ...panel.camera, focus: 0, center: true } : panel.camera, heads, aspect, !!(panel.caption || (panel.balloons || []).some(b => b && b.type !== 'sfx')));
  const k = W / fr.w, map = (x, y) => [(x - fr.x) * k, (y - fr.y) * k];
  let over = '';
  const cam = panel.camera || {};
  if (cam.shot === 'over-shoulder' && cast.length > 1) {
    const fi = cam.focus ?? 0, oi = cast.findIndex((_, i) => i !== fi), f = heads[fi];
    const left = f ? map(f.head[0], 0)[0] > W / 2 : true, L = looks[oi];
    const sx = left ? W * 0.12 : W * 0.88, sy = H * 0.98;
    over = path(`M${sx - 95} ${H + 2}Q${sx - 80} ${sy - 70} ${sx} ${sy - 78}Q${sx + 80} ${sy - 70} ${sx + 95} ${H + 2}Z`, mix(L.top || P.slate, INK, 0.35), { sw: 2 })
      + scaled(sx, sy - 120, 5.2, () => head(F.normalize ? F.normalize(L) : L, 0, 0, 'back'));
  }
  const words = balloons([...(panel.caption ? [{ type: 'caption', text: panel.caption }] : []), ...(panel.balloons || [])], heads, map, W, H, rng(seed ^ 0x5bd1e995));
  let scene = `<svg x="0" y="0" width="${W}" height="${H}" viewBox="${fr.x.toFixed(2)} ${fr.y.toFixed(2)} ${fr.w.toFixed(2)} ${fr.h.toFixed(2)}" preserveAspectRatio="xMidYMid slice">${body}</svg>` + over;
  // glare: { x, y } in scene units: a low sun straight ahead, washing out the frame around it
  if (panel.glare) {
    const gid = uid('glare'), [gx, gy] = map(panel.glare.x ?? 200, panel.glare.y ?? 120);
    scene += `<radialGradient id="${gid}" gradientUnits="userSpaceOnUse" cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${(W * 0.75).toFixed(1)}">`
      + `<stop offset="0" stop-color="#fffbe8" stop-opacity="1"/><stop offset="0.08" stop-color="#fff6d2" stop-opacity="0.95"/>`
      + `<stop offset="0.3" stop-color="#ffe9b0" stop-opacity="0.45"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient>`
      + `<rect width="${W}" height="${H}" fill="url(#${gid})" style="mix-blend-mode:screen"/>`
      + Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + 0.2, l = W * (i % 2 ? 0.22 : 0.34); return line(gx, gy, gx + Math.cos(a) * l, gy + Math.sin(a) * l, { stroke: '#fff8dc', sw: i % 2 ? 2 : 3.4, op: 0.5 }); }).join('')
      + circle(gx, gy, W * 0.035, '#fffdf2', { sw: 0 });
  }
  // rays: sunlight slanting down through trees (a few soft diagonal beams over the scene)
  if (panel.rays) {
    const r2 = rng(seed ^ 0x2545f491), ang = (panel.rays.angle ?? 24) * Math.PI / 180;
    for (let i = 0; i < 6; i++) {
      const x = W * (0.08 + i * 0.17 + r2.range(-0.04, 0.04)), w0 = W * r2.range(0.03, 0.07), dx = Math.tan(ang) * H;
      scene += poly([[x, 0], [x + w0, 0], [x + w0 + dx, H], [x + dx - w0 * 0.4, H]], '#fff3c4', { sw: 0, op: 0.2 });
    }
  }
  // mood 'imagined': what might happen, drawn cool and pale
  if (panel.mood === 'imagined') {
    const f = uid('imag');
    scene = `<filter id="${f}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.45 0.35 0.12 0 0.06  0.32 0.5 0.14 0 0.08  0.3 0.4 0.34 0 0.14  0 0 0 1 0"/></filter>`
      + `<g filter="url(#${f})">${scene}</g>` + `<rect width="${W}" height="${H}" fill="#dfe9f2" opacity="0.2"/>`;
  }
  // mood 'memory': the past, drawn faded and warm, with a soft paper vignette
  if (panel.mood === 'memory') {
    const f = uid('mem');
    scene = `<filter id="${f}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.52 0.52 0.13 0 0.05  0.43 0.55 0.12 0 0.04  0.33 0.43 0.14 0 0.03  0 0 0 1 0"/></filter>`
      + `<g filter="url(#${f})">${scene}</g>`
      + `<rect width="${W}" height="${H}" fill="#f4e6c6" opacity="0.22"/>`
      + `<rect x="-6" y="-6" width="${W + 12}" height="${H + 12}" rx="34" fill="none" stroke="#f6ecd4" stroke-width="30" opacity="0.75"/>`
      + `<rect x="9" y="9" width="${W - 18}" height="${H - 18}" rx="22" fill="none" stroke="#f6ecd4" stroke-width="6" opacity="0.6"/>`;
  }
  const svg = `<svg class="pv story" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img">`
    + `<rect width="${W}" height="${H}" fill="${PAPER}"/>` + scene + words + `</svg>`;
  return { svg, heads: heads.map(h => h && { ...h, look: undefined }) };
}

// Every slot a location offers (for the Studio's dropdowns).
export function slotsOf(locationId, seed = 1) {
  const loc = LOCATION[locationId], base = loc && BASES[loc.base];
  if (!base) return SLOT_ORDER;
  try {
    const c = makeContext({ seed, t: '12:00', o: { ...loc.opts } });
    return Object.keys(base.draw(c).slots || {});
  } catch { return SLOT_ORDER; }
}

export { DEFS };
