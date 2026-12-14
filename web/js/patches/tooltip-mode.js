// patches: TASK-49.1. The fork's tooltip mode (fork only, see PATCHES.md), loaded only when its
// switch is on (patches/tooltips.js).
//
// The rule: everything read-only on the map is a hover tooltip and nothing else; a click opens a
// window only where there is something to do in it.
// - Hover: one tooltip for what is under the pointer. One thing: what its popup shows in upstream.
//   Several: a row each, the same ones counted, a handful of rows and then "+N more". Inside a raid
//   or invasion area: that raid alone, whatever else is there.
// - Click: a pin that can be removed opens its window as in upstream; a base opens the base window
//   (patches/base-window.js, TASK-49.5); a portal with another end takes the map there (its upstream
//   window had only that button, and the tooltip says the rest); a player opens the player card.
//   Nothing else answers. With more than one of those under the pointer (a base's marker on its
//   portal), a small window asks which.
// - Touch: a tap shows the tooltip of what was tapped (it stays until the next tap or a zoom), or
//   the window where there is one; a second tap on a portal goes to its other end. A long press
//   is still the new-pin form.
// - Ctrl held: the activity of the 64 m square under the pointer, for the Activity layers that are
//   on, and nothing else (patches/activity-tip.js, TASK-49.3). A click no longer opens it.
// - Ctrl + click on ground with no icon (a tap on a touch screen): the place window, with the
//   biome, the weather and what an alt biome changes (patches/place-window.js, TASK-49.4).
// - No building piece tooltip (app.js checks tips.on).
// - Where there is no marker: the trees, bushes, rocks, plants and ore under the pointer
//   (patches/veg-tips.js, TASK-49.2).
//
// The tooltip is one element of our own in the map's container, not a Leaflet layer: it is put in
// place again every frame, so it stays on its marker through a drag or a glide (Leaflet's own
// tooltips and popups lag in a glide, see patches/follow-glide.js) and follows a walking player or
// creature. It is hidden while the zoom changes.
//
// A fork marker (patches/extra-markers.js) gives its tooltip with tip() (HTML), tipName and tipKind.
// tips.labelAreas, when something sets it, returns [{x0, y0, x1, y1, items}] in container pixels:
// the map labels showing and the markers each stands for (patches/labels.js, TASK-44), listed when
// the pointer is over one with no icon near.

import { fromLatLng, metersPerPixel } from '../crs.js';
import { escape, markerPopupHtml } from '../layers/markers.js';
import { RaidLayer } from '../layers/raid.js';
import { layerState } from '../layerstate.js';
import { vegAt } from './veg-tips.js';   // TASK-49.2: trees, bushes, rocks, plants and ore
import { activityAt } from './activity-tip.js';   // TASK-49.3: the square's activity, while Ctrl is held
import { openPlace, placeAt, placeKey } from './place-window.js';   // TASK-49.4: the place window
import { openBase } from './base-window.js';   // TASK-49.5: the base window
import { badges } from './badges.js';   // TASK-54: grouping can be switched off

const ROWS = 20;           // rows in a list, then "+N more" (raised from 5 for label stacks, TASK-44, 2026-12-10)
const NEAR = 15;           // px: the nearest icon this close is under the pointer (markercanvas.js hit)
const GROUP_ZOOM = 6, GROUP_PX = 22;   // as markercanvas.js: under this zoom, markers this close draw as one with a count
const ZOOM_REST = 150;     // ms the zoom must have been still before a tooltip shows
const CROWD_REST = 120;    // ms the pointer must rest before a tree's or a rock's tooltip shows: they cover the map,
                           // and a tooltip that followed every move across a forest would never let go

let app = null, map = null, box = null, el = null, tips = null;
let ptr = null;            // the mouse, in container pixels, while it is over the map itself
let pinned = null;         // touch: {list, at} the things tapped and where
let touch = false;         // the last press was a finger
let html = '', lastZoom = NaN, zoomAt = 0, movedAt = 0;
let quiet = null;          // where a click just opened a window: no tooltip there until the pointer moves off
let ctrl = false;          // Ctrl is held: the tooltip is the square's activity (patches/activity-tip.js)

