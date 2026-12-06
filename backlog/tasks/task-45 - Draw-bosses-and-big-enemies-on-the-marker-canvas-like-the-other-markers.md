---
id: TASK-45
title: Draw bosses and big enemies on the marker canvas, like the other markers
status: Done
assignee:
  - '@claude'
created_date: '2026-12-05T22:58:20Z'
updated_date: '2026-12-06T00:04:55Z'
labels:
  - web
dependencies:
  - TASK-43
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
- [x] #1 Bosses' and big enemies' labels appear and disappear at the same zoom and the same way (fading) as other markers of their kind: bosses' as boss altars', big enemies' as ordinary markers'
- [x] #2 Their labels take part in the same collision handling as the other labels: none lies on another label
- [x] #3 Their icons grow with zoom and follow the Marker size setting like the other icons
- [x] #4 The label still shows the name, stars and health as x/y (z%), and bosses still have a health bar
- [x] #5 Position and health updates every couple of seconds move and change them without labels flickering or jumping
- [x] #6 Clicking one still opens its popup; the Bosses and Big enemies switches, their checklists and the Names switch work as before
- [x] #7 PATCHES.md entry for bosses and big enemies is updated if what viewers see changes
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Creatures become items in upstream's marker list: a fork registry (patches/extra-markers.js) whose items drawList appends (one marked line plus its import). Three one-line hooks in markercanvas.js let an item's icon be a ready canvas and its label a ready canvas (w, h, toString), and fits() uses the label's h. creatures.js draws the trophy-on-a-pale-disc icon (one canvas per trophy) and a label picture with name, health and the bosses' bar, remade only when it changes (old texture deleted); bosses are always-labelled like altars; _key keeps one label per creature across rebuilds. Popups are L.popup kept on the creature while open.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Dependency on TASK-44 dropped (2026-12-06, user asked why it was there): TASK-45 works with upstream's label rules and TASK-44's placement takes the creatures along if kept. Built on patches.

Tested in headless Chrome on the local server (56 big enemies; a hurt two-star Bonemass and a hurt troll added to the page's data by the test browser, since no boss was alive): boss named at zooms 3-9 with its bar, big enemies named from zoom 5, the troll's label gave way to the boss's where they overlapped at zoom 7. With the boss moving and healing every poll its label's fade stayed at 1 for 9 s (523 frames). Clicking it opened its popup; 4.5 s later the popup had moved with it and showed the new health. With Names off no creature label showed. Glides: the icons are in the canvas, so they follow (TASK-47's helper now has no users; its note stays). Icon atlas: upstream's has 64 slots; this world needs 34 upstream pictures with every set on, and each living creature type adds one (up to 28), so a late-game world with dots style on could run out; an icon that finds no slot is not drawn (its label still is). Not changed here.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Bosses and big enemies are now items in upstream's marker list, drawn on the marker canvas: same label zoom and fades as other markers (bosses always named, like altars), shared collisions and grouping, sizes from zoom and Marker size, and they follow glides. New web/js/patches/extra-markers.js lets fork code add items; upstream edits: two marked lines in layers/markers.js and five in layers/markercanvas.js (an item may bring its own icon and label pictures and a taller label). creatures.js draws the trophy icon and a two-line label with the bosses' bar, remade only on change. Verified in headless Chrome (see notes). PATCHES.md entry updated; no release-notes line, since TASK-43 is unreleased. Known limit: upstream's 64-slot icon atlas (see notes).
<!-- SECTION:FINAL_SUMMARY:END -->
