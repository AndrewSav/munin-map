---
id: TASK-46
title: Ore is drawn over map markers and their labels
status: Done
assignee:
  - '@claude'
created_date: '2026-12-05T23:27:50Z'
updated_date: '2026-12-05T23:42:13Z'
labels:
  - web
dependencies: []
references:
  - web/js/patches/ore-layer.js
  - web/js/layers/shapes.js
  - web/js/layers/activity.js
type: bug
ordinal: 50000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
On the WebGL map the fork's ore layer (web/js/patches/ore-layer.js, from TASK-4.4) is drawn on top of every map marker and label: an ore dot or shape hides the text of a portal, bed or base label next to it, and the icons too. The user noticed it while looking at the TASK-44 label prototype; it happens with upstream's labels as well.

Cause: the layer has its own Leaflet pane, forkOrePane, at z-index 250, on the assumption (its comment says so) that the markers sit above it. They don't: upstream draws the ground, the fog, the markers and their labels in one WebGL canvas in shapesPane (z-index 245; layers/shapes.js ShapesCanvas, layers/markercanvas.js MarkerGL). So anything in a pane above 245 covers all of them. Upstream's own ore dots (vegpack.js) are drawn inside that canvas, under the markers.

Upstream already shows a 2D picture inside that canvas at a chosen depth: the activity layer (layers/activity.js) hands its canvas over as a texture with a draw order.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 On the WebGL map, ore (real and predicted, both styles) is drawn under every map marker icon and label
- [x] #2 Ore still draws over the ground and the vegetation as it does now, and looks the same in both styles at every zoom
- [x] #3 Ore still lines up with the map while dragging, gliding and zooming (TASK-35 must not come back)
- [x] #4 The Ore row's switch, checklist, style and Predicted ore choices work as before
- [x] #5 No noticeable extra frame time while panning and zooming with ore on
- [x] #6 PATCHES.md's predicted ore entry is updated if it describes how the layer is drawn
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Keep the ore layer's tile drawing; hide its Leaflet pane and draw each tile as a texture in the WebGL map canvas (ShapesCanvas) at order 8.95, under the fog (9) and the markers (11), as upstream's activity zones do. Re-upload a tile when it is redrawn; drop its texture when Leaflet unloads it. The TASK-35 move workaround goes: tiles are placed from world coordinates every frame.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Tested in headless Chrome on the local test server (live world of 2026-12-06): at the user's base, ore dots and shapes now sit behind the table-pin and portal icons and their labels, in both styles. After a glide of 600 m the view matches the same view loaded directly pixel for pixel (TASK-35 stays fixed). Unticking muddy scrap in the Ore checklist redraws (1375 pixels change). Timing while zooming and panning: the ore's draw averaged 0.1 ms (max 0.9 ms, a tile upload) per canvas redraw, under a tenth of the canvas's own time. Both ore endpoints send only explored ground (or everything with Spoilers on, where there is no fog), so nothing is lost under the fog.

PATCHES.md left unchanged at the user's word: ore under markers is how upstream has it, so not a difference worth calling out; the fix is in release-notes.md.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The fork's ore layer (TASK-4.4) had its own pane at z-index 250, above the WebGL canvas (245) where upstream draws markers and labels, so ore covered them. Its tiles are now drawn inside that canvas as textures at order 8.95: over the ground, buildings and contour lines, under the fog, markers and labels. Drawing and the Ore row are unchanged; the TASK-35 glide workaround is gone, since tiles are placed from world coordinates every frame. Verified in headless Chrome (see notes). Release notes updated; linked from the predicted ore entry in PATCHES.md, whose text is unchanged (ore under markers is upstream's behaviour).
<!-- SECTION:FINAL_SUMMARY:END -->
