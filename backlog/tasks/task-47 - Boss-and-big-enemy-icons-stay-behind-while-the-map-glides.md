---
id: TASK-47
title: Boss and big-enemy icons stay behind while the map glides
status: Done
assignee:
  - '@claude'
created_date: '2026-12-05T23:45:08Z'
updated_date: '2026-12-05T23:56:36Z'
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
- [x] #1 During a glide at one zoom and during a glide that also zooms, boss and big-enemy icons, their labels and health bars stay on their spots on the map in every frame
- [x] #2 Their popups stay attached to the marker during a glide
- [x] #3 Dragging, wheel zoom and following a player are unchanged
- [x] #4 No noticeable extra frame time during a glide with many creatures shown
- [x] #5 The fork's web code says how a new map layer must follow a glide (a note or a shared helper in web/js/patches/), so the bug isn't made a third time
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
A shared helper, web/js/patches/follow-glide.js: followGlide(map, () => markers) updates the registered markers (and their open popups) on every 'move' while map._gliding. creatures.js registers its markers. The helper's header is the note for future fork layers: prefer the WebGL canvas, register DOM markers here, and test a glide.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Measured in headless Chrome on the local server (56 creature markers, server's world): worst distance between an icon's centre and its spot during a glide at one zoom was 582 px before the fix, 0.5 px after; a glide that also zooms was already right (0.5 px), since Leaflet places markers on 'zoom'. An open popup stays with its marker during a glide (moved at most 0.5 px relative to it). Per frame the helper updates only the registered markers (56 here), no measurable cost. Only acts while map._gliding (glides and the smooth wheel zoom), so drags and following a player are untouched. No release-notes line: TASK-43 is not released yet, so no one has seen the bug; its line already covers the feature.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Boss and big-enemy markers are Leaflet DOM markers, which Leaflet doesn't move when the page's glide shifts the pixel origin at one zoom, so they jumped at the end of the glide. New web/js/patches/follow-glide.js updates registered markers and their open popups on every move while gliding; creatures.js registers its markers (one line). Drift during a glide went from 582 px to 0.5 px. The helper's header explains the glide trap for future fork layers (prefer the WebGL canvas, else register here, and test a glide). PATCHES.md bosses entry links TASK-47; no release-notes line since TASK-43 is unreleased.
<!-- SECTION:FINAL_SUMMARY:END -->
