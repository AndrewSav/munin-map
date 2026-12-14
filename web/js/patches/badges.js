// patches: TASK-54. A Patches switch for upstream's count badges (fork only, see PATCHES.md).
//
// Zoomed out (below zoom 6), upstream draws markers with the same icon within 22 px of each other
// as one icon with a count (layers/markercanvas.js, MarkerGL.draw). With the switch off nothing is
// grouped at any zoom: every marker is drawn as its own icon, and no badge shows. markercanvas.js
// and patches/tooltip-mode.js read badges.on before they group.

import { addSetting, settingRow, settingIcon } from './patches-settings.js';

const KEY = 'munin-fork-badges';
let on = true;
try { on = localStorage.getItem(KEY) !== '0'; } catch { /* not kept: on */ }

export const badges = { get on() { return on; } };

addSetting((app) => settingRow(
  settingIcon('<rect x="3" y="9" width="11" height="11" rx="2"/><circle cx="16.5" cy="7.5" r="4.5"/><path d="M15.8 6.2l1-.8v4.4"/>'),
  'Count badges', 'Zoomed out, close markers of a kind as one icon with a count', on, (v) => {
    on = v;
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* this visit only */ }
    const cv = app.layers && app.layers.markers && app.layers.markers.canvas;
    if (cv && cv.draw) cv.draw();
  }));
