// patches: TASK-47. Keeps the fork's Leaflet DOM markers on their spots while the map glides.
//
// READ THIS before adding a map layer to the fork. The page's glide (smoothzoom.js glideTo: a marker
// clicked in a list, a search result, the + / - buttons) moves the view by calling map._move every
// frame, which shifts Leaflet's pixel origin and leaves the map pane where it is. Leaflet places
// DOM layers (L.Marker, popups, GridLayer tiles, image overlays) again only on 'zoom' and
// 'viewreset', so at one zoom they stay put on the screen and jump when the glide ends. This bug
// was made twice: ore (TASK-35) and bosses and big enemies (TASK-47).
// - Best: draw in the WebGL map canvas (layers/shapes.js ShapesCanvas), which the glide redraws
//   every frame; see OreGL in ore-layer.js (TASK-46) or upstream's layers/markercanvas.js.
// - DOM markers: register them here with followGlide(map, () => theMarkers). (No fork layer needs it
//   at the moment: the bosses and big enemies moved to the marker canvas in TASK-45.)
// - Items in the marker list (patches/extra-markers.js) are on the canvas, so they follow already.
// - Either way, test a glide (click a marker in the Markers list) before calling the layer done.

const lists = new WeakMap();   // map -> [function returning the markers]

export function followGlide(map, markers) {
  let fns = lists.get(map);
  if (!fns) {
    lists.set(map, (fns = []));
    map.on('move', () => {
      if (!map._gliding) return;   // a drag moves the pane itself, a zoom fires 'zoom': nothing to do
      for (const fn of fns) for (const mk of fn()) {
        mk.update();
        const p = mk.getPopup && mk.getPopup();
        if (p && p.isOpen()) p.update();
      }
    });
  }
  fns.push(markers);
}