export function start(app_, tips_) {
  app = app_; map = app.map; box = map.getContainer(); tips = tips_;
  addStyle();
  el = document.createElement('div');
  el.className = 'fork-tip';
  el.hidden = true;
  box.append(el);
  box.classList.add('fork-tips');
  box.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; }, true);
  box.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pinned = null; movedAt = performance.now(); ctrl = e.ctrlKey;
    // not through a window, a control or anything else lying over the map
    const over = e.target.closest && e.target.closest('.leaflet-popup, .leaflet-control');
    ptr = over ? null : map.mouseEventToContainerPoint(e);
  });
  box.addEventListener('pointerleave', () => { ptr = null; });
  const key = (e) => { ctrl = e.ctrlKey; };
  window.addEventListener('keydown', key); window.addEventListener('keyup', key);
  window.addEventListener('blur', () => { ctrl = false; });
  tips.click = onClick;
  noPlayerTooltips();
  noRaidPopups();
  // every frame (a player or a creature walks under a still pointer), and again whenever the map
  // moves: a glide moves it later in the same frame, and the tooltip would trail it by one
  const tick = () => { try { update(performance.now()); } catch (e) { console.warn('tooltip mode', e); hide(); } };
  const frame = () => { tick(); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  map.on('move', () => { if (ptr || pinned) tick(); });
}

// ---- upstream's own hover and click, switched off from here

// the players' Leaflet tooltips (layers/players.js binds one to each marker): ours has them
function noPlayerTooltips() {
  const PL = app.layers.players;
  const unbind = () => { for (const mk of PL.markers.values()) if (mk.getTooltip()) mk.unbindTooltip(); };
  unbind();
  PL.onChange(unbind);
}

// a raid's area and icon open a popup on a click (layers/raid.js draw), and so does its row in
// the Markers list: no more, it is a tooltip.
// The area swallows its clicks, so it hands them to us (a tap on it, a portal under it).
function noRaidPopups() {
  const R = app.layers.raid;
  if (!R || typeof R.draw !== 'function') { console.warn('tooltip mode: raids keep their click popups'); return; }
  const draw = R.draw;
  R.draw = function (...args) {
    const parts = draw.apply(this, args);
    for (const p of parts) p.off('click');
    if (parts[0]) parts[0].on('click', onClick);
    return parts;
  };
  R.redraw();   // the ones already on the map
  R.openInvasion = () => {};   // its row in the Markers list (ui.js) goes there and opens nothing
}

// ---- what is under a point

const iconSize = () => Math.max(16, Math.min(26, 16 + (map.getZoom() - 2) * 4)) * layerState.iconScale;   // as markercanvas.js
const adminKey = () => { try { return localStorage.getItem('munin-admin-key') || ''; } catch { return ''; } };
const hint = (s) => `<small class="hint">${s}</small>`;

