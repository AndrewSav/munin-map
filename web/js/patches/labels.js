// patches: TASK-44. Marker labels on the WebGL map: fewer of them hidden near other markers (fork
// only, see PATCHES.md).
//
// Upstream places each label in one spot, centred under its icon, and drops it when it would overlap
// a label already placed. Here:
//  - every label keeps clear of other labels; it covers icons only when no spot avoids them (a label
//    right under its own icon may cover icons, as upstream's does);
//  - a label that doesn't fit under its icon tries under it slid along, then right, left, above, then
//    the corners (SPOTS), before it is dropped;
//  - icons on top of each other (within half an icon), and icons with the same name within one and
//    a half icons ("Lox ×3"), share one stack from the start, and bigger stacks claim their spot
//    before single labels;
//  - labels with no room anywhere that stand close together share a stack of their own, beside
//    their icons; one still with no room joins the nearest label (within 3 icon sizes) that can grow
//    into a stack holding it, a stack's icons always within 4 icon sizes of each other. A stack: two
//    lines at most with the tooltip mode on, four with it off, the last "+N" when there are more
//    (N counts markers; "Name ×2" for the same name twice), the first line the icon nearest the
//    label; with no room for that, shorter, down to "Name +N";
//  - with the tooltip mode on (patches/tooltip-mode.js), hovering a label lists everything it stands
//    for, a stack's every name included: each label showing is handed over with its markers through
//    tips.labelAreas, and a click or a tap on a label does what one on its icon would.
// The always-labelled kinds (spawn, bosses, traders, mini-boss lairs) keep upstream's rule; pins and
// creatures (patches/creatures.js, moves) share a stack only with their kind ("Lox ×3"); a label holding a player base is placed
// before all others, so the labels near it give way, and the base is its first line.
// Which labels show, and where, is decided once the map comes to rest and kept until what is on screen
// changes (each marker's label and spot to the pixel), and through a glide or a zoom labels may drop
// out, never come in or move, as upstream does.
//
// layers/markercanvas.js (MarkerGL.draw) calls forkLabels from one marked line, in place of its own
// label pass. The plain 2D canvas (no WebGL) keeps upstream's labels.

import { tips } from './tooltips.js';

// ?labels=upstream in the page's address shows upstream's labels, to compare
const UPSTREAM = (() => { try { return new URLSearchParams(location.search).get('labels') === 'upstream'; } catch { return false; } })();
const NOCACHE = (() => { try { return new URLSearchParams(location.search).get('labels') === 'nocache'; } catch { return false; } })();   // testing: decide every frame

// Where a label may go around its icons, in order: [side x, side y, slide]. Under (upstream's one
// spot), then under slid a quarter and a half of the label either way, so a label stays under its
// icon where it can; then right, left, above (slid the same), then the corners. A label in any spot
// but the first keeps clear of other icons too.
const SPOTS = [[0, 1], [0, 1, 0.25], [0, 1, -0.25], [0, 1, 0.5], [0, 1, -0.5],
  [1, 0], [-1, 0], [0, -1], [0, -1, 0.25], [0, -1, -0.25], [0, -1, 0.5], [0, -1, -0.5],
  [1, 0, 0.5], [1, 0, -0.5], [-1, 0, 0.5], [-1, 0, -0.5], [1, 1], [-1, 1], [1, -1], [-1, -1],
  [0, 0], [0, 0, -0.5], [0, 0, 0.5], [0, 0, -0.75], [0, 0, 0.75]];   // the last five: a stack's one-line label
// right over its own icons, then nudged up or down a half and three quarters of a line (place):
// centred, it missed a trader's label under it by a few pixels and went beside the icons (user, 2026-12-11)
const OVER = SPOTS.length - 5, isOver = (s) => s >= OVER;
// a player base (upstream's auto-detected bases): its label is placed first and leads its stack
const baseItem = (it) => !!(it.src && it.src.m && it.src.m.cat === 'base');
// Icons this close (in icon sizes) share one stack from the start, placed before the single labels:
// on top of each other, one label can't be told from the next (two beds side by side, apart on
// screen when zoomed in, keep their own labels). Icons with the same name share one ("Lox ×3") from
// SAME apart: three labels saying the same thing, scattered round three icons, read as noise.
const KNOT = 0.5, SAME = 1.5;
const LABEL_ZOOM = 5, LABEL_FADE_MS = 180, SETTLE_MS = 250;
const KEEP = -2, ENTER = 6;            // as upstream: a shown label stays until it really overlaps; a new one needs clear space
// a stack's lines: two with the tooltip mode on, where hovering the label lists the rest (TASK-44,
// 2026-12-10); four with it off, where nothing lists them
const LINE = 14, MAX_LINES = tips.on ? 2 : 4;
const FONT = '600 11px';

