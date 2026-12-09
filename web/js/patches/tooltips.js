// patches: TASK-49.1. The switch for the fork's tooltip mode (fork only, see PATCHES.md): a
// "Tooltips" row in the Patches group, off by default and kept in this browser.
//
// Off: the map's tooltips and popups are upstream's, and nothing else of the mode is loaded.
// On: patches/tooltip-mode.js is loaded and takes over hover and click on the map. Flipping the
// switch reloads the page (it comes back at the same view), so the mode never has to hand the
// map back to upstream's handlers half way.
//
// The hooks in upstream files read `tips`:
// - on: app.js leaves out the building piece tooltip
// - click(e): layers/markercanvas.js hands it a click on the map instead of opening a marker's popup

import { addSetting, settingRow, settingIcon } from './patches-settings.js';

const KEY = 'munin-fork-tooltips';
let on = false;
try { on = localStorage.getItem(KEY) === '1'; } catch { /* not kept: off */ }

export const tips = { on, click: null };

addSetting((app) => {
  if (on) import('./tooltip-mode.js').then((m) => m.start(app, tips)).catch((e) => console.warn('tooltip mode', e));
  return settingRow(
    settingIcon('<path d="M4 5h16v10H13l-4 4v-4H4z"/><path d="M8 9h8M8 12h5"/>'),
    'Tooltips', 'Hover for what a marker is (reloads)', on, (v, input) => {
      try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { input.checked = on; return; }   // nothing kept: nothing to reload into
      location.reload();
    });
});
