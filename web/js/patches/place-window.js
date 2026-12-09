// patches: TASK-49.4. Part of the tooltip mode (patches/tooltip-mode.js): the place window, opened by
// Ctrl + click on ground with no icon (Cmd + click on a Mac, where Ctrl + click is a right click;
// a tap on a touch screen). What the spot is: its biome, the weather there now, its coordinates,
// and for one of the game's alt biomes ("Ruin Black Forest") what makes it differ from the plain
// biome: the enemies it adds first, with their icons, then what it keeps out, its star chance,
// what grows and stands there, its weather.
//
// The biome and alt biome names are upstream's (biomehover.js, data/biomes.grid), the weather is
// its forecast (the Server tab's, from the stats feed), which the game draws per biome. What an
// alt biome changes comes from the fork's data/altbiomes.json (src/Patches/AltBiomes.cs).

import { getJSON } from '../net.js';
import { stats as statsStore } from '../data.js';
import { fromLatLng } from '../crs.js';
import { escape } from '../layers/markers.js';
import { BiomeHover } from '../biomehover.js';
import { tips } from './tooltips.js';

const MAC = /Mac|iPhone|iPad/.test(navigator.platform || '');
const TOUCH = matchMedia('(hover: none)').matches;
export const placeKey = (ev) => !!ev && (MAC ? ev.metaKey : ev.ctrlKey);   // the key that goes with the click
const HINT = TOUCH ? 'Tap the map for more info' : `${MAC ? '⌘' : 'Ctrl'} + click the map for more info`;

let alts = null, asked = 0;
function loadAlts(then) {
  if (alts || Date.now() - asked < 5000) return;
  asked = Date.now();
  getJSON('data/altbiomes.json').then((d) => { if (d && d.ready && d.alts) { alts = d.alts; then(); } }).catch(() => {});
}

// "Pickable_Mushroom_yellow" -> "Mushroom yellow", "StoneTowerRuins09" -> "Stone tower ruins"
function pretty(prefab) {
  const s = String(prefab).replace(/^Pickable_/i, '').replace(/[_\d]+$/g, '').replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s*\d+\s*/g, ' ').trim().toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : String(prefab);
}
// [[name, n], ...] as one line: the same thing under several prefabs once
function names(list) {
  const seen = new Set();
  for (const [n] of list || []) seen.add(pretty(n));
  return [...seen].map(escape).join(', ');
}
const KEYS = { defeated_eikthyr: 'Eikthyr', defeated_gdking: 'The Elder', defeated_bonemass: 'Bonemass', defeated_dragon: 'Moder', defeated_goblinking: 'Yagluth', defeated_queen: 'The Queen', defeated_fader: 'Fader' };

function spawnRow(s, blocked) {
  const notes = [];
  if (s.prefab && !blocked) {
    notes.push(s.groupMax > 1 ? `${s.groupMin === s.groupMax ? s.groupMax : `${s.groupMin}–${s.groupMax}`} at a time` : 'alone');
    if (s.maxLevel > 1) notes.push(`up to ${s.maxLevel - 1} star${s.maxLevel > 2 ? 's' : ''}`);
    if (s.day !== s.night) notes.push(s.night ? 'at night' : 'by day');
    if (s.key) notes.push(KEYS[s.key] ? `after ${KEYS[s.key]} is beaten` : `needs ${escape(s.key)}`);
    if (s.env && s.env.length) notes.push(`in ${s.env.map(pretty).map(escape).join(' or ').toLowerCase()}`);
  }
  const pic = s.icon ? `<img src="icons/item/${encodeURIComponent(s.icon)}.png" alt="">` : '<i></i>';
  return `<div class="pw-who">${pic}<span><b>${escape(s.name || '')}</b>${notes.length ? `<small>${notes.join(' · ')}</small>` : ''}</span></div>`;
}

// (two spawners of one creature that read the same are one row)
const rowsOf = (list, blocked) => [...new Set(list.map((s) => spawnRow(s, blocked)))].join('');

// title: its name, when the window is about more than one
function altHtml(a, title) {
  const out = [];
  if (a.spawns.length) out.push(`<h6>Also spawns here</h6>${rowsOf(a.spawns)}`);
  if (a.blocked.length) out.push(`<h6>Doesn't spawn here</h6><div class="pw-chips">${rowsOf(a.blocked, true)}</div>`);   // often a dozen: side by side
  const rows = [];
  if (a.stars && Math.abs(a.stars - 1) > 0.01) rows.push(['Starred enemies', `${+a.stars.toFixed(2)}× as likely`]);
  if (a.addVeg.length) rows.push(['Also grows or lies here', names(a.addVeg)]);
  if (a.blockVeg.length) rows.push(['Missing', names(a.blockVeg)]);
  if (a.addLoc.length) rows.push(['Also built here', names(a.addLoc)]);
  if (a.blockLoc.length) rows.push(['Not built here', names(a.blockLoc)]);
  if (a.forceEnv) rows.push(['Weather', `always ${escape(pretty(a.forceEnv)).toLowerCase()}`]);
  if (a.addEnv.length) rows.push(['Weather it adds', names(a.addEnv)]);
  if (a.blockEnv.length) rows.push(['Weather it never has', names(a.blockEnv)]);
  if (rows.length) out.push(`<dl class="pw-kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`);
  if (!out.length) out.push('<small class="pw-note">Nothing the map can tell apart from the plain biome.</small>');
  return `<div class="pw-sec">${title ? `<h5>${escape(title)}</h5>` : ''}${out.join('')}</div>`;
}

