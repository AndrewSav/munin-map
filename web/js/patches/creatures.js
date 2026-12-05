// patches: TASK-43. Living bosses and big enemies on the map with their current health (fork only,
// see PATCHES.md). Two switches in the fork's Settings group, both off by default and kept in this
// browser, each with a checklist of its types under the arrow.
//
// The server works out where they are and their health now (Patches/Creatures.cs, data/creatures.json),
// and sends only what is on explored ground, or everything in the spoiler view. Asked for every couple
// of seconds while a switch is on and the page is in view; not at all otherwise.

import { toLatLng } from '../crs.js';
import { iconSvg } from '../icons.js';
import { layerState as S } from '../layerstate.js';
import { escape } from '../layers/markers.js';
import { RaidLayer } from '../layers/raid.js';
import { addSetting, settingRow, settingIcon } from './patches-settings.js';
import { followGlide } from './follow-glide.js';

const POLL = 2000, WAIT = 1200, STALE = 20000;
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* this visit only */ } };

// the types, as Patches/Creatures.cs names them
const groups = [
  {
    key: 'munin-fork-bosses', boss: true, label: 'Bosses', desc: 'Living bosses and their health',
    icon: '<path d="M4 7l4 4 4-7 4 7 4-4-2 12H6z"/>',
    types: ['Eikthyr', 'The Elder', 'Bonemass', 'Moder', 'Yagluth', 'The Queen', 'Fader', 'Kall Fimbulbringer', 'Brenna', 'Geirrhafa', 'Zil & Thungr', 'Lord Reto'],
  },
  {
    key: 'munin-fork-big-enemies', boss: false, label: 'Big enemies', desc: 'Trolls, abominations and the like',
    icon: '<path d="M5 4c0 3 1 4 3 5M19 4c0 3-1 4-3 5"/><path d="M7 13a5 5 0 0 1 10 0c0 3-1 4-2 5v2H9v-2c-1-1-2-2-2-5z"/><path d="M10 13h.01M14 13h.01"/>',
    types: ['Bear', 'Troll', 'Abomination', 'Writhan', 'Vile', 'Lox', 'Serpent', 'Gjall', 'Seeker Soldier', 'Fallen Valkyrie', 'Morgen', 'Barka', 'Gammeltroll', 'Moose', 'Krigen', 'Hexen'],
  },
];
for (const g of groups) {
  g.on = read(g.key) === '1';
  // the unticked ones are kept, so a type added later starts ticked
  try { g.hidden = new Set(JSON.parse(read(g.key + '-hidden') || '[]')); } catch { g.hidden = new Set(); }
}
const groupOf = (c) => groups.find((g) => g.boss === !!c.boss);
const shown = (c) => { const g = groupOf(c); return g.on && !g.hidden.has(c.type); };
const anyOn = () => groups.some((g) => g.on);

let map = null, last = [], paused = false, lastAt = 0, timer = 0, asking = false;
const markers = new Map();   // id -> {mk, c}

// ---- health as text

// 100% only when the whole numbers are equal, and a living one never reads 0
export function healthText(c) {
  const max = Math.round(c.max), hp = Math.min(max, Math.max(1, Math.round(c.hp)));
  const pct = hp >= max ? 100 : Math.min(99, Math.max(1, Math.round(100 * hp / max)));
  return `${hp}/${max} (${pct}%)`;
}
const stars = (c) => '★'.repeat(Math.min(5, c.stars || 0));
const title = (c) => c.name + (c.stars ? ' ' + stars(c) : '');

function popupHtml(c) {
  const missing = c.max - c.hp, full = missing < 0.5;
  const left = c.rate > 0 ? missing / c.rate : Infinity;
  const heals = full ? 'now' : left > 30 * 86400 ? 'never: it does not heal' : 'in ' + RaidLayer.duration(left) + (paused ? ', paused while nobody is on the server' : '');
  const seen = c.near ? 'now' : c.since > 0 ? (c.since < 60 ? 'under a minute ago' : RaidLayer.duration(c.since) + ' ago') : '';
  return `<div class="raid-pop"><b>${escape(title(c))}</b><small>${c.boss ? 'Boss' : 'Big enemy'}</small>
    <table class="dungeon-info">
      <tr><td>Health</td><td>${healthText(c)}</td></tr>
      <tr><td>Fully healed</td><td>${heals}</td></tr>
      ${seen ? `<tr><td title="In game time, which stands still while nobody is on the server">Player near</td><td>${seen}</td></tr>` : ''}
    </table><div class="meta">${Math.round(c.x)}, ${Math.round(c.z)}</div></div>`;
}

// ---- markers

const colour = (c) => (c.boss ? '#e0342f' : '#f08a24');
const drawn = (c) => iconSvg('boss', colour(c));   // without a trophy picture

