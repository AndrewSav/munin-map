// patches: the fork's Patches group in the left bar, between "3D map" and "Map key" (fork
// only, see PATCHES.md; it was called Settings until TASK-50). Each fork feature registers its
// rows here; ui.js calls buildSettings from one marked line. The group ends with a link to
// PATCHES.md, the list of everything the fork changes.

const makers = [];

// make(app) -> a row element, or null when the feature has nothing to offer on this server
export function addSetting(make) { makers.push(make); }

export function buildSettings(app, card) {
  const c = card('Patches');
  for (const make of makers) {
    try { const r = make(app); if (r) c.append(r); } catch (e) { console.warn('settings', e); }
  }
  c.append(patchesLink(app));
  return c;
}

// PATCHES.md as it is in the fork release the server runs (its tag, patches-3.4.1-3), so a viewer
// reads about what their server has; the patches branch for a build without a release stamp
// (version "3.4.1-dev"). Worked out when used: the config may not have come yet when the bar is built.
export function patchesUrl(config) {
  const repo = (config && config.repo_url) || 'https://github.com/AndrewSav/munin-map';
  const v = (config && config.version) || '';
  return `${repo}/blob/${/^\d+\.\d+\.\d+-\d+$/.test(v) ? 'patches-' + v : 'patches'}/PATCHES.md`;
}

function patchesLink(app) {
  const r = document.createElement('div');
  r.className = 'fork-patches-link';
  r.style.cssText = 'padding: 6px 2px 2px; font-size: 12px';
  r.innerHTML = '<a target="_blank" rel="noopener">Everything this fork changes</a>';
  const a = r.querySelector('a');
  const set = () => { a.href = patchesUrl(app.config); };
  set();
  for (const ev of ['mouseenter', 'focus', 'click']) a.addEventListener(ev, set);
  return r;
}

// A row in the left bar's style (ui.js .lrow), with a switch. Not ui.js's row(): that one
// remembers the switch and replays it on load, which each setting here does its own way.
export function settingRow(icon, label, desc, checked, onToggle) {
  const r = document.createElement('div');
  r.className = 'lrow';
  r.innerHTML = `<span class="lico">${icon}</span><span class="ltext"><b>${label}</b>${desc ? `<small>${desc}</small>` : ''}</span><label class="switch"><input type="checkbox"${checked ? ' checked' : ''}><i></i></label>`;
  r.querySelector('input').addEventListener('change', (e) => onToggle(e.target.checked, e.target));
  return r;
}

// drawn like ui.js's SVG() icons
export const settingIcon = (d) => `<svg viewBox="0 0 24 24" style="fill:none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