function html(app, x, z, extra) {
  const bh = (app.biomeHover ??= new BiomeHover());
  const name = bh.at(x, z), pos = `${Math.round(x)}, ${Math.round(z)}`;
  if (!name) return `<div class="place-pop"><div class="pw-head"><b>${bh.grid ? 'Unexplored' : 'This spot'}</b><small>${pos}</small></div>${extra || ''}</div>`;
  // an alt biome's name ends with its plain biome's ("Ruin Black Forest"; several: "Root Black Forest, Ruin Black Forest")
  const plain = bh.names.slice(1, 32).filter(Boolean);
  const isAlt = !plain.includes(name), parts = isAlt ? name.split(', ') : [];
  const biome = isAlt ? plain.filter((b) => parts[0].endsWith(b)).sort((a, b) => b.length - a.length)[0] || '' : name;
  const fc = statsStore.data && statsStore.data.forecast, row = fc && fc.biomes && fc.biomes.find((b) => b.biome === biome);
  const weather = row && row.weather && row.weather[0];
  const secs = parts.map((p) => {
    const a = alts && (alts.find((q) => q.name === p) || alts.find((q) => biome && p === `${q.name} ${biome}`));
    return a ? altHtml(a, parts.length > 1 ? p : '') : alts ? '' : `<div class="pw-sec"><h5>${escape(p)}</h5><small class="pw-note">Loading…</small></div>`;
  }).join('');
  return `<div class="place-pop"><div class="pw-head"><b>${escape(isAlt ? name : biome)}</b><small>${pos}</small></div>
    <dl class="pw-kv">${isAlt && biome ? `<dt>Biome</dt><dd>${escape(biome)}</dd>` : ''}${weather ? `<dt>Weather now</dt><dd>${escape(weather)}</dd>` : ''}</dl>${secs}${extra || ''}</div>`;
}

let popup = null;
export const placeOpen = () => !!popup && popup.isOpen();
export const placeAt = () => (placeOpen() ? popup.getLatLng() : null);

// extra: a function giving more sections (HTML) for the end of the window, asked again by the
// returned refresh() (the square's activity on a touch screen, which loads)
export function openPlace(app, latlng, extra) {
  addStyle();
  const { x, z } = fromLatLng(latlng);
  const a = app.visibleArea ? app.visibleArea() : { left: 0, top: 0 };   // clear of the bars when the map pans to fit it
  const p = L.popup({ offset: [0, -2], maxWidth: 340, className: 'place-popup', autoPanPaddingTopLeft: [a.left + 8, a.top + 8] }).setLatLng(latlng);
  const refresh = () => { if (popup === p && p.isOpen()) p.setContent(html(app, x, z, extra ? extra() : '')); };
  loadAlts(refresh);
  popup = p;
  p.setContent(html(app, x, z, extra ? extra() : '')).openOn(app.map);
  return refresh;
}

// ui.js hands over the Layers panel's world card and the Alt biomes key: the line under them
export function forkPlaceHint(card, after) {
  if (!tips.on) return;
  const note = document.createElement('small');
  note.className = 'act-note fork-place-hint';
  note.textContent = HINT;
  note.style.cssText = 'display:block;margin:2px 2px 6px 34px';
  after.after(note);
}

let styled = false;
function addStyle() {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.place-popup .leaflet-popup-content { margin: 10px 12px; min-width: 220px; }
.place-pop { display: flex; flex-direction: column; gap: 8px; font-size: 12px; }
.pw-head b { display: block; font-size: 14px; }
.pw-head small, .pw-note { color: var(--muted); font-size: 11px; }
.pw-kv { display: grid; grid-template-columns: auto 1fr; gap: 2px 12px; margin: 0; }
.pw-kv:empty { display: none; }
.pw-kv dt { color: var(--muted); }
.pw-kv dd { margin: 0; text-align: right; font-weight: 600; }
.pw-sec, .place-pop > .act-pop, .place-pop > .pw-extra { border-top: 1px solid var(--rule); padding-top: 8px; }
.pw-sec h5 { margin: 0 0 4px; font-size: 13px; }
.pw-sec h6:first-child { margin-top: 0; }
.pw-sec h6 { margin: 6px 0 3px; font-size: 10px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); }
.pw-sec .pw-kv { margin-top: 6px; }
.pw-who { display: flex; align-items: center; gap: 8px; padding: 2px 0; }
.pw-who img, .pw-who i { width: 28px; height: 28px; flex: none; object-fit: contain; }
.pw-who b { display: block; }
.pw-chips { display: flex; flex-wrap: wrap; gap: 0 12px; }
.pw-chips .pw-who { gap: 5px; }
.pw-chips .pw-who img, .pw-chips .pw-who i { width: 20px; height: 20px; }
.pw-chips .pw-who i { display: none; }
.pw-chips .pw-who b { font-weight: 500; }
.pw-who small { color: var(--muted); font-size: 11px; }
`;
  document.head.append(s);
}