// a portal whose other end the game has linked: a click goes there
const linked = (it) => !!(it.src && it.src.m && it.src.m.cat === 'portal' && it.src.m.lx != null);
const far = (m) => { const d = Math.hypot(m.lx - m.x, m.lz - m.z); return d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'; };
// straight there, as upstream's "Go to the other end" button (a glide left things riding along)
function goThrough(it) {
  const m = it.src.m;
  pinned = null; hide();
  app.goTo(m.lx, m.lz, Math.max(map.getZoom(), 6), true);
}

// answers a click: a window with something to do in it, or a portal's other end
function actOf(it) {
  const s = it.src;
  if (!s || !it.open) return false;
  if (s.pin) return !!s.pin.mine || !!adminKey();
  if (s.m.cat === 'portal') return s.m.lx != null;
  return s.m.cat === 'base';   // the base window: what is built there (and rename, hide, claim when bases are editable)
}

// what a click on a thing does
function act(t) {
  const it = t.it, s = it.src;
  pinned = null; hide();
  if (linked(it)) { goThrough(it); return; }
  if (s && s.m && s.m.cat === 'base') {
    const editable = app.config?.web_edit_bases !== false;
    openBase(app, s.m, s.set, editable ? app.layers.markers.basePopup(s.m, s.set) : null);
    return;
  }
  it.open(L.latLng(it.z, it.x));
}
// what it says in the chooser
function actLabel(t) {
  const s = t.it.src;
  if (linked(t.it)) return `<b>${escape(t.name)}</b><small>Portal: go to the other end (${far(s.m)})</small>`;
  if (s && s.m && s.m.cat === 'base') return `<b>${escape(t.name)}</b><small>Base: what is built here</small>`;
  if (s && s.pin) return `<b>${escape(t.name)}</b><small>Pin: remove it</small>`;
  return `<b>${escape(t.name)}</b><small>${escape(t.kind || '')}</small>`;
}

// Icons often overlap (a base's marker sits at its middle, often on its portal): a click with more
// than one thing to do under it asks which, rather than guessing and taking the map away through a
// portal. Each thing once, even when counted in a group.
function choose(list, latlng) {
  const seen = new Set(), acts = list.filter((t) => { const k = `${t.it.x},${t.it.z}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const el = document.createElement('div');
  el.className = 'fork-choose';
  el.innerHTML = '<small class="fc-head">Which one?</small>' + acts.map((t, i) => `<button type="button" data-i="${i}">${actLabel(t)}</button>`).join('');
  const p = L.popup({ offset: [0, -4], className: 'fork-choose-popup', maxWidth: 300 }).setLatLng(latlng).setContent(el).openOn(map);
  el.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; map.closePopup(p); act(acts[+b.dataset.i]); });
}

function markerThing(it, d) {
  const s = it.src, act = actOf(it), size = iconSize();
  const t = { d, act, key: it._key, it, pos: () => L.latLng(it.z, it.x), lift: it.pin ? 18 * layerState.iconScale + 2 : size / 2 + 2 };
  if (s && s.pin) {
    const p = s.pin;
    t.name = p.text || 'Pin'; t.kind = 'Pin';
    t.html = () => `<b>${escape(p.text || 'Pin')}</b><small>by ${escape(p.name)} · ${p.x}, ${p.z}</small>${act ? hint('Click to remove it') : ''}`;
  } else if (s) {
    const { m, set } = s;
    t.name = m.label || (m.cat === 'tablepin' ? 'Map pin' : set.label); t.kind = set.label;
    t.html = () => markerPopupHtml(m, set) + (!act ? '' : hint(m.cat === 'portal' ? `${touch ? 'Tap again' : 'Click'} to go to the other end (${far(m)})` : `${touch ? 'Tap' : 'Click'} for what is built here`));
  } else {
    t.name = it.tipName || String(it.label || ''); t.kind = it.tipKind || '';
    t.html = it.tip || (() => `<b>${escape(t.name)}</b>`);
  }
  return t;
}

function playerThing(id, mk, d) {
  const PL = app.layers.players, find = () => PL.players.find((p) => p.id === id);
  const p0 = find();
  return {
    d, key: 'player|' + id, name: p0 ? p0.name : '', kind: 'Player', lift: 18, pos: () => mk.getLatLng(), gone: () => !PL.markers.has(id),
    html: () => {   // as upstream's player tooltip (layers/players.js)
      const p = find();
      return !p ? '' : `<b>${escape(p.name)}</b><small>${p.health}/${p.maxHealth} hp · ${escape(p.biome || '')}${p.weather ? ` · ${escape(p.weather)}` : ''}<br>${p.x}, ${p.z}${p.dead ? ' · dead' : ''}${p.pvp ? ' · PvP' : ''}${p.inBed ? ' · sleeping' : ''}</small>${hint('Click for the player card')}`;
    },
  };
}

const ago = (sec) => (sec < 60 ? 'just now' : RaidLayer.duration(sec) + ' ago');

// upstream's raid popup (layers/raid.js raidHtml) with what ends a raid put right: the game ends one
// only when its time is up, and stops its clock while no player is in the area (RandomEvent.Update)
function raidHtml(r) {
  const near = app.layers.raid.near(r.x, r.z, r.r);
  return `<div class="raid-pop"><b>Raid</b><div class="raid-msg">${escape(r.name || '')}</div>
    <table class="dungeon-info">
      <tr><td>Began</td><td>${ago(RaidLayer.raidAge(r))}</td></tr>
      ${r.near ? `<tr><td>Came for</td><td>${escape(r.near)}</td></tr>` : ''}
      <tr><td>Near it now</td><td>${near.length ? near.map(escape).join(', ') : 'nobody'}</td></tr>
      <tr><td>Area</td><td>${Math.round(r.r * 1.8)} m across</td></tr>
    </table><small>A raid ends when its time runs out, not when its attackers are beaten. Its clock stops while no player is in the area.</small><div class="meta">${Math.round(r.x)}, ${Math.round(r.z)}</div></div>`;
}

// the raids and invasions whose area (or icon) the point is in
function raidsAt(cp, w) {
  const R = app.layers.raid, out = [];
  if (!R || !R.shown()) return out;
  const inside = (x, z, half) => Math.hypot(w.x - x, w.z - z) <= half || map.latLngToContainerPoint([z, x]).distanceTo(cp) < NEAR;
  const r = R.lastRaid;
  if (r && r.x !== undefined && inside(r.x, r.z, r.r * 0.9)) out.push({ d: 0, follow: true, name: 'Raid', kind: r.name || '', html: () => raidHtml(r), gone: () => R.lastRaid !== r });
  for (const v of R.lastInvasions || [])
    if (inside(v.x, v.z, v.r)) out.push({ d: 0, follow: true, name: v.name || 'Invasion', kind: 'Invasion', html: () => R.invasionHtml(v), gone: () => !R.lastInvasions.includes(v) });
  return out;
}

// The markers as the WebGL canvas draws them zoomed out: same-kind neighbours as one icon with a
// count (markercanvas.js MarkerGL.draw, from the same view and in the same order, so the members
// are the ones its count stands for). Worked out once per list and view.
let groups = null;
function groupHeads(items, v) {
  if (groups && groups.items === items && groups.v === v) return groups.heads;
  const W = (v.x1 - v.x) * v.ppm, H = (v.z - v.z0) * v.ppm, heads = [], grid = new Map(), R2 = GROUP_PX * GROUP_PX;
  for (const it of items) {
    const x = (it.x - v.x) * v.ppm, y = (v.z - it.z) * v.ppm;
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    const q = { it, x, y, members: null };
    if (it.always || it.pin) { heads.push(q); continue; }
    const gx = Math.floor(x / GROUP_PX), gy = Math.floor(y / GROUP_PX);
    let into = null;
    for (let dx = -1; dx <= 1 && !into; dx++) for (let dy = -1; dy <= 1 && !into; dy++) {
      const list = grid.get((gx + dx) * 65536 + gy + dy);
      if (list) into = list.find((h) => h.it.icon === it.icon && (h.x - x) ** 2 + (h.y - y) ** 2 < R2);
    }
    if (into) { (into.members ||= [into.it]).push(it); continue; }
    heads.push(q);
    const k = gx * 65536 + gy; let list = grid.get(k); if (!list) grid.set(k, (list = [])); list.push(q);
  }
  groups = { items, v, heads };
  return heads;
}

// everything under a container point, nearest first
function thingsAt(cp) {
  const w = fromLatLng(map.containerPointToLatLng(cp));
  const raids = raidsAt(cp, w);
  if (raids.length) return raids;   // a raid takes the tooltip while it lasts

  const out = [], size = iconSize(), on = Math.max(size / 2 + 1, 8), reach = (NEAR + 12) * metersPerPixel(map.getZoom());
  let best = null;
  const take = (t) => { if (t.d <= on) out.push(t); if (!best || t.d < best.d) best = t; };

  const PL = app.layers.players;
  if (PL && map.hasLayer(PL.group))
    for (const [id, mk] of PL.markers) {
      const d = map.latLngToContainerPoint(mk.getLatLng()).distanceTo(cp);
      if (d < NEAR) take(playerThing(id, mk, d));
    }

  // a map label (patches/labels.js) is drawn over the marker icons: the pointer on one means the
  // label, whatever icon lies under it (a stack may lie over other icons); a player is drawn over both
  if (!out.length && tips.labelAreas)
    for (const a of tips.labelAreas() || [])
      if (cp.x >= a.x0 && cp.x <= a.x1 && cp.y >= a.y0 && cp.y <= a.y1) return a.items.map((it) => Object.assign(markerThing(it, 0), { follow: true }));   // (at the pointer: a stack's markers can be far apart)

  const cv = app.layers.markers.canvas, src = cv.src;
  if (src) {
    const v = cv.gl && cv.gl.sc && cv.gl.sc.view;
    const one = (it, members) => {
      if (Math.abs(it.x - w.x) > reach || Math.abs(it.z - w.z) > reach) return;
      const p = map.latLngToContainerPoint([it.z, it.x]);
      const d = Math.hypot(p.x - cp.x, (it.pin ? p.y - 9 : p.y) - cp.y);
      if (d >= NEAR) return;
      if (!members) { take(markerThing(it, d)); return; }
      // a counted group: all of it or none
      const all = members.map((m) => markerThing(m, d));
      all[0].rest = all;
      if (d <= on) out.push(...all);
      if (!best || d < best.d) best = all[0];
    };
    if (v && v.zoom < GROUP_ZOOM && badges.on) for (const h of groupHeads(src.items, v)) one(h.it, h.members);
    else for (const it of src.items) one(it, null);
  }
  if (!out.length && best) out.push(...(best.rest || [best]));

  // no marker, no label: what grows or lies there (patches/veg-tips.js)
  if (!out.length) return vegAt(app, w.x, w.z, metersPerPixel(map.getZoom()));

  return out.sort((a, b) => a.d - b.d);
}

// the activity of the square under a container point, as a list of one or none
// (asked every frame while Ctrl is held: worked out again only when the pointer or the map moved)
let actMemo = null;
function activityThings(cp, opts) {
  const c = map.getCenter(), sig = `${cp.x},${cp.y},${map.getZoom()},${c.lat},${c.lng}`, now = performance.now();
  if (!opts && actMemo && actMemo.sig === sig && now - actMemo.at < 1000) return actMemo.list;
  const t = activityAt(app, cp, fromLatLng(map.containerPointToLatLng(cp)), opts);
  actMemo = { sig, at: now, list: t ? [t] : [] };
  return actMemo.list;
}

// ---- the tooltip

function listHtml(list) {
  const rows = new Map();
  for (const t of list) {
    const k = `${t.name}|${t.kind}`, r = rows.get(k);
    if (r) r.n++; else rows.set(k, { name: t.name, kind: t.kind, n: 1 });
  }
  const all = [...rows.values()], shown = all.slice(0, ROWS), more = list.length - shown.reduce((s, r) => s + r.n, 0);
  const acts = new Set(list.filter((t) => t.act && t.it).map((t) => `${t.it.x},${t.it.z}`)).size;
  const tail = acts > 1 ? hint(`${touch ? 'Tap' : 'Click'} to choose`) : '';
  return `<table class="fork-tip-list">${shown.map((r) => `<tr><td>${escape(r.name)}${r.n > 1 ? ` <i>×${r.n}</i>` : ''}</td><td>${escape(r.kind === r.name ? '' : r.kind)}</td></tr>`).join('')}</table>` +
    (more > 0 ? `<small class="more">+${more} more</small>` : '') + tail;
}

function hide() {
  if (!el.hidden) { el.hidden = true; html = ''; }
}

function show(list, at, lift) {
  const h = list.length === 1 ? list[0].html() : listHtml(list);
  if (!h) { hide(); return; }
  if (h !== html) { el.innerHTML = html = h; }
  el.hidden = false;
  // over its thing, centred; under it when there is no room over; kept clear of the bars
  const a = app.visibleArea(), w = el.offsetWidth, ht = el.offsetHeight;
  let x = at.x - w / 2, y = at.y - lift - 6 - ht;
  if (y < a.top + 4) y = at.y + lift + 22;
  if (a.bottom !== undefined) y = Math.max(a.top + 4, Math.min(a.bottom - ht - 4, y));   // a long list fits neither over nor under: kept on screen
  x = Math.max(a.left + 4, Math.min(a.right - w - 4, x));
  // on whole device pixels: at a fraction the browser draws the text between pixels, blurred
  const dpr = window.devicePixelRatio || 1;
  el.style.transform = `translate(${Math.round(x * dpr) / dpr}px, ${Math.round(y * dpr) / dpr}px)`;
}

// every frame: what is under the pointer now (the map may have moved under it), and where
function update(now) {
  const z = map.getZoom();
  if (z !== lastZoom) { lastZoom = z; zoomAt = now; if (pinned) pinned = null; }
  const cv = app.layers.markers.canvas;
  box.classList.toggle('fork-tip-act', !!(cv.hover && actOf(cv.hover)));
  if (now - zoomAt < ZOOM_REST || map._animatingZoom || (!ptr && !pinned)) { hide(); return; }

  let list, at;
  if (pinned) {
    list = pinned.list.map(current).filter(Boolean);
    if (!list.length || list.length !== pinned.list.length) { pinned = null; hide(); return; }
    at = list[0].follow ? map.latLngToContainerPoint(pinned.at) : null;
  } else {
    if (map.dragging && map.dragging.moving()) { hide(); return; }   // passing over icons mid-drag isn't hovering
    if (quiet && Math.hypot(ptr.x - quiet.x, ptr.y - quiet.y) < 16) { hide(); return; }
    quiet = null;
    // the place window's arrow points at this spot: a tooltip would lie over the window
    const pw = placeAt();
    if (pw && map.latLngToContainerPoint(pw).distanceTo(ptr) < 14) { hide(); return; }
    list = ctrl ? (pw ? [] : activityThings(ptr)) : thingsAt(ptr);
    if (!list.length || (list[0].crowd && el.hidden && now - movedAt < CROWD_REST)) { hide(); return; }
    at = list[0].follow ? ptr : null;
  }
  const first = list[0], lift = at ? 12 : first.lift;
  if (!at) at = exactPoint(first.pos());
  // its window is open there: the tooltip would lie over it and say the same
  const pop = map._popup;
  if (!first.follow && pop && pop.isOpen() && map.latLngToContainerPoint(pop.getLatLng()).distanceTo(at) < 3) { hide(); return; }
  show(list, at, lift);
}

// a container point at fractions of a pixel (latLngToContainerPoint rounds, and a tooltip on a
// gliding marker stepped)
function exactPoint(ll) {
  return map.project(L.latLng(ll), map.getZoom()).subtract(map.getPixelOrigin()).add(map._getMapPanePos());
}

// a pinned thing as it is now: a fork marker's item is made again with every update (found by its
// key), a player or a raid may be gone
function current(t) {
  if (t.gone && t.gone()) return null;
  if (!t.key || !t.it) return t;
  const src = app.layers.markers.canvas.src;
  const it = src && src.items.find((q) => q._key === t.key);
  return it ? Object.assign(markerThing(it, t.d), t.follow ? { follow: true } : {}) : null;
}

// ---- click (layers/markercanvas.js onClick hands it over; a raid's area too)

function onClick(e) {
  if (app.measuring) return;
  const cv = app.layers.markers.canvas, cp = e.containerPoint;
  quiet = touch ? null : cp;
  const it = cv.src && cv.hit(cp);
  const target = e.originalEvent && e.originalEvent.target;
  if (target && target.closest && target.closest('.mk-player')) { pinned = null; return; }   // the player card opens
  // the things to do under the pointer: on an icon, or (as upstream's click) the nearest icon a few
  // pixels off, but never a portal that the pointer isn't on: it would take the map away
  const on = Math.max(iconSize() / 2 + 1, 8);
  const acts = thingsAt(cp).filter(   // (with no icon near: a map label's markers, TASK-44)
   (t) => t.act && t.it && (t.d <= on || !linked(t.it)));
  if (acts.length > 1 && new Set(acts.map((t) => `${t.it.x},${t.it.z}`)).size > 1) { choose(acts, e.latlng); return; }
  const t = acts[0];
  if (t && linked(t.it)) {
    // a finger has no hover: the first tap shows the tooltip, a second one on the same portal goes
    if (!touch || (pinned && pinned.list[0].it && pinned.list[0].it.x === t.it.x && pinned.list[0].it.z === t.it.z)) { act(t); return; }
  } else if (t) { act(t); return; }
  // Ctrl + click on ground with no icon: the place window (patches/place-window.js)
  if (!touch) { if (!it && placeKey(e.originalEvent)) { hide(); openPlace(app, e.latlng); } return; }
  const list = thingsAt(cp);
  // a finger has no Ctrl and no hover: a tap on ground with no icon opens the place window, which
  // there also says what grows on the spot and, with an Activity layer on, the square's activity
  if (!list.length || list[0].crowd) {
    pinned = null; hide();
    let refresh = null;
    const act0 = activityThings(cp, { rest: false, onLoad: () => refresh && refresh() })[0];
    refresh = openPlace(app, e.latlng, () => (list.length ? `<div class="pw-extra">${listHtml(list)}</div>` : '') + (act0 ? act0.html().replace(/<div class="ap-head">.*?<\/div>/s, '') : ''));
    return;
  }
  pinned = list.length ? { list, at: map.containerPointToLatLng(cp) } : null;
}

// ---- looks: as the map's Leaflet tooltips and popups (css/app.css), in a file of ours

function addStyle() {
  const s = document.createElement('style');
  s.textContent = `
.fork-tip { position: absolute; left: 0; top: 0; z-index: 650; pointer-events: none; max-width: 320px; padding: 7px 10px; background: var(--bg-2); color: var(--text); border: 1px solid var(--line); border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,.5); font: 12px var(--font); will-change: transform; }
.fork-tip[hidden] { display: none; }
.fork-tip b { display: block; margin-bottom: 2px; font-size: 13px; }
.fork-tip small { color: var(--muted); }
.fork-tip .hint { display: block; margin-top: 5px; font-style: italic; }
.fork-tip .more { display: block; margin-top: 3px; }
.fork-tip .runetext { margin-top: 6px; width: 280px; max-width: 72vw; white-space: pre-line; font-style: italic; line-height: 1.45; }
.fork-tip .act-pop { min-width: 230px; }
.fork-tip .ap-head b { margin-bottom: 0; }
.fork-tip-list { border-collapse: collapse; }
.fork-choose { display: flex; flex-direction: column; gap: 4px; min-width: 200px; }
.fork-choose .fc-head { color: var(--muted); font-size: 11px; }
.fork-choose button { display: block; text-align: left; padding: 5px 8px; border: 1px solid var(--line); border-radius: 5px; background: var(--bg-2); color: var(--text); cursor: pointer; font: inherit; }
.fork-choose button:hover { border-color: var(--accent, #6aa0ff); }
.fork-choose button b { display: block; font-size: 13px; }
.fork-choose button small { color: var(--muted); font-size: 11px; }
.place-pop .fork-tip-list td { max-width: 150px; }
.fork-tip-list td { padding: 1px 0; white-space: nowrap; max-width: 200px; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
.fork-tip-list td + td { padding-left: 14px; color: var(--muted); font-weight: 400; text-align: right; }
.fork-tip-list i { font-style: normal; color: var(--muted); font-weight: 400; }
.leaflet-container.fork-tips.marker-hover:not(.fork-tip-act):not(.measuring) { cursor: grab; }
.fork-tips .raid-area.leaflet-interactive, .fork-tips .raid-icon.leaflet-interactive { cursor: grab; }
`;
  document.head.append(s);
}
