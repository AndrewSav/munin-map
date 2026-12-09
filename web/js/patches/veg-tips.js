// patches: TASK-49.2. Part of the tooltip mode (patches/tooltip-mode.js): what the coloured crowns
// and dots under the pointer are. Every kind under the Layers panel's vegetation switches (Trees,
// Bushes, Berries, Rocks, Ore, Mushrooms, Plants) and the fork's ore layer, real and predicted.
//
// No new data: the page already holds every point packed for the GPU (data.js VegStore, vegpack.js
// packTrees: x, z, radius and the kind, 20 bytes a point, by 256 m chunk). The chunks round the
// pointer are read back and each point's crown tested against it: a few thousand distance checks.
// Named only when drawn: the same zooms (trees from 4.5, the small things from 5.5), the same
// switches (vegpack.js vegShowMask), and not under the fog.

import { vegetation } from '../data.js';
import { VEG_GROUPS, vegShowMask, TREE_STRIDE } from '../vegpack.js';
import { WORLD_HALF } from '../grid.js';
import { layerState } from '../layerstate.js';
import { VEG_NAME, VEG_GIVES, VEG_NOTE } from './veg-kinds.js';
import { oreAt } from './ore-layer.js';

const CHUNK = 256;
const FROM = 4.9, SMALL_FROM = 5.75;   // half way up the fades (layers/shapes.js TREES_MIN 4.5 to 5.25, SMALL_FROM 5.5 to 6)
const MIN_PX = 9;                      // a mushroom is a pixel or two across: this near counts as on it
const REACH = 24;                      // metres: no crown is wider (an oak's is under 8), for which chunks to read

const GROUP = {};   // kind -> its group's name, singular
for (const g of VEG_GROUPS) for (const k of g.kinds.map((e) => e[0]).concat(g.more || []))
  GROUP[k] = { vegTrees: 'Tree', vegBushes: 'Bush', vegBerries: 'Berries', vegRocks: 'Rock', vegOre: 'Ore', vegMushrooms: 'Mushroom', vegPlants: 'Plant' }[g.key] || g.label;

// a chunk's points as the worker packed them, kept here once fetched (VegStore has them cached, but
// only hands them out through a promise): null while it comes
const chunks = new Map();   // "cx_cz" -> {rev, f, u, count, small}
function chunk(cx, cz) {
  const rev = vegetation.rev(cx, cz);
  if (!rev) return null;
  const k = cx * 4096 + cz, have = chunks.get(k);
  if (have && have.rev === rev) return have.f ? have : null;
  if (chunks.size > 600) chunks.clear();
  chunks.set(k, { rev });
  vegetation.get(cx, cz).then((p) => {
    const b = p.bytes instanceof ArrayBuffer ? p.bytes : p.bytes.buffer;
    chunks.set(k, { rev, f: new Float32Array(b, 0, p.count * 5), u: new Uint8Array(b, 0, p.count * TREE_STRIDE), count: p.count, small: p.small || 0 });
  }).catch(() => chunks.delete(k));
  return null;
}

// is the spot clear of fog? asked once per spot (the fog layer reads a pixel back each time)
let fogAt = '', fogClear = true;
function explored(app, x, z) {
  const k = `${Math.round(x / 4)},${Math.round(z / 4)}`;
  if (k === fogAt) return fogClear;
  fogAt = k;
  try { const f = app.layers.fog; fogClear = !f || f.visible === false || !f.src || f.isExplored(x, z); } catch { fogClear = true; }
  return fogClear;
}

// crowd: one of the crowns that cover a forest (its tooltip waits for the pointer to rest)
function thing(kind, d, predicted, crowd) {
  const name = (VEG_NAME[kind] || 'Plant') + (predicted ? ' (predicted)' : ''), gives = VEG_GIVES[kind], note = VEG_NOTE[kind];
  const more = predicted ? 'Where the game will place it: this ground has not been generated yet' : gives ? 'Gives ' + gives : note || '';
  return {
    d, follow: true, crowd, name, kind: gives || note || GROUP[kind] || '',
    html: () => `<b>${name}</b><small>${GROUP[kind] || ''}${more ? `${GROUP[kind] ? ' · ' : ''}${more}` : ''}</small>`,
  };
}

// the things at world x, z (mpp: metres a pixel): ore, then the smallest first
export function vegAt(app, x, z, mpp) {
  const out = [], zoom = app.map.getZoom();
  // the fork's ore layer draws at every zoom, over the fog too (predicted ore is in unexplored land)
  for (const o of oreAt(x, z, mpp)) out.push(thing(o.kind, o.d, o.predicted, false));
  if (zoom >= FROM && app.layers.veg && app.map.hasLayer(app.layers.veg) && explored(app, x, z)) {
    const [lo, hi] = vegShowMask(layerState), min = MIN_PX * mpp, small = zoom >= SMALL_FROM;
    for (let cx = Math.floor((x - REACH + WORLD_HALF) / CHUNK); cx <= Math.floor((x + REACH + WORLD_HALF) / CHUNK); cx++)
      for (let cz = Math.floor((z - REACH + WORLD_HALF) / CHUNK); cz <= Math.floor((z + REACH + WORLD_HALF) / CHUNK); cz++) {
        const c = chunk(cx, cz);
        if (!c) continue;
        const { f, u } = c;
        for (let i = small ? 0 : c.small; i < c.count; i++) {
          const o = i * 5, dx = f[o] - x;
          if (dx > REACH || dx < -REACH) continue;
          const dz = f[o + 1] - z, r = Math.max(f[o + 2], min), d2 = dx * dx + dz * dz;
          if (d2 > r * r) continue;
          const kind = u[i * TREE_STRIDE + 19] >> 2;
          if (!((kind < 32 ? lo >>> kind : hi >>> (kind - 32)) & 1)) continue;
          out.push(Object.assign(thing(kind, Math.sqrt(d2) / mpp, false, true), { r: f[o + 2] }));
        }
      }
  }
  // the smallest first: a mushroom under an oak is the one that is hard to point at, and a long list is cut short
  return out.sort((a, b) => (a.r || 0) - (b.r || 0) || a.d - b.d);
}
