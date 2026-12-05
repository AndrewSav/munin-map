---
id: TASK-46
title: Ore is drawn over map markers and their labels
status: To Do
assignee: []
created_date: '2026-12-05T23:27:50Z'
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
- [ ] #1 On the WebGL map, ore (real and predicted, both styles) is drawn under every map marker icon and label
- [ ] #2 Ore still draws over the ground and the vegetation as it does now, and looks the same in both styles at every zoom
- [ ] #3 Ore still lines up with the map while dragging, gliding and zooming (TASK-35 must not come back)
- [ ] #4 The Ore row's switch, checklist, style and Predicted ore choices work as before
- [ ] #5 No noticeable extra frame time while panning and zooming with ore on
- [ ] #6 PATCHES.md's predicted ore entry is updated if it describes how the layer is drawn
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
