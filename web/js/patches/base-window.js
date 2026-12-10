// patches: TASK-49.5. Part of the tooltip mode (patches/tooltip-mode.js): the base window, opened by
// a click on a player base's marker. What the base is built of, as the game names the pieces:
// its crafting stations with their upgrades, what it makes (smelters, kilns...), its furniture, and
// how much building there is, each kind with its count. When bases are editable (web_edit_bases)
// upstream's rename, hide and claim stay under it (markers.js basePopup, used as it is).
// From the fork's data/base.json (src/Patches/BaseSummary.cs).

import { getJSON } from '../net.js';
import { escape, markerPopupHtml } from '../layers/markers.js';

const BUILDING = new Set(['BuildingWorkbench', 'BuildingStonecutter', 'DeepNorth']);

function list(kinds, cut) {
  const shown = cut ? kinds.slice(0, cut) : kinds, more = kinds.length - shown.length;
  return `<div class="bw-list">${shown.map((k) => `<span>${escape(k.name)}${k.n > 1 ? ` <i>×${k.n}</i>` : ''}</span>`).join('')}${more > 0 ? `<span class="bw-more">${more} more kinds</span>` : ''}</div>`;
}
const sum = (kinds) => kinds.reduce((s, k) => s + k.n, 0);

function summaryHtml(d) {
  const all = [...d.kinds].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  // crafting stations, each with the upgrades of it that are here
  const stations = all.filter((k) => k.station && k.station === k.name);
  const upgrades = all.filter((k) => k.station && k.station !== k.name);
  const lone = [...new Set(upgrades.map((k) => k.station))].filter((s) => !stations.some((k) => k.name === s));   // an upgrade with no station of its own here
  const rows = stations.map((s) => ({ s, up: upgrades.filter((k) => k.station === s.name) }))
    .concat(lone.map((name) => ({ s: { name, n: 0 }, up: upgrades.filter((k) => k.station === name) })));
  const out = [];
  if (rows.length) out.push(`<h6>Crafting</h6>${rows.map(({ s, up }) => `<div class="bw-station"><b>${escape(s.name)}${s.n > 1 ? ` <i>×${s.n}</i>` : ''}${!s.n ? ' <i>(not here)</i>' : ''}</b>${up.length ? `<small>${up.length} upgrade${up.length > 1 ? 's' : ''}: ${up.map((k) => escape(k.name)).join(', ')}</small>` : ''}</div>`).join('')}`);
  const makes = all.filter((k) => k.cat === 'Crafting' && !k.station);
  if (makes.length) out.push(`<h6>Production</h6>${list(makes)}`);
  const furniture = all.filter((k) => k.cat === 'Furniture');
  if (furniture.length) out.push(`<h6>Furniture</h6>${list(furniture)}`);
  const other = all.filter((k) => !k.station && !BUILDING.has(k.cat) && k.cat !== 'Crafting' && k.cat !== 'Furniture');
  if (other.length) out.push(`<h6>Other</h6>${list(other, 12)}`);
  const building = all.filter((k) => BUILDING.has(k.cat));
  if (building.length) out.push(`<details class="bw-build"><summary><h6>Building</h6><span>${sum(building).toLocaleString()} pieces, ${building.length} kinds</span></summary>${list(building)}</details>`);
  if (!out.length) out.push('<small class="bw-note">Nothing the game has a name for.</small>');
  return `<div class="bw-sum">${out.join('')}</div>`;
}

// it: the marker item; editPopup: upstream's editable base window element, or null
export function openBase(app, m, set, editPopup) {
  addStyle();
  let el;
  if (editPopup) {
    el = editPopup;   // its header (name, builder, pieces), then its forms
  } else {
    el = document.createElement('div');
    el.className = 'base-popup';
    el.innerHTML = markerPopupHtml(m, set);
  }
  const box = document.createElement('div');
  box.innerHTML = '<div class="bw-sum"><small class="bw-note">Loading…</small></div>';
  const form = el.querySelector('form');
  if (form) el.insertBefore(box, form); else el.append(box);
  const p = L.popup({ offset: [0, -8], maxWidth: 360, className: 'base-window' }).setLatLng(L.latLng(m.z, m.x)).setContent(el).openOn(app.map);
  const load = (tries) => getJSON(`data/base.json?x=${m.x}&z=${m.z}`).then((d) => {
    if (d && d.wait && tries > 0) { setTimeout(() => load(tries - 1), 2000); return; }
    box.innerHTML = d && d.kinds ? summaryHtml(d) : '<small class="bw-note">Not known yet.</small>';
    if (p.isOpen()) p.update();
  }).catch(() => { box.innerHTML = '<small class="bw-note">Not known: the base may have changed since the map last looked.</small>'; if (p.isOpen()) p.update(); });
  load(5);
  return p;
}

let styled = false;
function addStyle() {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.base-window .leaflet-popup-content { min-width: 240px; }
.bw-sum { max-height: min(55vh, 440px); overflow-y: auto; margin: 6px 0; padding: 6px 4px 0 0; border-top: 1px solid var(--rule); font-size: 12px; }
.bw-sum h6 { margin: 6px 0 3px; font-size: 10px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); }
.bw-sum h6:first-child { margin-top: 0; }
.bw-station { padding: 2px 0; }
.bw-station b { display: block; }
.bw-station small, .bw-note { color: var(--muted); font-size: 11px; }
.bw-sum i { font-style: normal; color: var(--muted); font-weight: 400; }
.bw-list { display: flex; flex-wrap: wrap; gap: 1px 10px; }
.bw-more { color: var(--muted); }
.bw-build summary { display: flex; align-items: baseline; gap: 8px; cursor: pointer; list-style: none; }
.bw-build summary::-webkit-details-marker { display: none; }
.bw-build summary h6 { margin: 6px 0 3px; }
.bw-build summary span { color: var(--muted); font-size: 11px; }
.bw-build summary::after { content: '▸'; color: var(--muted); }
.bw-build[open] summary::after { content: '▾'; }
`;
  document.head.append(s);
}
