// patches: TASK-49.3. Part of the tooltip mode (patches/tooltip-mode.js): the activity of the 64 m
// square under the pointer, shown while Ctrl is held, for the Activity layers that are on (Trails,
// Time spent, Deaths, New building, Lag hotspots). Upstream opens this as a popup on a click on
// the map (layers/activity.js onClick, which checks tips.on and stands down); the sections are
// still built by its own methods, so the tooltip says what the popup says.
//
// A square's time spent and deaths are asked of the server (data/activity/zone.json). So that a
// sweep with Ctrl held doesn't ask for every square crossed: a square is fetched only once the
// pointer has rested on it, one at a time, and the answer is kept for a minute.

import { getJSON } from '../net.js';
import { toLatLng } from '../crs.js';
import { escape } from '../layers/markers.js';
import { tips } from './tooltips.js';

const CELL = 64;            // as layers/activity.js
const REST = 200;           // ms on the same square before the server is asked
const KEEP = 60000;         // ms an answer is good for
const HINT = 'Hold Ctrl over a square for more info';

const zones = new Map();    // "zx,zz" -> {at, d (the answer), failed, pending}
let waitKey = '', waitSince = 0, busy = false;

function zone(key, zx, zz, now, onLoad) {
  let c = zones.get(key);
  if (c && !c.pending && now - c.at > KEEP) { zones.delete(key); c = null; }
  if (c) return c;
  if (key !== waitKey) { waitKey = key; waitSince = now; }
  if (busy || now - waitSince < REST) return null;
  if (zones.size > 400) zones.clear();
  c = { pending: true };
  zones.set(key, c);
  busy = true;
  getJSON(`data/activity/zone.json?zx=${zx}&zz=${zz}`)
    .then((d) => { c.d = d; }, () => { c.failed = true; })
    .then(() => { c.pending = false; c.at = performance.now(); busy = false; if (onLoad) onLoad(); });
  return c;
}

// The activity at a container point (w: the same spot in world metres), as a thing for the
// tooltip, or null where the layers that are on have nothing. rest: false asks the server at once
// (a tap). onLoad: called when an answer comes in.
export function activityAt(app, cp, w, opts = {}) {
  const A = app.layers.activity;
  if (!A || !A.on) return null;
  const zx = Math.floor((w.x + 32) / CELL), zz = Math.floor((w.z + 32) / CELL), key = zx + ',' + zz;
  const has = (list) => !!list && list.some((c) => c[0] === zx && c[1] === zz);
  const tr = A.on.trails && A.activity ? A.trailAt(cp) : null;
  const wantHeat = (A.on.heat && has(A.activity?.heat)) || (A.on.deaths && has(A.activity?.deaths));
  const hot = A.on.hotspots && A.hotByZone?.get(key), built = A.on.building && A.buildByZone?.get(key);
  if (!tr && !wantHeat && !hot && !built) return null;
  if (opts.rest === false) { waitKey = key; waitSince = -1e9; }
  const zoneShown = wantHeat || hot || built;
  return {
    d: 0, follow: true, wide: true, name: 'Activity', kind: key,
    html: () => {
      const parts = [];
      if (tr) parts.push(A.trailHtml(tr));
      if (wantHeat) {
        const c = zone(key, zx, zz, performance.now(), opts.onLoad);
        if (c && c.d) parts.push(A.heatHtml(c.d));
        else if (!c || c.pending) parts.push('<div class="ap-sec"><small class="ap-note">Time spent and deaths: loading…</small></div>');
      }
      if (hot) parts.push(A.hotHtml(hot));
      if (built) parts.push(A.buildHtml(built));
      if (!parts.length) return '';
      const base = zoneShown && A.nearestBase(zx * CELL, zz * CELL);
      const head = zoneShown ? `<div class="ap-head"><b>${base ? escape(base) : 'This square'}</b><small>64 m square around ${zx * CELL}, ${zz * CELL}</small></div>` : '';
      return `<div class="act-pop">${head}${parts.join('')}</div>`;
    },
    pos: () => toLatLng(zx * CELL, zz * CELL),
  };
}

// ui.js hands over the Layers panel's Activity card: in the tooltip mode its rows no longer say
// "click", and a line says how to ask
export function forkActivityCard(card) {
  if (!tips.on) return;
  for (const s of card.querySelectorAll('.ltext small')) {
    if (s.textContent === 'Click a square for who and how long') s.textContent = 'Where players spend their time';
    else if (s.textContent === 'Busy areas: click one for why') s.textContent = 'Busy areas that cost frame rate';
  }
  const note = document.createElement('small');
  note.className = 'act-note fork-act-hint';
  note.textContent = matchMedia('(hover: none)').matches ? 'Tap a square for more info' : HINT;   // (there it is in the place window)
  note.style.cssText = 'display:block;margin:6px 2px 0';
  card.append(note);
}
