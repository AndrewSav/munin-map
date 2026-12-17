// patches: TASK-55. Subcategories for marker layers (fork only, see PATCHES.md).
//
// A marker layer that mixes several kinds (Dungeons: Burial chambers, Troll caves...) gets an arrow
// in the left bar, as the vegetation groups have, opening a list of its kinds: each with its count,
// a checkbox to show or hide it on its own, and its name to go to the next one of that kind. A
// marker's kind is its name as the server gives it. Hidden kinds are kept in this browser.
//
// layers/markers.js (drawList) asks kindShown for each marker, and ui.js appends kindRows after
// each marker layer's row, from one marked line each.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// the layers that get subcategories (agreed in TASK-55)
const SETS = new Set(['bosses', 'minibosses', 'dungeons', 'landmarks', 'camps', 'traders', 'runestones', 'vegvisirs', 'vehicles']);
const KEY = 'munin-fork-marker-kinds';

const kindOf = (m) => String(m.label ?? '');

// set id -> the kinds hidden in it
const hidden = new Map();
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  for (const [id, ks] of Object.entries(saved)) if (Array.isArray(ks)) hidden.set(id, new Set(ks.map(String)));
} catch { /* none */ }
const save = () => {
  const o = {};
  for (const [id, ks] of hidden) if (ks.size) o[id] = [...ks];
  try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* this visit only */ }
};

// whether a marker of this set is drawn, as far as its kind goes
export function kindShown(setId, m) {
  const h = hidden.get(setId);
  return !h || !h.size || !h.has(kindOf(m));
}

let styled = false;
function style() {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  // a row with a switch and no arrow keeps the arrow's room, so the switches line up down the
  // whole side panel (rows with an arrow pushed theirs left; user, 2026-12-17)
  s.textContent = `#panel-layers .lrow:has(.switch):not(:has(.lmore))::after { content: ''; flex: none; width: 20px; }
.vkinds.fork-kinds { grid-template-columns: 1fr; }
.fork-kinds .vkind .kname { cursor: pointer; flex: 1; min-width: 0; }
.fork-kinds .vkind .kname:hover { text-decoration: underline; }
.fork-kinds .vkind .lcount { margin-left: 0; flex: none; }`;
  document.head.append(s);
}

// set id -> the marker of each kind the name's clicks last went to
const at = new Map();
// the layers whose list is open (the rows are remade when the markers change)
const open = new Set();

// the rows to put after a marker layer's row r: an arrow on r, and under it the layer's kinds
export function kindRows(app, r, set) {
  if (!SETS.has(set.id)) return [];
  const ms = set.markers || [];
  const counts = new Map();
  for (const m of ms) { const k = kindOf(m); counts.set(k, (counts.get(k) || 0) + 1); }
  if (counts.size < 2) return [];   // one kind: nothing to choose
  const sw = r.querySelector('input');
  const list = document.createElement('div');
  list.className = 'vkinds fork-kinds' + (sw && !sw.checked ? ' off' : '');
  list.hidden = !open.has(set.id);
  if (sw) sw.addEventListener('change', () => list.classList.toggle('off', !sw.checked));
  const more = document.createElement('button');
  more.className = 'lmore'; more.type = 'button'; more.title = 'Choose which';
  more.setAttribute('aria-expanded', String(!list.hidden));
  more.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
  more.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation();
    list.hidden = !list.hidden;
    if (list.hidden) open.delete(set.id); else open.add(set.id);
    more.setAttribute('aria-expanded', String(!list.hidden));
  });
  r.append(more);
  const redraw = () => { const L = app.layers.markers; L.list = null; L.canvas.draw(); };
  const h = hidden.get(set.id) || new Set();
  hidden.set(set.id, h);
  for (const [k, n] of [...counts].sort((a, b) => a[0].localeCompare(b[0]))) {
    const row = document.createElement('div');
    row.className = 'vkind';
    row.innerHTML = `<input type="checkbox"${h.has(k) ? '' : ' checked'}><span class="kname" title="${escape(k)}: go to the next one">${escape(k.replace(/^Vegvisir: /, ''))}</span><span class="lcount">${n}</span>`;
    const box = row.querySelector('input');
    box.addEventListener('change', () => { if (box.checked) h.delete(k); else h.add(k); save(); redraw(); });
    row.querySelector('.kname').addEventListener('click', () => {
      const of = ms.filter((m) => kindOf(m) === k);
      if (!of.length) return;
      if (sw && !sw.checked) { sw.checked = true; sw.dispatchEvent(new Event('change')); }
      if (!box.checked) { box.checked = true; box.dispatchEvent(new Event('change')); }
      const key = `${set.id}|${k}`, i = ((at.get(key) ?? -1) + 1) % of.length;
      at.set(key, i);
      app.goTo(of[i].x, of[i].z, Math.max(app.map.getZoom(), 6));
    });
    list.append(row);
  }
  return [list];
}

style();
