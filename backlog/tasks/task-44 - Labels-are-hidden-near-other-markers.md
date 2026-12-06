---
id: TASK-44
title: Labels are hidden near other markers
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-18T08:27:00Z'
updated_date: '2026-12-05T23:59:36Z'
labels:
  - web
dependencies: []
references:
  - patches-tools/local-test/README.md
type: bug
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Labels go missing next to other markers, for every marker kind, not only vehicles where it was first seen. In a base on the test map, 3 beds show 1 label and 5 portals show 2. The user wants to read every marker's name without hovering.

Cause (web/js/layers/markercanvas.js): only the always-on kinds (spawn, boss altars, traders, mini-boss lairs) are labelled at every zoom. Every other label shows only from zoom 5, only for a marker not grouped with neighbours within 22 px (those get a count badge), and is tried in one spot only, centred under its icon (fits()), and is dropped when it would overlap a label already placed; hovering the icon shows it. Markers built a few metres apart overlap at every zoom, so zooming in does not bring their labels back.

Prototype two changes together, then the user decides after seeing them:
1. Try other spots before dropping a label: right, left and above the icon. The map looks the same where there is room.
2. One stacked label for a tight cluster: markers within a few pixels of each other share one label block under the cluster, one name per line, capped at about 4 lines plus "+N more".

Left for later if picking one marker out of a knot is still awkward: spreading a cluster apart on click, each marker with its own label and popup.

The local test server (patches-tools/local-test/) with the copied live world is where to build and show the prototype; the user's base is a good test case.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A prototype of both changes runs on the local test server, and the user has looked at it and decided what to keep, change or drop; the decision is recorded in the notes
- [ ] #2 In the user's base, every bed and portal name can be read without hovering
- [ ] #3 Where markers have room, the labels look as before
- [ ] #4 Moving and zooming the map does not make labels flicker or jump (labels are still chosen while the map is still)
- [ ] #5 PATCHES.md has an entry for this change: what changes for viewers, and how it differs from upstream
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Prototype for the user to look at (criterion 1).
1. web/js/patches/labels.js (ours) takes over the WebGL marker canvas's label pass, from one marked line in layers/markercanvas.js (MarkerGL.draw) and one import.
2. A label that doesn't fit under its icon tries right, left and above (clear of other icons too) before it is dropped.
3. Markers whose icons touch on screen share one stacked label, a name a line, same names counted, at most 4 lines with +N more.
4. Keep upstream's stability rules: decided while the map is still, labels only drop out during a glide or zoom, fades as before. Always-labelled kinds unchanged, pins never stacked.
5. Show it on the local test server in the user's base; the user decides what to keep. The 2D (non-WebGL) canvas and the zoomed-out count badges stay as upstream for the prototype.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Lead found while testing TASK-1, 2026-11-20 (not yet confirmed for vehicles). The marker canvas (web/js/layers/markercanvas.js) gives labels at every zoom only to the always-labelled kinds: spawn, boss altars, traders, mini-boss lairs (the always flag set in web/js/layers/markers.js). Every other marker, vehicles included, gets a label only from zoom 5 (LABEL_ZOOM), only if it is not grouped with neighbours within 22 px (GROUP_PX, the q.n === 1 checks), and only if its label does not overlap a label already placed (fits()). The always-labelled ones claim their space first. So near a cluster a vehicle loses its label to the collision check or to grouping, which matches the symptom. The same rule hides the Forge of Potential's label in the TASK-1 spoiler view: landmarks are not always-labelled, and many more altars and traders claim space first there. Consider both together when proposing the fix: vehicles, and possibly landmarks, as always-labelled, against the extra clutter that adds.

Prototype built (uncommitted): web/js/patches/labels.js, hooked from one marked line in layers/markercanvas.js (MarkerGL.draw) plus its import. ?labels=upstream in the page address shows upstream's labels, for comparing. Shown on the local test server with the live world pulled 2026-12-06. In the user's base at zoom 9, upstream labels 3 of 12 markers (Main base, Hildir, Mono's bed, plus the cart); the prototype shows every name but one bed ("Mono's bed +1"). At zoom 7-8 the whole base is one cluster, so the stack reads "Main base / Home / Plains 1 / +6 more" or, with less room, "Main base +9 more". A portal and a base with the same name stack as "Hildir ×2". Waiting for the user to look.

User, zoom 10: still one bed label of three. Beds a few metres apart don't touch on screen, so each had its own label and two found no room. Added: a label with no room anywhere joins its nearest neighbour's label (within 3 icon sizes) as a stack, and everything is placed again (up to 3 rounds). Now at zooms 9 and 10 every marker in the base is named or counted: "База / Caine's bed", "Mono's bed +1" (two lines had no room).

User saw labels flickering in and out while the map was still, in a busy area (copper, Sunken crypt and others near 2478,-121 at zoom 6.5). Likely cause: the prototype re-decided labels on every frame, and which labels kept their spot depended on which were showing, so fades fed back into the choice. Changed: decided once each time the map comes to rest, and held until it moves, the markers change, or Names or Marker size change. Not reproduced in headless Chrome (software or GPU, trails on, mouse moving), so not proven fixed; ?labels=nocache (testing only) brings back the old behaviour for the user to compare.

TASK-45 adds labels taller than one line (bosses' and big enemies' name, health and bar: a label canvas with w and h, patches/extra-markers.js). The prototype's rectOf and stack pictures assume 14 px labels (LINE): use the label's own h when rebasing the prototype onto patches.
<!-- SECTION:NOTES:END -->
