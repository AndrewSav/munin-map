// patches: TASK-49.4. Part of the tooltip mode (patches/tooltip-mode.js): the place window, opened by
// Ctrl + click on ground with no icon (Cmd + click on a Mac, where Ctrl + click is a right click;
// a tap on a touch screen). What the spot is: its biome, the weather there now and its next
// changes, its coordinates, what spawns there, and for one of the game's alt biomes ("Ruin Black
// Forest") what makes it differ from the plain biome: the enemies it adds and keeps out, its star
// chance, what there is more or none of, its places and its weather.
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
import { VEG_NAME } from './veg-kinds.js';

const MAC = /Mac|iPhone|iPad/.test(navigator.platform || '');
const TOUCH = matchMedia('(hover: none)').matches;
export const placeKey = (ev) => !!ev && (MAC ? ev.metaKey : ev.ctrlKey);   // the key that goes with the click
const HINT = TOUCH ? 'Tap the map for more info' : `${MAC ? '⌘' : 'Ctrl'} + click the map for more info`;

let alts = null, biomes = {}, asked = 0;
function loadAlts(then) {
  if (alts || Date.now() - asked < 5000) return;
  asked = Date.now();
  getJSON('data/altbiomes.json').then((d) => { if (d && d.ready && d.alts) { alts = d.alts; biomes = d.biomes || {}; then(); } }).catch(() => {});
}

// "Pickable_Mushroom_yellow" -> "Mushroom yellow", "StoneTowerRuins09" -> "Stone tower ruins"
function pretty(prefab) {
  const s = String(prefab).replace(/^Pickable_/i, '').replace(/_?\d+x\d+/g, '').replace(/[_\d]+$/g, '').replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s*\d+\s*/g, ' ').trim().toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : String(prefab);
}
// [[name, n], ...] as one line: the same thing under several prefabs once
function names(list, name = pretty) {
  const seen = new Set();
  for (const [n] of list || []) { const v = name(n); if (v) seen.add(v); }
  return [...seen].map(escape).join(', ');
}
// the things the game scatters (AltBiomes.cs Things): the game's name for each where it has one,
// else the map's name for its kind (a boulder, a shrub). One with neither is left out: its
// internal name ("Greydwarf_Root") is nothing a player could match to what they see.
function things(list) {
  const seen = new Set();
  for (const t of list || []) { const n = t.n || VEG_NAME[t.k]; if (n) seen.add(n); }
  return [...seen].map(escape).join(', ');
}
// the game's places by the start of their prefab name
const PLACES = [['StoneTowerRuins', 'Ruined stone tower'], ['StoneTower', 'Stone tower'], ['StoneHenge', 'Stone circle'], ['GoblinCamp', 'Fuling village'], ['GoblinHut', 'Fuling hut'],
  ['InfestedTree', 'Infested tree'], ['SwampHut', 'Swamp hut'], ['TarPit', 'Tar pit'], ['TrollCave', 'Troll cave'], ['WoodFarm', 'Abandoned farm'], ['WoodVillage', 'Draugr village']];
const place = (p) => (PLACES.find(([k]) => String(p).startsWith(k)) || [0, ''])[1];   // (one not in the table is left out)
const KEYS = { defeated_eikthyr: 'Eikthyr', defeated_gdking: 'The Elder', defeated_bonemass: 'Bonemass', defeated_dragon: 'Moder', defeated_goblinking: 'Yagluth', defeated_queen: 'The Queen', defeated_fader: 'Fader' };

function spawnRow(s, blocked) {
  const notes = [];
  if (s.prefab && !blocked) {
    // a group is cut to what the spawner may still have alive nearby (SpawnSystem.UpdateSpawnList:
    // min(group size, m_maxSpawned - those already there)), so "2-3 in a group, 1 at most" comes alone
    const top = s.max > 0 ? Math.min(s.groupMax, s.max) : s.groupMax, low = Math.min(s.groupMin, top);
    notes.push(top > 1 ? `${low === top ? top : `${low}–${top}`} at a time` : 'alone');
    if (s.maxLevel > 1) notes.push(`up to ${s.maxLevel - 1} star${s.maxLevel > 2 ? 's' : ''}`);
    if (s.day !== s.night) notes.push(s.night ? 'at night' : 'by day');
    if (s.key) notes.push(KEYS[s.key] ? `after ${KEYS[s.key]} is beaten` : `needs ${escape(s.key)}`);
    if (s.event) notes.push(`during the ${escape(pretty(s.event)).toLowerCase()}`);
    if (s.env && s.env.length) notes.push(`in ${s.env.map(pretty).map(escape).join(' or ').toLowerCase()}`);
  }
  const pic = s.icon ? `<img src="icons/item/${encodeURIComponent(s.icon)}.png" alt="">` : '<i></i>';
  return `<div class="pw-who">${pic}<span><b>${escape(s.name || '')}</b>${notes.length ? `<small>${notes.join(' · ')}</small>` : ''}</span></div>`;
}