// a stacked label's picture: lines centred, white with a dark edge like upstream's labels
const stackCache = new Map();
function stackImage(lines, font, width) {
  const ck = lines.join('\n');
  let c = stackCache.get(ck);
  if (c) return c;
  const k = 3, w = width, h = lines.length * LINE + 2;
  c = document.createElement('canvas');
  c.width = w * k; c.height = h * k;
  const g = c.getContext('2d');
  g.scale(k, k);
  g.font = `${FONT} ${font}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round';
  lines.forEach((t, i) => {
    g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(t, w / 2, 1 + i * LINE);
    g.fillStyle = /^\+\d+$/.test(t) ? '#c8ced6' : '#fff'; g.fillText(t, w / 2, 1 + i * LINE);
  });
  c.w = w; c.h = h;
  if (stackCache.size > 500) stackCache.clear();
  stackCache.set(ck, c);
  return c;
}

// the lines of a stacked label, in the members' order (nearest the label first), the same name
// counted once, where it first comes. "+N" counts markers, as the tooltip's "+N more" does: the
// names shown and N add up to the markers the label stands for
function stackLines(members, max = MAX_LINES) {
  const counts = new Map();
  for (const q of members) { const t = String(q.it.label); counts.set(t, (counts.get(t) || 0) + 1); }   // (a label picture of its own as its text: patches/extra-markers.js)
  const all = [...counts].map(([t, n]) => ({ line: n > 1 ? `${t} ×${n}` : t, n }));
  if (all.length <= max) return all.map((a) => a.line);
  const shown = all.slice(0, max === 1 ? 1 : max - 1), rest = members.length - shown.reduce((s, a) => s + a.n, 0);
  if (max === 1) return [`${shown[0].line} +${rest}`];
  return shown.map((a) => a.line).concat(`+${rest}`);
}

// ctx: {layer, gl, p, v, sc, placed, grow, src, font, key, labelWidth, labelImage, budget}. Draws the
// labels (budget(n): how many new label pictures this frame may make, as upstream's pass sets it);
// true when it did (upstream's own label pass is then skipped).
export function forkLabels(ctx) {
  if (UPSTREAM) return false;
  const { layer, gl, p, v, sc, placed, grow, src, font, key, labelWidth, labelImage, budget } = ctx;
  const o = layer.owner, map = o._map;
  const st = layer._forkLabels || (layer._forkLabels = { alpha: new Map(), units: new Map(), spot: new Map() });
  const now = performance.now(), dt = st.last ? Math.min(100, now - st.last) : 1000;
  st.last = now;
  const settled = !(map._gliding || layer.zooming) && now - (layer.zoomEndAt || 0) > SETTLE_MS;
  const byKey = new Map();
  for (const q of placed) byKey.set(key(q.it), q);

  // obstacles: labels placed this frame, and icons (for the spots beside and above an icon)
  const CELL = 64, icons = new Map();
  let labels = new Map();
  const cells = (r, f) => {
    for (let gx = Math.floor(r.x0 / CELL); gx <= Math.floor(r.x1 / CELL); gx++)
      for (let gy = Math.floor(r.y0 / CELL); gy <= Math.floor(r.y1 / CELL); gy++) if (f(gx * 4096 + gy) === false) return false;
    return true;
  };
  const add = (grid, r) => cells(r, (k) => { let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(r); });
  const hits = (grid, r, pad, skip) => !cells({ x0: r.x0 - pad - 8, x1: r.x1 + pad + 8, y0: r.y0 - pad - 8, y1: r.y1 + pad + 8 },
    (k) => { const l = grid.get(k); return !l || !l.some((t) => !(skip && skip.has(t.q)) && r.x0 - pad < t.x1 && r.x1 + pad > t.x0 && r.y0 - pad < t.y1 && r.y1 + pad > t.y0); });
  const half = grow / 2;
  for (const q of placed) add(icons, { x0: q.x - half, x1: q.x + half, y0: q.y - half, y1: q.y + half, q });

  // a unit's label rectangle at spot s (0 under, 1 right, 2 left, 3 above), from its members' icons now
  const boxOf = (u) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, n = 0;
    for (const k of u.keys) {
      const q = byKey.get(k);
      if (!q) continue;
      n++;
      const top = q.it.pin ? q.y - 18 : q.y - half, bottom = q.it.pin ? q.y + 1 : q.y + half;
      x0 = Math.min(x0, q.x - half); x1 = Math.max(x1, q.x + half); y0 = Math.min(y0, top); y1 = Math.max(y1, bottom);
    }
    return n ? { x0, x1, y0, y1 } : null;
  };
  // where a label at spot s touches the box: its names are listed nearest this point first
  const anchorOf = (b, s) => {
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, [ox, oy] = SPOTS[s];
    return [ox > 0 ? b.x1 : ox < 0 ? b.x0 : cx, oy > 0 ? b.y1 : oy < 0 ? b.y0 : cy];
  };
  // A stack's lines for spot s, version vi (4, 2 or 1 lines): a player base first, then the member
  // whose icon is nearest the label, so the name read first is the icon beside it, then outwards (they were in the
  // marker list's order, and a stack's first name could belong to an icon on its far side)
  const variantAt = (u, s, vi) => {
    const b = boxOf(u), max = u.variants[vi];
    const ck = `${s}|${max}`;
    if (u.cache && u.cache.has(ck)) return u.cache.get(ck);
    const [ax, ay] = b ? anchorOf(b, s) : [0, 0];
    // a player base's name first when the stack has one (user, 2026-12-11; it replaces the earlier
    // "nearest icon first, whatever its kind"): a base's stack reads as the base, not as a map pin in it
    const isBase = (q) => (baseItem(q.it) ? 0 : 1);
    // (distances within a pixel count as equal, then by key: a tie decided by a fraction of a pixel
    // swapped a stack's first line after a drag, and the label, centred, shifted with its width;
    // user, 2026-12-11: labels reshuffled on every drag)
    const dist = (q) => Math.hypot(q.x - ax, q.y - ay);
    const ms = [...u.members].sort((a, c) => isBase(a) - isBase(c) || (Math.abs(dist(a) - dist(c)) >= 1 ? dist(a) - dist(c) : (key(a.it) < key(c.it) ? -1 : key(a.it) > key(c.it) ? 1 : 0)));
    const lines = stackLines(ms, max), out = { lines, w: Math.max(...lines.map((t) => labelWidth(t, font))), h: lines.length * LINE + 2 };
    (u.cache || (u.cache = new Map())).set(ck, out);
    return out;
  };
  // the label's rectangle at spot s (SPOTS): beside the box of its icons on that side, centred on it
  // where the side is 0, slid along it by the step (in parts of the label's own size)
  const rectOf = (u, s) => {
    const b = boxOf(u);
    if (!b) return null;
    const { x0, x1, y0, y1 } = b, [ox, oy, slide = 0] = SPOTS[s];
    const lx = ox > 0 ? x1 + 2 : ox < 0 ? x0 - 2 - u.w : (x0 + x1) / 2 - u.w / 2 + (oy ? slide * u.w : 0);
    const ly = oy > 0 ? y1 : oy < 0 ? y0 - u.h : (y0 + y1) / 2 - u.h / 2 + slide * u.h;   // (beside or over the icons: slid up or down)
    return { x0: lx, x1: lx + u.w, y0: ly, y1: ly + u.h };
  };
  // One rule for every label: never over another label; over icons only when no spot avoids them
  // (overIcons: the second pass). A label right under its own icon may cover icons in either pass,
  // as upstream's does, and so may a stack's one line right over its own icons (OVER). (Moved labels and stacks had to avoid icons always, a stricter rule than the
  // labels round them, and a base's stack found no spot and went far away; user, 2026-12-11.)
  const tryAt = (u, s, pad, vi = 0, overIcons = false) => {
    if (u.variants) Object.assign(u, variantAt(u, s, vi));
    const r = rectOf(u, s);
    if (!r || hits(labels, r, pad)) return null;
    if (!overIcons && (s !== 0 || u.variants) && !isOver(s) && hits(icons, r, 0, u.members)) return null;   // (OVER: on its own icons, as a lone label under its own)
    return r;
  };
  // the first spot that takes a unit's label: clear of icons first, then over them; its rect and [spot, version, over icons]
  // A stack first tries one line right over its own icons (a base's
  // portals, for one: user, 2026-12-11), then the spots round them, nearest first, each with as many lines as
  // fit there (a spot next to the icons with fewer lines beats more lines further off). A lone
  // label never goes over its own icon.
  // A label holding a player base takes the nearest spot, over icons or not: a spot clear of icons
  // further off put it in a corner, away from the base (user, 2026-12-11).
  const withBase = (u) => [...u.members].some((q) => baseItem(q.it));
  // a unit's label at a given spot ([spot, version, over icons]) only, in any version that fits there
  const keepAt = (u, sp) => {
    if (!sp) return [null, null];
    const nv = u.variants ? u.variants.length : 1;
    for (let vi = 0; vi < nv; vi++) { const r = tryAt(u, sp[0], ENTER, vi, true); if (r) return [r, [sp[0], vi, true]]; }
    return [null, null];
  };
  const place = (u, pad = ENTER) => {
    const nv = u.variants ? u.variants.length : 1;
    const passes = withBase(u) ? [[false, true]] : [[false], [true]];
    for (const pass of passes) {
      if (u.variants) for (let s = OVER; s < SPOTS.length; s++) for (const over of pass) { const r = tryAt(u, s, pad, nv - 1, over); if (r) return [r, [s, nv - 1, over]]; }
      for (let s = 0; s < OVER; s++)
        for (let vi = 0; vi < nv; vi++)
          for (const over of pass) { const r = tryAt(u, s, pad, vi, over); if (r) return [r, [s, vi, over]]; }
    }
    return [null, null];
  };

  // the units: a single marker, or markers sharing one stacked label; links: pairs of marker keys to
  // put in one unit. A marker starts on its own unless its icon is on top of others (KNOT; any icon
  // touching its own was too wide, two beds side by side read "<bed> +1" even zoomed right in);
  // a label with no room anywhere joins its nearest neighbour's.
  const makeUnits = (links = []) => {
    const units = new Map(), cand = placed.filter((q) => q.it.label && !q.it.always && q.n === 1);
    const alone = (q) => q.it.pin;   // pins keep their own labels (creatures: only with their kind, compact)
    const solo = (q) => q.it.pin || q.it.moves;   // and joins (links) never take a creature in
    const parent = new Map();
    const find = (q) => { while (parent.get(q) !== q) { parent.set(q, parent.get(parent.get(q))); q = parent.get(q); } return q; };
    for (const q of cand) parent.set(q, q);
    // icons on top of each other (KNOT): one stack from the start (pins keep their own labels)
    const near = grow * SAME, cellOf = new Map(), members = new Map();   // root -> its markers
    for (const q of cand) if (!alone(q)) { const k = Math.floor(q.x / near) * 4096 + Math.floor(q.y / near); let l = cellOf.get(k); if (!l) cellOf.set(k, (l = [])); l.push(q); }
    for (const q of cand) {
      if (alone(q)) continue;
      const gx = Math.floor(q.x / near), gy = Math.floor(q.y / near);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
        for (const o of cellOf.get((gx + dx) * 4096 + gy + dy) || []) {
          const d = Math.hypot(o.x - q.x, o.y - q.y);
          if (o === q || !(d < grow * KNOT || (d < near && String(o.it.label) === String(q.it.label)))) continue;
          // joined only while the stack stays compact: a row of same-named markers chained into one
          // stack of 75 zoomed out
          const a = find(q), b = find(o);
          if (a === b) continue;
          const ga = members.get(a) || [a], gb = members.get(b) || [b];
          if (!compact([...ga, ...gb])) continue;
          parent.set(a, b); members.set(b, ga.concat(gb)); members.delete(a);
        }
    }
    for (const [a, b] of links) { const qa = byKey.get(a), qb = byKey.get(b); if (parent.has(qa) && parent.has(qb) && !solo(qa) && !solo(qb)) parent.set(find(qa), find(qb)); }
    const groups = new Map();
    for (const q of cand) { const r = find(q); let g = groups.get(r); if (!g) groups.set(r, (g = [])); g.push(q); }
    for (const g of groups.values()) { const u = unitOf(g); units.set(u.id, u); }
    return units;
  };
  // the unit of a group of markers: one marker's own label, or a stack
  const unitOf = (g) => {
    const keys = g.map((q) => key(q.it));
    if (g.length === 1) {
      const q = g[0];
      return { id: keys[0], keys, members: new Set(g), single: q.it, w: labelWidth(q.it.label, font), h: q.it.label.h || LINE };   // (h: a label picture taller than a line, patches/extra-markers.js)
    }
    // the whole list first; with no room for it, shorter ones down to "Name +N" (variants: the most
    // lines of each version; which names, variantAt, depends on the spot)
    const id = 'stack|' + [...keys].sort().join('\n'), variants = [];
    for (const max of [...new Set([MAX_LINES, 2, 1])]) {
      const n = stackLines(g, max).length;
      if (variants.length && stackLines(g, variants[variants.length - 1]).length === n) continue;
      variants.push(max);
    }
    return { id, keys, members: new Set(g), variants };
  };

  let want = new Map();   // unit id -> rect
  // spawn and boss names always show and claim their space first (as upstream)
  const fresh = () => {
    labels = new Map(); want = new Map();
    for (const q of placed) if (q.it.always && q.it.label && src.labels) {
      const w = labelWidth(q.it.label, font), top = q.y + half;
      const r = { x0: q.x - w / 2, x1: q.x + w / 2, y0: top, y1: top + (q.it.label.h || LINE) };
      add(labels, r);
      want.set(key(q.it), Object.assign(r, { always: q }));
    }
  };
  fresh();
  const shown = (id) => (st.alpha.get(id) || 0) > 0.5;
  // every unit's label in the first spot that fits, bigger stacks first; returns the units that found none
  const placeAll = (units, spots) => {
    fresh();
    const failed = [];
    // Laid out afresh each time, from what is on screen only: kept where they were, labels went
    // wherever an earlier view (zoomed out, say) had pushed them, a corner with room under the icon
    // (user, 2026-12-11). The same screen gives the same layout, so nothing flickers; while the map
    // moves, the labels showing stay put (below).
    // labels holding a player base first (user, 2026-12-11: the others give way to them), then bigger
    // stacks: a knot of icons needs its label most, and a lone label nearby takes what is left
    const order = [...units.values()].map((u) => [u, withBase(u) ? 1 : 0]);
    order.sort((a, c) => c[1] - a[1] || c[0].keys.length - a[0].keys.length);
    for (const [u] of order) if (!want.has(u.id)) {
      const [r, sp] = place(u);
      if (r) { add(labels, r); want.set(u.id, r); spots.set(u.id, sp); } else failed.push(u);
    }
    return failed;
  };
  // a unit's nearest other unit, by icon distance, within MERGE icon sizes
  const MERGE = 3;
  // a stack's icons stay within SPREAD icon sizes of each other, so its label is beside them all
  // (merges chained from neighbour to neighbour, and a stack's label ended up far from most of them)
  const SPREAD = 4;
  const compact = (ms) => {
    if (ms.some((q) => q.it.pin)) return false;   // pins never join a stack
    // creatures only with creatures of their kind ("Lox ×3": a herd, user, 2026-12-11), never with
    // anything else (a stack built round one would wander)
    if (ms.some((q) => q.it.moves) && !ms.every((q) => q.it.moves && String(q.it.label) === String(ms[0].it.label))) return false;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of ms) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
    return x1 - x0 <= grow * SPREAD && y1 - y0 <= grow * SPREAD;
  };
  const nearest = (u, units) => {
    let best = null, bd = (grow * MERGE) ** 2;
    for (const w of units.values()) {
      if (w === u || !compact([...u.members, ...w.members])) continue;
      for (const a of u.members) for (const b of w.members) {
        const d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        if (d < bd) { bd = d; best = [key(a.it), key(b.it)]; }
      }
    }
    return best;
  };
  if (src.labels && v.zoom >= LABEL_ZOOM) {
    // Decided once each time the map comes to rest, then held until it moves or the markers change:
    // decided every frame, the fades fed back into the choice (a stack fading in changed which
    // labels kept their place, which faded it out again), and a busy area flickered.
    const view = `${v.zoom}|${Math.round(v.x * v.ppm)}|${Math.round(v.z * v.ppm)}|${placed.length}|${grow}|${src.labels}`;
    // what is on screen: every marker's label and its spot to the pixel. Not the list itself: it is
    // rebuilt with every creature update (every 2 s), and deciding again each time made a label in a
    // tight spot come and go (a runestone between a bear and a troll pulsed)
    let sig = 0;
    for (const q of placed) {
      const t = `${key(q.it)}|${String(q.it.label)}|${Math.round(q.x)}|${Math.round(q.y)}|${q.n}`;
      for (let i = 0; i < t.length; i++) sig = (Math.imul(sig, 31) + t.charCodeAt(i)) | 0;
    }
    if (!NOCACHE && settled && st.decided && st.view === view && st.sig === sig) {
      for (const [id, [sp]] of st.spot) {
        const u = st.units.get(id);
        if (!u || !st.placedIds.has(id)) continue;
        if (u.variants) Object.assign(u, variantAt(u, sp, st.spot.get(id)[1]));
        const r = rectOf(u, sp);
        if (r) want.set(id, r);
      }
    } else if (settled) {
      // A label with no room anywhere joins the nearest label (within MERGE icons) that can grow into a
      // stack holding it, every other label staying where it is. (All placed again after each merge,
      // the bigger stacks pushed more labels out, and those joined stacks too: zoomed right in, the
      // base's beds still ended up as "<bed> +1".) Only what still has nowhere to go falls back
      // to joining its nearest neighbour and placing everything again.
      const links = [];
      let units = makeUnits(), spots = new Map(), failed = placeAll(units, spots);
      const unlink = (r) => cells(r, (k) => { const l = labels.get(k); if (l) { const i = l.indexOf(r); if (i >= 0) l.splice(i, 1); } });
      const gap = (a, b) => { let d = Infinity; for (const p of a.members) for (const q of b.members) d = Math.min(d, (p.x - q.x) ** 2 + (p.y - q.y) ** 2); return d; };
      // Labels with no room that stand close together make a stack of their own first, beside their
      // icons: joined straight to the nearest label showing, a base's portals and beds went into
      // "copper +20 more" 200 px away (user, 2026-12-11).
      const used = new Set(), own = [];
      for (const f of failed) {
        if (used.has(f)) continue;
        const g = [f];
        used.add(f);
        for (let grew = true; grew;) {
          grew = false;
          for (const h of failed) if (!used.has(h) && g.some((x) => gap(x, h) <= (grow * MERGE) ** 2) && compact([...g.flatMap((x) => [...x.members]), ...h.members])) { g.push(h); used.add(h); grew = true; }
        }
        if (g.length < 2) { own.push(f); continue; }
        const m = unitOf(g.flatMap((x) => [...x.members]));
        const [r, sp] = place(m);
        if (!r) { own.push(...g); continue; }
        add(labels, r);
        for (const x of g) units.delete(x.id);
        want.set(m.id, r); units.set(m.id, m); spots.set(m.id, sp);
        const k0 = key([...g[0].members][0].it);
        for (const x of g.slice(1)) links.push([k0, key([...x.members][0].it)]);
      }
      failed = own;
      const left = [];
      for (const f of failed) {
        const near = [...units.values()].filter((w) => w !== f && want.has(w.id) && !want.get(w.id).always && compact([...w.members, ...f.members]))
          .map((w) => [w, gap(f, w)]).filter(([, d]) => d <= (grow * MERGE) ** 2).sort((a, b) => a[1] - b[1]);
        let done = false;
        for (const [w] of near) {
          const r0 = want.get(w.id);
          unlink(r0);
          const m = unitOf([...w.members, ...f.members]);
          // a label holding a base takes others in only where it is: placed afresh, it went wherever the
          // grown stack fitted, away from the base (user, 2026-12-11)
          const [r, sp] = withBase(w) ? keepAt(m, spots.get(w.id)) : place(m);
          if (!r) { add(labels, r0); continue; }
          add(labels, r);
          want.delete(w.id); units.delete(w.id); units.delete(f.id); spots.delete(w.id);
          want.set(m.id, r); units.set(m.id, m); spots.set(m.id, sp);
          links.push([key([...f.members][0].it), key([...w.members][0].it)]);
          done = true;
          break;
        }
        if (!done) left.push(f);
      }
      failed = left;
      for (let round = 0; round < 6 && failed.length; round++) {   // (each round, every label with no room joins one)
        let more = false;
        for (const u of failed) { const l = nearest(u, units); if (l) { links.push(l); more = true; } }
        if (!more) break;
        units = makeUnits(links); spots = new Map(); failed = placeAll(units, spots);
      }
      st.units = units;
      for (const [id, sp] of spots) st.spot.set(id, sp);
      for (const id of st.spot.keys()) if (!st.units.has(id)) st.spot.delete(id);
      st.placedIds = new Set(spots.keys());
      st.decided = true; st.view = view; st.sig = sig;
    } else {
      st.decided = false;
      // moving: the ones showing stay where they are while they fit; nothing new comes in
      for (const u of st.units.values()) if (shown(u.id) && st.spot.has(u.id)) {
        const [s, vi, over] = st.spot.get(u.id), r = tryAt(u, s, KEEP, vi, over);
        if (r) { add(labels, r); want.set(u.id, r); }
      }
      if (!(map._gliding || layer.zooming) && !st.timer) st.timer = setTimeout(() => { st.timer = null; layer.changed(); }, SETTLE_MS);
    }
  }

  // fade each toward shown or hidden, and draw
  budget(map._gliding || layer.zooming ? 6 : 24);   // as upstream: few new label pictures a frame while the map moves
  const areas = [];
  let animating = false;
  const step = dt / LABEL_FADE_MS;
  const ids = new Set([...want.keys(), ...st.alpha.keys()]);
  for (const id of ids) {
    const cur = st.alpha.get(id) || 0, target = want.has(id) ? 1 : 0;
    const a = target > cur ? Math.min(1, cur + step) : target < cur ? Math.max(0, cur - step) : cur;
    if (a !== target) animating = true;
    if (a > 0) st.alpha.set(id, a); else { st.alpha.delete(id); continue; }
    let r = want.get(id), im = null;
    const u = st.units.get(id);
    if (u && u.variants && st.spot.has(id)) Object.assign(u, variantAt(u, st.spot.get(id)[0], st.spot.get(id)[1]));   // the version it was placed in
    if (!r) { if (!u || !st.spot.has(id)) { st.alpha.delete(id); continue; } r = rectOf(u, st.spot.get(id)[0]); if (!r) continue; }
    if (r.always) im = labelImage(r.always.it.label, font, r.always.it.labelColor);
    else if (u && u.single) im = labelImage(u.single.label, font, u.single.labelColor);
    else if (u) im = stackImage(u.lines, font, Math.ceil(u.w));
    if (!im) { st.alpha.set(id, Math.min(a, step)); animating = true; continue; }   // its picture comes next frame
    gl.uniform1f(p.u.u_alpha, a);
    const lx = (r.x0 + r.x1) / 2 - im.w / 2;
    layer.image(gl, p, v, im, lx, r.y0, im.w, im.h);
    // for the tooltip: what the label stands for, where it is drawn (in world metres: the canvas
    // is bigger than the map and moves in a glide, the tooltip asks in the map's container pixels)
    if (a > 0.5) areas.push({ x0: v.x + lx / v.ppm, x1: v.x + (lx + im.w) / v.ppm, z0: v.z - r.y0 / v.ppm, z1: v.z - (r.y0 + im.h) / v.ppm,
      items: r.always ? [r.always.it] : u.single ? [u.single] : [...u.members].map((q) => q.it) });
  }
  st.areas = areas;
  if (!tips.labelAreas) tips.labelAreas = () => ((layer._forkLabels && layer._forkLabels.areas) || []).map((a) => {
    const p0 = map.latLngToContainerPoint(L.latLng(a.z0, a.x0)), p1 = map.latLngToContainerPoint(L.latLng(a.z1, a.x1));
    return { x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y, items: a.items };
  });

  // the hovered marker's own label, under its icon, when it isn't showing already
  budget(Infinity);
  const hovered = o.hover && placed.find((q) => q.it === o.hover);
  if (hovered && hovered.it.label) {
    const k = key(hovered.it);
    const showing = [...want.keys()].some((id) => id === k || (st.units.get(id) && st.units.get(id).keys.includes(k) && st.units.get(id).lines));
    if (!showing) {
      const im = labelImage(hovered.it.label, font, hovered.it.labelColor), top = hovered.it.pin ? hovered.y + 1 : hovered.y + half;
      if (im) { gl.uniform1f(p.u.u_alpha, 1); layer.image(gl, p, v, im, hovered.x - im.w / 2, top, im.w, im.h); }
    }
  }
  if (animating) sc.redraw();
  return true;
}
