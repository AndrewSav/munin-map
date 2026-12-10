// patches: TASK-43. Living bosses and big enemies on the map with their current health (fork only,
// see PATCHES.md). Two switches in the fork's Patches group, both off by default and kept in this
// browser, each with a checklist of its types under the arrow.
//
// The server works out where they are and their health now (Patches/Creatures.cs, data/creatures.json),
// and sends only what is on explored ground, or everything in the spoiler view. Asked for every couple
// of seconds while a switch is on and the page is in view; not at all otherwise.

import { toLatLng } from '../crs.js';
import { escape } from '../layers/markers.js';
import { RaidLayer } from '../layers/raid.js';
import { addSetting, settingRow, settingIcon } from './patches-settings.js';
import { addMarkerSource, markersChanged, dropPicture } from './extra-markers.js';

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

// ---- markers: items in upstream's marker list (patches/extra-markers.js), so they are drawn on the
// marker canvas like every other marker: the same zoom rules, fades, label collisions, grouping and
// sizes (Marker size), and they move with the map in every frame of a glide (TASK-45)

const colour = (c) => (c.boss ? '#e0342f' : '#f08a24');
const LABEL_FONT = '600 11px', K = 3;   // as markercanvas.js labels; pictures at 3x, drawn at 1x
const fontOf = () => `${LABEL_FONT} ${(window.app && window.app.layers.markers.canvas.font) || 'sans-serif'}`;

// The trophy on a pale disc (the game's trophies are dark, and lost on the map) with a ring in the
// group's colour, drawn like upstream's icon pictures (72 px, the same margin and shadow). One per
// trophy: it is put on the GPU once. Until it has loaded (or without a trophy) upstream's boss icon.
const ICON = 72, icons = new Map();   // "trophy|boss" -> canvas, 'loading' or 'none'
function iconPic(c) {
  if (!c.icon) return null;
  const k = `${c.icon}|${c.boss ? 1 : 0}`, have = icons.get(k);
  if (have) return typeof have === 'string' ? null : have;
  icons.set(k, 'loading');
  const im = new Image();
  im.onload = () => {
    const u = ICON / 26, pad = 4 * u, cv = document.createElement('canvas');
    cv.width = cv.height = Math.ceil(ICON + pad * 2);
    const g = cv.getContext('2d'), m = pad + ICON / 2, r = ICON / 2 - u;
    g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 2 * u; g.shadowOffsetY = u;
    g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fillStyle = '#e9dfc8'; g.fill();
    g.shadowColor = 'transparent';
    g.save(); g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.clip();
    const sc = (2 * r) / Math.max(im.naturalWidth || 1, im.naturalHeight || 1), w = im.naturalWidth * sc, h = im.naturalHeight * sc;
    g.imageSmoothingQuality = 'high'; g.drawImage(im, m - w / 2, m - h / 2, w, h);
    g.restore();
    g.beginPath(); g.arc(m, m, r - u, 0, Math.PI * 2); g.lineWidth = 2 * u; g.strokeStyle = colour(c); g.stroke();
    cv.padShare = pad / ICON;
    icons.set(k, cv);
    markersChanged();
  };
  im.onerror = () => icons.set(k, 'none');
  im.src = `icons/item/${encodeURIComponent(c.icon)}.png`;
  return null;
}

// The label: name and stars, and only when it is hurt the health under it and, for bosses, a health
// bar over them (most are at full health, and a line each took label space from the markers around
// them; TASK-48), in one picture drawn like upstream's labels. Made again only when what it shows changes; the old one's
// texture is let go.
const BAR = 40, labels = new Map();   // id -> {text, cv}
let measure = null;
function labelPic(c) {
  const name = title(c), hp = healthText(c), f = Math.max(0, Math.min(1, c.hp / c.max));
  const hurt = !hp.endsWith('(100%)'), bar = hurt && c.boss;   // full as the text has it
  const text = hurt ? `${name}\n${hp}${bar ? '|' + Math.round(f * BAR) : ''}` : name;
  const e = labels.get(c.id);
  if (e && e.text === text) return e.cv;
  if (e) dropPicture(e.cv);
  const font = fontOf();
  if (!measure) measure = document.createElement('canvas').getContext('2d');
  measure.font = font;
  const top = bar ? 9 : 0, w = Math.ceil(Math.max(measure.measureText(name).width, hurt ? measure.measureText(hp).width : 0, bar ? BAR : 0)) + 6, h = top + (hurt ? 29 : 15);
  const cv = document.createElement('canvas');
  cv.width = w * K; cv.height = h * K;
  const g = cv.getContext('2d');
  g.scale(K, K);
  if (bar) {
    const x = (w - BAR) / 2;
    g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(x - 1, 1, BAR + 2, 7);
    g.fillStyle = '#2a2a2a'; g.fillRect(x, 2, BAR, 5);
    g.fillStyle = f < 0.3 ? '#ff6b6b' : '#58c27d'; g.fillRect(x, 2, Math.round(f * BAR), 5);
  }
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'top'; g.lineJoin = 'round';
  g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)'; g.fillStyle = '#fff';
  for (const [t, y] of hurt ? [[name, top + 1], [hp, top + 15]] : [[name, top + 1]]) { g.strokeText(t, w / 2, y); g.fillText(t, w / 2, y); }
  cv.w = w; cv.h = h;
  cv.toString = () => (hurt ? `${name} ${hp}` : name);   // its text, where a label is used as text (the map export)
  labels.set(c.id, { text, cv });
  return cv;
}

addMarkerSource(() => {
  const out = [], keep = new Set();
  for (const c of last) {
    if (!shown(c)) continue;
    keep.add(c.id);
    out.push({
      x: c.x, z: c.z, icon: iconPic(c) || 'boss', color: colour(c), label: labelPic(c),
      always: !!c.boss,                 // as boss altars: named at every zoom
      moves: true,                      // never part of a label stack (patches/labels.js, TASK-44)
      _key: 'creature|' + c.id,         // the same label while it moves and its health changes
      open: () => openPopup(c.id),
      tip: () => popupHtml(c), tipName: title(c), tipKind: c.boss ? 'Boss' : 'Big enemy',   // tooltip mode (TASK-49.1)
    });
  }
  for (const [id, e] of labels) if (!keep.has(id)) { dropPicture(e.cv); labels.delete(id); }
  return out;
});

// the popup follows its creature and its health while open
let pop = null;   // {id, p}
function openPopup(id) {
  const c = last.find((x) => x.id === id);
  if (!c || !map) return;
  const p = L.popup({ offset: [0, -8], autoPan: false }).setLatLng(toLatLng(c.x, c.z)).setContent(popupHtml(c)).openOn(map);
  pop = { id, p };
  p.on('remove', () => { if (pop && pop.p === p) pop = null; });
}

function draw() {
  if (pop) {
    const c = last.find((x) => x.id === pop.id);
    if (c && shown(c)) pop.p.setLatLng(toLatLng(c.x, c.z)).setContent(popupHtml(c));
    else map.closePopup(pop.p);
  }
  markersChanged();
}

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
