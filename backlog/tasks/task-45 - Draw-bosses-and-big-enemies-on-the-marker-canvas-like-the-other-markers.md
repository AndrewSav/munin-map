---
id: TASK-45
title: Draw bosses and big enemies on the marker canvas, like the other markers
status: To Do
assignee: []
created_date: '2026-12-05T22:58:20Z'
labels:
  - web
dependencies:
  - TASK-44
references:
  - web/js/patches/creatures.js
  - web/js/layers/markercanvas.js
  - web/js/patches/labels.js
ordinal: 49000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The boss and big-enemy markers from TASK-43 (web/js/patches/creatures.js) are separate Leaflet markers, while every other marker is painted on the map's WebGL marker canvas (web/js/layers/markercanvas.js, with the fork's label placement in web/js/patches/labels.js from TASK-44). So they do not follow the map's other markers, which the user noticed while zooming:
- their labels switch at zoom 4 (upstream's CSS rule for .mk .lbl), not zoom 5 like ordinary labels, and boss labels are not kept at every zoom as boss altars' are;
- labels pop on or off after a zoom ends (the zoom-lt-4 class is set on zoomend) instead of fading;
- no collision handling: a creature's label can lie on a portal's or bed's label, and the canvas labels don't avoid it;
- icons stay 36 px (bosses) or 28 px (big enemies) at every zoom and ignore the Marker size setting.

The user chose to draw them through the same marker canvas, so they get the same zoom rule, fading, collision handling, sizing and, if TASK-44 keeps it, stacking. Things the canvas does not do yet: a label with a second line for the health, and the bosses' health bar. Their position and health change every couple of seconds, which the canvas must take without labels flickering.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Bosses' and big enemies' labels appear and disappear at the same zoom and the same way (fading) as other markers of their kind: bosses' as boss altars', big enemies' as ordinary markers'
- [ ] #2 Their labels take part in the same collision handling as the other labels: none lies on another label
- [ ] #3 Their icons grow with zoom and follow the Marker size setting like the other icons
- [ ] #4 The label still shows the name, stars and health as x/y (z%), and bosses still have a health bar
- [ ] #5 Position and health updates every couple of seconds move and change them without labels flickering or jumping
- [ ] #6 Clicking one still opens its popup; the Bosses and Big enemies switches, their checklists and the Names switch work as before
- [ ] #7 PATCHES.md entry for bosses and big enemies is updated if what viewers see changes
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->
