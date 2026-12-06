// patches: TASK-45. Markers the fork adds to upstream's marker list (layers/markers.js drawList), so
// they are drawn on the marker canvas with the others: the same zoom rules, fades, label collisions,
// grouping, sizes, hover and click. A source is a function returning items in upstream's form
// ({x, z, icon, color, label, always, open(latlng)}, see markercanvas.js), plus:
// - icon: a canvas instead of an icon name: drawn as it is (it needs padShare, the share of its
//   width that is margin, as upstream's own icon pictures have). Give the same canvas every time
//   for the same look: it is put on the GPU once.
// - label: a canvas with w and h (CSS px) and a toString() giving its text, instead of a string:
//   the label's picture as it is, taking w x h in the collisions.
// - _key: what the label is tracked by between rebuilds, so a label whose text changes doesn't
//   fade out and in again.

const sources = new Set();

export function addMarkerSource(fn) { sources.add(fn); }

// the items of every source, for drawList
export function extraMarkers() {
  const out = [];
  for (const fn of sources) { try { out.push(...fn()); } catch (e) { console.warn('fork markers', e); } }
  return out;
}

// a source's items changed: the list is rebuilt and drawn again
export function markersChanged() {
  const m = window.app && window.app.layers && window.app.layers.markers;
  if (!m) return;
  m.list = null;
  m.canvas.draw();
}

// a label or icon picture no longer used: its GPU texture goes too (the marker canvas keeps one per
// picture and has no way to know when one is done with)
export function dropPicture(cv) {
  const gl = window.app && window.app.layers && window.app.layers.markers && window.app.layers.markers.canvas.gl;
  const t = gl && gl.tex && gl.tex.get(cv);
  if (t && gl.sc) { gl.sc.gl.deleteTexture(t); gl.tex.delete(cv); }
}