// (two spawners of one creature that read the same are one row)
const rowsOf = (list, blocked) => [...new Set(list.map((s) => spawnRow(s, blocked)))].join('');

// title: its name, when the window is about more than one. plain: the plain biome's spawners;
// still: the names of the creatures that spawn here all the same (this alt biome's, another's on
// the same ground, the plain biome's that are left).
// An alt biome blocks spawners by their names in the game's data, one at a time. Only the ones
// that are among this biome's spawners change anything here (its list is written for any biome),
// and a creature with another spawner left still comes. So "Never here" is the creatures this
// takes out for good, and the list of what is left (below, in html) is the game's own.
function altHtml(a, title, plain, still) {
  const out = [];
  if (a.spawns.length) out.push(`<h6>Also spawns here</h6>${rowsOf(a.spawns)}`);
  const ids = new Set(a.blocked.map((q) => q.id));
  const never = plain.filter((q) => ids.has(q.id) && !still.has(q.name));
  if (never.length) out.push(`<h6>Never here</h6><div class="pw-chips">${rowsOf(never, true)}</div>`);   // side by side
  const rows = [];
  if (a.stars && Math.abs(a.stars - 1) > 0.01) rows.push(['Starred enemies', `${+a.stars.toFixed(2)}× as likely`]);
  if (things(a.addVeg)) rows.push(['More of', things(a.addVeg)]);
  // (one it takes out and puts back, in another amount, is not gone)
  const gone = a.blockVeg.filter((t) => !a.addVeg.some((q) => q.p === t.p));
  if (things(gone)) rows.push(['None of', things(gone)]);
  if (names(a.addLoc, place)) rows.push(['More places', names(a.addLoc, place)]);
  if (names(a.blockLoc, place)) rows.push(['No', names(a.blockLoc, place)]);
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
  // the weather now and its next changes: upstream's forecast draws each period's weather for the
  // biome (data/stats.json forecast), in game seconds; the same in a row is one spell
  let weather = '';
  const wt = statsStore.data && statsStore.data.server && statsStore.data.server.worldTime;
  if (row && row.weather && row.weather.length && wt !== undefined) {
    const spells = [];
    row.weather.forEach((w, k) => { if (!spells.length || spells[spells.length - 1].w !== w) spells.push({ w, at: fc.start + k * fc.period }); });
    const mins = (t) => Math.max(1, Math.round((t - wt) / 60));
    weather = `<dt>Weather now</dt><dd>${escape(spells[0].w)}</dd>` +
      (spells.length > 1 ? spells.slice(1, 4).map((sp) => `<dt>in ${mins(sp.at)} min</dt><dd>${escape(sp.w)}</dd>`).join('')
        : `<dt>Then</dt><dd>no change for ${mins(fc.start + row.weather.length * fc.period)} min</dd>`);   // (as far as the forecast goes)
  }
  const found = parts.map((p) => alts && (alts.find((q) => q.name === p) || alts.find((q) => biome && p === `${q.name} ${biome}`)));
  // what the plain biome spawns (the game's spawners for it), less the ones an alt biome here blocks
  const out = new Set(found.flatMap((a) => (a ? a.blocked.map((q) => q.id) : [])));
  const base = (biomes[biome] || []).filter((q) => q.creature), own = base.filter((q) => !out.has(q.id));
  const still = new Set([...own, ...found.flatMap((a) => (a ? a.spawns : []))].map((q) => q.name));
  let secs = parts.map((p, i) => (found[i] ? altHtml(found[i], parts.length > 1 ? p : '', base, still) : alts ? '' : `<div class="pw-sec"><h5>${escape(p)}</h5><small class="pw-note">Loading…</small></div>`)).join('');
  if (own.length) secs += `<div class="pw-sec pw-own"><h6>${isAlt ? `The rest of what spawns in ${escape(biome)}` : 'Spawns here'}</h6>${rowsOf(own)}</div>`;
  else if (!alts) secs += '<div class="pw-sec"><small class="pw-note">Loading…</small></div>';
  return `<div class="place-pop"><div class="pw-head"><b>${escape(isAlt ? name : biome)}</b><small>${pos}</small></div>
    <dl class="pw-kv">${isAlt && biome ? `<dt>Biome</dt><dd>${escape(biome)}</dd>` : ''}${weather}</dl>${secs}${extra || ''}</div>`;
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
.place-pop { display: flex; flex-direction: column; gap: 8px; font-size: 12px; max-height: min(70vh, 560px); overflow-y: auto; padding-right: 4px; }
.place-pop > * { flex: none; }
.pw-own .pw-who img, .pw-own .pw-who i { width: 22px; height: 22px; }
.pw-own .pw-who { padding: 1px 0; }
.pw-kv dd { max-width: 210px; }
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
