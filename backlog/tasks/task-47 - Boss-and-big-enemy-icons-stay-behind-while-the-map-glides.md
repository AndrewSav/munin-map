---
id: TASK-47
title: Boss and big-enemy icons stay behind while the map glides
status: To Do
assignee: []
created_date: '2026-12-05T23:45:08Z'
labels:
  - web
dependencies:
  - TASK-43
references:
  - web/js/patches/creatures.js
  - web/js/smoothzoom.js
type: bug
ordinal: 51000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
When the map glides to a spot (a marker clicked in a list, the + / - buttons, a search result), the boss and big-enemy icons from TASK-43 stay where they were on the screen and jump to their places only when the glide ends. The same bug as TASK-35 had for ore.

Cause: the page's glide (smoothzoom.js glideTo) moves the view by calling map._move each frame, which shifts Leaflet's pixel origin rather than the map pane. Leaflet places a DOM marker again only on 'zoom' and 'viewreset', so at one zoom the creature markers (web/js/patches/creatures.js, plain L.marker) don't follow; endGlide updates every marker at the end, hence the jump. Upstream's own markers are drawn in the WebGL canvas, which the glide redraws every frame, so they don't have the problem.

This is the second fork layer with this bug (TASK-35 for ore, fixed again for good by TASK-46). The creatures are the only fork layer left built from Leaflet DOM layers. TASK-45 would remove the cause for them by drawing them in the marker canvas, but it waits on TASK-44, so this is the small fix now. Also leave something that stops a third fork layer from repeating it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 During a glide at one zoom and during a glide that also zooms, boss and big-enemy icons, their labels and health bars stay on their spots on the map in every frame
- [ ] #2 Their popups stay attached to the marker during a glide
- [ ] #3 Dragging, wheel zoom and following a player are unchanged
- [ ] #4 No noticeable extra frame time during a glide with many creatures shown
- [ ] #5 The fork's web code says how a new map layer must follow a glide (a note or a shared helper in web/js/patches/), so the bug isn't made a third time
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
