---
id: TASK-44
title: Labels are hidden near other markers
status: In Progress
assignee:
  - '@claude'
created_date: '2026-11-18T08:27:00Z'
updated_date: '2026-12-09T19:52:16Z'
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

The local server (patches-tools/local-test/) with the copied world is where to build and show the prototype; a player's base is a good test case.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A prototype of both changes runs on the local server, and the user has looked at it and decided what to keep, change or drop; the decision is recorded in the notes
- [ ] #2 In a player's base, every bed and portal name can be read without hovering
- [ ] #3 Where markers have room, the labels look as before
- [ ] #4 Moving and zooming the map does not make labels flicker or jump (labels are still chosen while the map is still)
- [ ] #5 PATCHES.md has an entry for this change: what changes for viewers, and how it differs from upstream
- [ ] #6 With the tooltip mode on (TASK-49.1), hovering a label that stands for several markers lists them: the label code fills the tips.labelAreas hook in patches/tooltip-mode.js
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Prototype for the user to look at (criterion 1).
1. web/js/patches/labels.js (ours) takes over the WebGL marker canvas's label pass, from one marked line in layers/markercanvas.js (MarkerGL.draw) and one import.
2. A label that doesn't fit under its icon tries right, left and above (clear of other icons too) before it is dropped.
3. Markers whose icons touch on screen share one stacked label, a name a line, same names counted, at most 4 lines with +N more.
4. Keep upstream's stability rules: decided while the map is still, labels only drop out during a glide or zoom, fades as before. Always-labelled kinds unchanged, pins never stacked.
5. Show it on the local server in a player's base; the user decides what to keep. The 2D (non-WebGL) canvas and the zoomed-out count badges stay as upstream for the prototype.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Lead found while testing TASK-1, 2026-11-20 (not yet confirmed for vehicles). The marker canvas (web/js/layers/markercanvas.js) gives labels at every zoom only to the always-labelled kinds: spawn, boss altars, traders, mini-boss lairs (the always flag set in web/js/layers/markers.js). Every other marker, vehicles included, gets a label only from zoom 5 (LABEL_ZOOM), only if it is not grouped with neighbours within 22 px (GROUP_PX, the q.n === 1 checks), and only if its label does not overlap a label already placed (fits()). The always-labelled ones claim their space first. So near a cluster a vehicle loses its label to the collision check or to grouping, which matches the symptom. The same rule hides the Forge of Potential's label in the TASK-1 spoiler view: landmarks are not always-labelled, and many more altars and traders claim space first there. Consider both together when proposing the fix: vehicles, and possibly landmarks, as always-labelled, against the extra clutter that adds.

Prototype built (uncommitted): web/js/patches/labels.js, hooked from one marked line in layers/markercanvas.js (MarkerGL.draw) plus its import. ?labels=upstream in the page address shows upstream's labels, for comparing. Shown on the local server with the server's world pulled 2026-12-06. In a player's base at zoom 9, upstream labels 3 of 12 markers (Base A, Hildir, Player C's bed, plus the cart); the prototype shows every name but one bed ("Player C's bed +1"). At zoom 7-8 the whole base is one cluster, so the stack reads "Base A / Portal 1 / Portal 2 / +6 more" or, with less room, "Base A +9 more". A portal and a base with the same name stack as "Hildir ×2". Waiting for the user to look.

User, zoom 10: still one bed label of three. Beds a few metres apart don't touch on screen, so each had its own label and two found no room. Added: a label with no room anywhere joins its nearest neighbour's label (within 3 icon sizes) as a stack, and everything is placed again (up to 3 rounds). Now at zooms 9 and 10 every marker in the base is named or counted: "Base B / Player A's bed", "Player C's bed +1" (two lines had no room).

User saw labels flickering in and out while the map was still, in a busy area (copper, Sunken crypt and others near 2478,-121 at zoom 6.5). Likely cause: the prototype re-decided labels on every frame, and which labels kept their spot depended on which were showing, so fades fed back into the choice. Changed: decided once each time the map comes to rest, and held until it moves, the markers change, or Names or Marker size change. Not reproduced in headless Chrome (software or GPU, trails on, mouse moving), so not proven fixed; ?labels=nocache (testing only) brings back the old behaviour for the user to compare.

TASK-45 adds labels taller than one line (bosses' and big enemies' name, health and bar: a label canvas with w and h, patches/extra-markers.js). The prototype's rectOf and stack pictures assume 14 px labels (LINE): use the label's own h when rebasing the prototype onto patches.

User feedback (2026-12-06): a stack's first name could belong to an icon on the far side of the stack from its label ("Troll cave +8 more" ~90 px from its troll cave). The user wants no labels hidden (the +N accounting stays) and the name shown first to be the icon nearest the label. Changed: a stack's lines are listed nearest-first from the point where its label touches the stack's box, per spot. Checked near 2430,139 with every set on: the first name was the nearest icon in 52 of 55 stacks at zoom 5.5, 79/83 at 6, 59/65 at 6.5, the rest within a few px (box edges vs icon centres); the first-named icon was at most 41 px from its label.

Pulsing label (user, a runestone between a bear and a troll, ~2 s on / 2 s off): every creature update (2 s) rebuilds the marker list, and the prototype re-decided on any new list; the re-decision depends on which labels show, so a contested label alternated. Now re-decided only when what is on screen changes (each marker's key, label text, pixel spot, group count; a hash). At the runestone (3074,-188, every set on): 6 label changes in 12 s at zoom 6 before, 0 after (0 at 6.5 and 7 too). A creature that really moves still triggers a re-decision. Base cluster (user: no base labels, no +8): with beds and table pins on, its 16 markers are one stack named nearest-first, 'iron / <a pin's name> / Cart / +10 more' at zoom 6 and '<a pin's name> +9' at 6.5-7 (one line fits): counted, but named after an ore dot or a cart, and the one-line form is easy to miss.

User (zoom 10, base): 2 of 3 beds unnamed ('Player C's bed +1'). Two causes: markers whose icons touched were stacked before trying their own labels, and each merge round placed everything again, so bigger stacks pushed more labels out (a cascade; at zoom 10 only Home and Player A's bed lacked room at first). Changed: every marker starts on its own; a label with no room joins the nearest label within 3 icons that can grow into a stack holding it, the others staying put; only what still has nowhere to go falls back to the old rounds. Base at zoom 10: Player C's and Player B's beds own labels, Player A's bed named in 'Base B / Player A's bed / Hildir'; at zoom 8 the base reads as three stacks with every name shown. Runestone still steady (0 changes in 12 s at 6, 6.5, 7).

Decided (user, 2026-12-06): a stack's first name stays the nearest icon, whatever its kind; ranking portals or bases first was declined ("Base +10" next to a copper deposit would be confusing).

Names that can't get a label without overlap in pathological spots: the user doesn't want overlapping labels even at the highest zoom, and sees the answer in the tooltip redesign (TASK-49), not here.

2026-12-10 (user): still to be done. Even at the highest zoom not every label shows, and the prototype never converged with upstream's tooltips and popups around it. The tooltip mode (TASK-49.1) is now there: hovering an icon names it, and markers at one spot are listed in one tooltip with counts, so it remains to be seen what the labels need to do with it on. Judge the prototype again with Tooltips on before going further. The criterion for hovering a stacked label came here from TASK-49.1; the mode already lists whatever `tips.labelAreas()` returns (areas in container pixels, each with its marker items).
<!-- SECTION:NOTES:END -->
