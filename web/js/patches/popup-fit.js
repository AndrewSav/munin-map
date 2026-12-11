// patches: TASK-53. Popups that pan into view stay clear of the bars (fork only, see PATCHES.md).
//
// Leaflet pans the map to fit an opening popup (autoPan) inside the map's rectangle, but the map runs
// under the top bar and the side panel, so a popup could stop with its top or its side under them.
// Here every popup that has no margins of its own pans to fit the area app.visibleArea() leaves
// (the place window, patches/place-window.js, sets its own), and a popup taller than that area gets
// a maxHeight, so Leaflet scrolls its content instead of letting the bottom run off the screen.
// Popups with autoPan off (a portal's other end, a creature) still don't pan.
const PAD = 8;        // px kept clear of the bars and the screen's edges
const ROOM = 40;      // px above a popup's content for its tip, its offset and its own padding

function area(map) {
  const app = window.app;
  if (!app || !app.visibleArea || app.map !== map) return null;
  return app.visibleArea();
}

const P = L.Popup.prototype;
const pan = P._adjustPan, layout = P._updateLayout;

P._adjustPan = function () {
  const a = this._map && area(this._map);
  if (a && !this._forkOwnPad) {
    if (this._forkOwnPad === undefined) this._forkOwnPad = !!(this.options.autoPanPaddingTopLeft || this.options.autoPanPaddingBottomRight);
    if (!this._forkOwnPad) {
      const size = this._map.getSize();
      this.options.autoPanPaddingTopLeft = [a.left + PAD, a.top + PAD];
      this.options.autoPanPaddingBottomRight = [size.x - a.right + PAD, size.y - a.bottom + PAD];
    }
  }
  return pan.apply(this, arguments);
};

P._updateLayout = function () {
  const a = this._map && area(this._map);
  if (a) {
    if (this._forkOwnMax === undefined) this._forkOwnMax = !!this.options.maxHeight;
    if (!this._forkOwnMax) this.options.maxHeight = Math.max(120, a.bottom - a.top - 2 * PAD - ROOM);
  }
  return layout.apply(this, arguments);
};

// A popup whose content grows after it opens (the pin form's claim block, patches/claims.js, comes
// in once it has loaded) is laid out, placed and panned again: Leaflet pans only when it opens
// (and on update(), which some callers don't make).
const watch = new WeakMap();
function refit(popup) {
  if (!popup._map || !popup._container) return;
  popup._updateLayout(); popup._updatePosition(); popup._adjustPan();
}
L.Map.addInitHook(function () {
  this.on('popupopen', (e) => {
    const pp = e.popup, node = pp._contentNode;
    if (!node || watch.has(pp) || typeof ResizeObserver === 'undefined') return;
    let h = node.offsetHeight, w = node.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (node.offsetHeight === h && node.offsetWidth === w) return;
      h = node.offsetHeight; w = node.offsetWidth;
      refit(pp);
    });
    ro.observe(node.firstElementChild || node);
    watch.set(pp, ro);
  });
  this.on('popupclose', (e) => { const ro = watch.get(e.popup); if (ro) { ro.disconnect(); watch.delete(e.popup); } });
});