function iconHtml(c) {
  // a pale disc behind it: the game's trophies are dark, and lost on the map
  const disc = `position:absolute;inset:0;box-sizing:border-box;border-radius:50%;background:#e9dfc8;border:2px solid ${colour(c)};box-shadow:0 1px 3px rgba(0,0,0,.8);display:grid;place-items:center;overflow:hidden`;
  const pic = c.icon ? `<img src="icons/item/${encodeURIComponent(c.icon)}.png" alt="" style="width:100%;height:100%;object-fit:contain">` : drawn(c);
  const bar = c.boss ? '<div class="hp" style="position:absolute;left:-4px;right:-4px;top:calc(100% + 2px);height:5px;margin:0;background:#2a2a2a;box-shadow:0 0 0 1px rgba(0,0,0,.8)"><i></i></div>' : '';
  return `<div class="mk fork-creature" style="width:100%;height:100%"><div style="${disc}">${pic}</div>${bar}<div class="lbl" style="text-align:center;${c.boss ? 'margin-top:9px' : ''}"><span></span><br><span></span></div></div>`;
}

function makeMarker(c) {
  const size = c.boss ? 36 : 28;
  const mk = L.marker(toLatLng(c.x, c.z), {
    icon: L.divIcon({ className: '', html: iconHtml(c), iconSize: [size, size], iconAnchor: [size / 2, size / 2], popupAnchor: [0, -size / 2] }),
    zIndexOffset: c.boss ? 900 : 600,
  });
  const e = { mk, c };
  mk.bindPopup(() => popupHtml(e.c), { autoPan: false });
  mk.addTo(map);
  // no trophy picture (not cut out of the game's files yet, or none): the drawn icon
  const img = mk.getElement().querySelector('img');
  if (img) img.addEventListener('error', () => { img.outerHTML = drawn(c); }, { once: true });
  return e;
}

function update(e, c) {
  e.c = c;
  e.mk.setLatLng(toLatLng(c.x, c.z));
  const el = e.mk.getElement();
  if (el) {
    const [name, health] = el.querySelectorAll('.lbl span'), bar = el.querySelector('.hp i');
    name.textContent = title(c);
    health.textContent = healthText(c);
    el.querySelector('.lbl').style.visibility = S.labels === false ? 'hidden' : '';   // the Names switch
    if (bar) { const f = Math.max(0, Math.min(1, c.hp / c.max)); bar.style.width = `${f * 100}%`; bar.classList.toggle('low', f < 0.3); }
  }
  if (e.mk.isPopupOpen()) e.mk.getPopup().setContent(popupHtml(c));
  else e.mk.setPopupContent(() => popupHtml(e.c));
}

function draw() {
  if (!map) return;
  const keep = new Set();
  for (const c of last) {
    if (!shown(c)) continue;
    keep.add(c.id);
    let e = markers.get(c.id);
    if (!e) markers.set(c.id, (e = makeMarker(c)));
    update(e, c);
  }
  for (const [id, e] of markers) if (!keep.has(id)) { e.mk.remove(); markers.delete(id); }
}
S.onChange((k) => { if (k === 'labels') draw(); });

// ---- asking

function schedule(ms) { clearTimeout(timer); timer = anyOn() && !document.hidden ? setTimeout(ask, ms) : 0; }

async function ask() {
  if (asking) return;
  asking = true;
  let next = POLL;
  try {
    const r = await fetch('data/creatures.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('creatures ' + r.status);
    const d = await r.json();
    if (d.wait) next = WAIT;   // nobody had asked for a while: the server is just looking
    else { last = d.creatures || []; paused = !!d.paused; lastAt = Date.now(); }
  } catch { next = POLL * 2; }
  finally { asking = false; }
  if (last.length && Date.now() - lastAt > STALE) last = [];   // the server is away: where they were is no use
  draw();
  schedule(next);
}
document.addEventListener('visibilitychange', () => schedule(0));

// ---- the Settings rows

for (const g of groups) addSetting((app) => {
  if (map !== app.map) followGlide(app.map, () => [...markers.values()].map((e) => e.mk));   // on their spots during a glide (TASK-47)
  map = app.map;
  const list = document.createElement('div');
  list.className = 'vkinds' + (g.on ? '' : ' off');
  list.hidden = true;
  for (const t of g.types) {
    const l = document.createElement('label');
    l.className = 'vkind';
    l.innerHTML = `<input type="checkbox"${g.hidden.has(t) ? '' : ' checked'}><span title="${escape(t)}">${escape(t)}</span>`;
    l.querySelector('input').addEventListener('change', (e) => {
      if (e.target.checked) g.hidden.delete(t); else g.hidden.add(t);
      write(g.key + '-hidden', JSON.stringify([...g.hidden]));
      draw();
    });
    list.append(l);
  }
  const row = settingRow(settingIcon(g.icon), g.label, g.desc, g.on, (v) => {
    g.on = v;
    write(g.key, v ? '1' : '0');
    list.classList.toggle('off', !v);
    draw();
    schedule(0);
  });
  // the arrow, as ui.js groupRow draws it
  const more = document.createElement('button');
  more.className = 'lmore'; more.type = 'button'; more.title = 'Choose which';
  more.setAttribute('aria-expanded', 'false');
  more.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
  more.addEventListener('click', () => { list.hidden = !list.hidden; more.setAttribute('aria-expanded', String(!list.hidden)); });
  row.append(more);
  const both = document.createDocumentFragment();
  both.append(row, list);
  schedule(0);
  return both;
});
