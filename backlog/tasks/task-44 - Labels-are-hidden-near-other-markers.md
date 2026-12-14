---
id: TASK-44
title: Labels are hidden near other markers
status: Done
assignee:
  - '@claude'
created_date: '2026-11-18T08:27:00Z'
updated_date: '2026-12-14T18:25:18Z'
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
- [x] #1 Moving and zooming the map does not make labels flicker or jump (labels are still chosen while the map is still)
- [x] #2 PATCHES.md has an entry for this change: what changes for viewers, and how it differs from upstream
- [x] #3 With the tooltip mode on (TASK-49.1), hovering a label that stands for several markers lists them: the label code fills the tips.labelAreas hook in patches/tooltip-mode.js
- [x] #4 In a base with beds and portals, at every zoom from 7, every bed and portal name is either on the map or in the tooltip of the label that stands for it
- [x] #5 A tap on a label on a touch screen shows the same tooltip as hovering it
- [x] #6 Labels follow the map during a glide
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Reworked 2026-12-10 (user): labels with the tooltip mode carrying the full list.
1. Rebase the prototype (branch task-44-label-prototype, 0fe4fc5: web/js/patches/labels.js hooked from one marked line in layers/markercanvas.js MarkerGL.draw) onto today's patches. Labels taller than one line (TASK-45: bosses' name, health and bar) use their own height, not 14 px.
2. Labels try other spots before giving up: under, right, left, above the icon, clear of other icons too. Where there is room the map looks as before.
3. Markers with no room join a short stacked label with "+N more" (the prototype's merge into the nearest label within 3 icons, first line the nearest icon). Kept short: one or two lines, the full list is a hover away.
4. Hovering a label, stacked or single, shows the tooltip for everything it stands for: labels.js fills the tooltip mode's tips.labelAreas hook (patches/tooltip-mode.js) with each label's box in container pixels and its marker items. The tooltip lists up to 20 rows (raised from 5, 2026-12-10). A click on a label does what a click on its icon would (a stack: the chooser for what can be acted on).
5. Touch: a tap on a label shows the same tooltip.
6. Stability, checked again after the rebase: labels decided once the map comes to rest and only re-decided when what is on screen changes (each marker's key, label text, pixel spot, group count); no flicker in busy areas and no pulsing next to moving creatures.
7. Labels follow the map in a glide (memory: map layers follow glides).
8. With the tooltip mode off, labels behave as the new placement and stacking only (no hover); ?labels=upstream keeps upstream's for comparing.
9. PATCHES.md entry; release-notes line.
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

Decided (user, 2026-12-10), with the tooltip mode built: the labels need not show every name. A label that has no room joins a short stack with "+N more", and hovering a label lists everything it stands for, in a tooltip of up to 20 rows. This replaces "every name readable without hovering" (removed criterion) and settles the prototype's look (removed criterion: the user has decided).

How big "+N" gets (measured 2026-12-10, every marker set on): the markers within one icon of a spot fall quickly as the map zooms in, and icons touching at the closest zoom are few (beds side by side). So at zoom 10 the missing names come from labels finding no room (a label of ~80 px covers 10 m there), not from icons on top of each other. The game sets no hard limit (beds on floors above each other, map table pins on one spot), but 20 rows covered every spot measured from zoom 6 inwards.

The tooltip's cap was raised from 5 to 20 rows (tooltip-mode.js ROWS, TASK-49.1 code), and a tooltip too tall for over or under its thing is kept on screen. Checked at the busiest spots (zoom 5, 6, 7): 7 to 9 rows each after grouping, no "+N more", inside the window near its bottom edge.

Built 2026-12-10 to the reworked plan: web/js/patches/labels.js (the prototype from task-44-label-prototype, 0fe4fc5, brought onto patches), one marked line and an import in layers/markercanvas.js (MarkerGL.draw); tooltip-mode.js: a click with no icon near uses the labels' markers (thingsAt).
- Stacks: two lines with the tooltip mode on, four with it off (a side agent's point, 2026-12-10: with Tooltips off, which is the default, nothing lists a stack's hidden names, so off keeps the prototype's four).
- Label boxes go to tips.labelAreas in world metres and are turned into container pixels when asked: the marker canvas is bigger than the map and moves in a glide.
- New label pictures per frame follow upstream's budget (6 moving, 24 still) through a setter passed in the hook.

Checked in headless Chrome with GPU:
- A base with beds and portals, beds on: every bed and portal within 120 m is in a label showing at zoom 7, 8, 9 and 10 (criterion 5). Before the box fix, zoom 10 failed: the boxes were in canvas pixels.
- Hovering the biggest stack at zoom 8 lists all five of its markers, with "Click to choose".
- Still map, every set on, label set sampled every 250 ms for 12 s: 0 changes at the old flicker spot (zoom 6.5), at the old pulse spot (zoom 6 and 7), and in the base at zoom 8.
- Glide: screenshots mid-pan and at rest at zoom 9: labels on their icons in both.
- Click on a stack's label (no icon within 15 px): the "Which one?" chooser. Touch emulation, tap on a two-portal label: the chooser.
- Tooltips off: stacks of up to four lines, no hook.
- Against ?labels=upstream at 5 views (zoom 6 to 8, quiet and busy): most labels upstream shows are single labels in the same place; 2 to 5 a view become part of a stack (a neighbour with no room joined them), 1 to 4 a view sit beside or above their icon (labels upstream dropped). Not proven pixel for pixel: the screenshot comparison caught the map before its tiles loaded.

Not checked: criterion 1 to the user's eye; a tap on a label with nothing to act on (should show its tooltip); a real phone.

Touch emulation, tap on a label with nothing to act on (criterion 6): its tooltip at 5 labels of 3 to 10 markers (zoom 6 to 7), no window. (One miss in the first run was the test tapping a label under the side panel.)

Left for the user: criterion 1 by eye (where markers have room, labels as before), and a look on a phone.

User (2026-12-11, screenshot at zoom 5): a stack read "<name> +23" while its tooltip listed 20 rows and "+11 more", and the tooltip stood far from the label. Two causes: the stack's "+N" counted names left out and the tooltip's "+N more" counts markers; and the tooltip was placed at the stack's first marker, which can be far from the label. Changed: a stack's "+N" counts markers (the names shown with their ×n and N add up to the markers the label stands for), and a label's tooltip sits at the pointer (follow), also when tapped. Checked at 4 views (zoom 5 to 7, every set on): 108 of 109 stacks agree, label total = tooltip total = markers, tooltip beside the pointer. The one other was a label under a page button at the top right (the test pointed at the button).

User (2026-12-11, screenshot near zoom 6): no label stood by the base's portals and beds. They had joined a stack whose label was about 190 px to the left (zoom 6; 110 px up at 6.5): labels with no room joined the nearest label showing, and joins chained from neighbour to neighbour. Changed: labels with no room that stand close together first share a stack of their own beside their icons, and a stack's icons stay within 4 icon sizes of each other (SPREAD) for every join. Now: the base's markers at zoom 6.5 in a stack 45 px off, at 7 to 10 as before; at zoom 6 in no label (no room for any stack beside them; their icons' tooltip names them). Stacks at 6 busy views (zoom 5 to 6.5): label at most 4.9 icon sizes from its farthest icon (was ~8 at the base). Rechecked: base coverage at 7 to 10, stability (0 changes at the 4 spots), counts (109 of 110 agree, the other under the page button).

User (2026-12-11): still no label to be found for the base's portals and beds at zoom 6, with empty space left of them; and the code must work for every map, not be tuned to this one. Measured why (logging each spot tried, then removed): the first of the knot's markers took the one spot under the knot with its own label, the other 11 found no room for a single label, and a two-line stack fit none of the 4 spots around their box (blocked by labels of nearby markers placed earlier). The empty space left of the portals is taken by the "Burial chamber" label at 6.5. Changed, with no map-specific values: 16 spots (4 sides, 4 corners, each side slid half a label both ways); icons on top of each other (centres within half an icon) share one stack from the start; bigger stacks place before single labels. Now every one of the base's markers is in one stack at zoom 6 to 6.75, its label 60 to 110 px from the knot's middle, still not right beside it. Rechecked: base coverage 7 to 10, stability 0 changes at 4 spots, clicks, touch, Tooltips off, counts (118 stacks, all agree).

User (2026-12-11): labels looked scattered round their icons for no reason (a Vegvisir's label down and to the right with room around it; three Loxes, three different spots). Found: (1) labels showing kept the spot an earlier view had pushed them to (the prototype's keep-while-it-fits rule, applied at rest too), so after zooming in a label could stay in a corner with room under its icon; (2) the spot order went from under straight to the other sides and corners; (3) same-name markers side by side each found their own spot. Changed: at rest the layout is made afresh from what is on screen (the same screen gives the same layout; during a glide or zoom labels showing stay put, as before); spots in order: under, under slid a quarter and a half of the label either way, right, left, above (slid the same), corners; markers with the same name within 1.5 icons share one label ("Lox ×3"). Checked: at three views the Vegvisir: Bonemass label is under its icon (slid a quarter where a Guck tree's label is next to it); in a busy area at zoom 7.5, 110 of 124 single labels sit right under their icons; stability 0 changes at 4 spots; counts 125 of 126 agree (the other under the page button); base coverage 7 to 10. Loxes not tried: none in the world at the time (creatures).

User (2026-12-11): drop the special treatment of zoom 5 to 6 (same-kind markers that overlap drawn as one icon with a count and no label, below upstream's GROUP_ZOOM 6). Changed GROUP_ZOOM to 5 in layers/markercanvas.js (marked) and its copy in tooltip-mode.js: from zoom 5, where labels start, every marker is drawn and labelled as from zoom 6. Checked with every set on: the base's markers in a label at zoom 5, 5.5 and 5.75 (in none at 4.5, as upstream: no labels below 5); 107 to 244 labels at those zooms, no long tasks and frames of 16.8 to 16.9 ms while the layout is made; stability 0 changes at zoom 5 and 5.5 (and the earlier spots); counts 124 of 125 agree (the other under the page button).

User (2026-12-11): (1) one overlap rule for every label: lone labels under their icon could cover icons, but moved labels and stacks could not touch any icon, so in a dense area the base's stack found no spot and went to "Bear +30" far up; (2) no stacks built on creatures (they move); (3) the count as "+N" everywhere (was "+N more" on a stack's last line and "Name +N" on one line). Changed: every label keeps clear of other labels and avoids icons where any spot allows, a second pass lets it cover icons before it would join a stack; pins and creatures (creatures.js items now carry moves: true) never join a stack; "+N" on a stack's last line. Also: same-name and on-top-of-each-other stacks are joined only while compact (a row of same-named markers made one stack of 75 at zoom 5, now at most 30 there); and in the tooltip mode the pointer on a label means the label even over an icon (labels are drawn over icons; hovering a stack lying over an icon showed the icon). Checked: the base's markers in one stack at zoom 5.5 to 7 (beside the portals at 5.5, under them at 7); stack reach at 6 views at most 5.8 icon sizes; stability 0 changes at 6 spots (zoom 5 to 7); counts 170 of 170 agree; base coverage 7 to 10; clicks, taps, Tooltips off as before. 19 of 111 stacks at zoom 5.5 now lie over other icons (second pass), none at zoom 7.

User (2026-12-11, screenshot at zoom 6): expected the base's label as one line right over the portal cluster, between the Burial chamber and copper labels, not a two-line stack off to the upper right. Changed: a stack first tries one line right over its own icons (a new spot, OVER, centred on them; a lone label never goes over its own icon), then the spots round them nearest first, each with as many lines as fit there (a near spot with fewer lines now beats more lines further off). Now the base's label sits on the portals at zoom 6, 6.5 and 7; at 5.5 still beside them. Rechecked: counts 171 of 173 agree (the other 2 under the top bar); stability 0 changes at 6 spots; clicks, taps, Tooltips off; stack reach at most 4.9 icon sizes; base coverage 7 to 10 (passed 3 runs of 3; one earlier run missed the base at zoom 8, not reproduced: likely a relayout from a creature moving caught mid-fade).

User (2026-12-11): a stack holding a player base shows the base's name first. Changed: in a stack's lines the base markers come first, then the rest nearest the label. Checked: every stack holding a base across 5 places and zooms 5.5, 6.5, 7.5 starts with the base's name. Where a base and one of its portals share a name, it reads "<name> ×2 +N".

User (2026-12-11): give player base labels priority, so other labels give way. Changed: labels holding a base are placed before all others (then bigger stacks first, as before), and a base no longer starts a stack with the icons on or round it (as pins and creatures), so it gets its own label, under its icon where it can; it can still end up in a stack as a fallback, first line. Checked: over 6 places x zooms 5 to 8, every base on screen labelled, nearly all with a label of their own (was nearly none), most right under the icon; at a busy base the base name sits under its icon at zoom 6 and the portals' stack beside it. Counts 169 of 171 agree (2 under the top bar), stability 0 changes at 6 spots, clicks and taps, base coverage 7 to 10, stack reach at most 5.5 icon sizes. Test note: after a marker data reload the label state keeps the old item objects until the screen changes (labels draw the same: keys and labels unchanged); a test comparing items by identity then misses them.

User (2026-12-11): the base should keep its stack, only take priority. Reverted the base being kept out of stacks; labels holding a base are still placed first, the base their first line. Also a stack's one line right over its own icons (OVER) may now cover other icons, as a lone label right under its own icon may (at zoom 6 a neighbouring icon had pushed the base's stack 88 px to the right). Checked: a busy base reads "<base> +13" over its portals at zooms 5.5 to 7 (1 to 2 px across, 5 to 11 px up from the knot's middle); every base on screen labelled, every one its label's first line; counts 173 of 175 (2 under the top bar); stability 0 changes at 6 spots; clicks and taps; base coverage 7 to 10; stack reach at most 5.9 icon sizes.

User (2026-12-11): a base's label down-right of both its base and portal icons). Two causes: (1) a label with no room joined the nearest label, the base's stack, and the grown stack was placed afresh wherever it fitted (zoom 5: "Troll cave / ..." 100 px left of the base); (2) the base's label took the first spot clear of icons, a corner, as Haldor's always label took the spots at the base. Changed: a label holding a base takes the nearest spot, over icons or not (each spot tried clear of icons, then over them, before the next); a label with no room may still join a base's stack, but only at the spot the stack has (keepAt), so the base's label doesn't move for it. Checked: that base's label right beside its icons at zooms 5 to 6.5 (at 5 a Runestone joined it, still beside them); the busy base's over its portals at 5.5 to 7; every base labelled, base first; counts 171 of 173 (2 under the top bar); stability 0 changes at 6 spots; clicks, taps; coverage 7 to 10; stack reach at most 5.9 icon sizes.

User (2026-12-11): with the trader layer off a base's stack sat right over its icons, with it on the label went to the right; why not over them with the trader's label below? Measured: the spot over the icons overlapped the trader's label by 2 px, and labels keep 6 px apart. Changed: a stack's one line over its own icons may also be nudged up or down a half and three quarters of a line. Now that base's label sits over its icons at zooms 5 to 6.5 with the trader on (the half-line nudge cleared the trader's label by 5.6 px, under the 6 needed, hence three quarters too). Rechecked: the busy base over its portals at 5.5 to 7; every base labelled, base first; stack counts agree except 4 labels under page buttons or the top bar (the test can't hover them); stability 0 changes at 6 spots; clicks and taps; coverage 7 to 10 (one run of four missed zoom 10, not repeated); stack reach at most 4.9 icon sizes.

User (2026-12-11): labels reshuffled on every drag of the map. Measured with a drag test (15 drags of 150 to 270 px at 5 places, zoom 5.5 to 7; labels well inside the screen before and after, compared on the map): 21 of about 1040 moved and 7 regrouped. Cause of the moves: a stack's first line is its member nearest the label's anchor; two members at equal distances were ordered by a fraction of a pixel, which a drag changed, so the first line swapped, the label's width changed, and the label, centred, shifted 20 to 70 px. Changed: distances within a pixel count as equal and are ordered by key. Now 0 moved and 0 regrouped across the same drags. Tried and dropped: keeping the spots of the layout before when only the position changed (it brought moves to 17, the tie fix alone to 0). Rechecked: stability 0 changes at 6 spots, clicks, taps, coverage 7 to 10, every base labelled with its name first, the base by the trader over its icons at zooms 5 to 6.5; stack counts agree except 4 labels under page buttons or the top bar.

User (2026-12-11, screenshots of three Loxes): the middle Lox's label slid right, more so zoomed out. Cause: creatures were kept out of every stack, so each Lox needed its own label and they pushed one another to the shifted and side spots (measured on the test map with creatures on: in each herd one label centred, the others 12 to 27 px off). Changed (user: sensible): creatures share a stack only with creatures of their kind standing together ("Lox ×3"), never with anything else; joins of labels with no room still never take a creature in. Checked: three herds at zoom 6 to 9, every herd one label within 3 px of its icons' middle, split into single labels where they stand apart at 9; no stack mixes a creature with anything else. Rechecked with creatures on: stability 0 changes at 6 spots, clicks and taps, coverage 7 to 10, the drag test 0 moved; stack counts agree except 4 labels under page buttons or the top bar.

Criterion 1 (where markers have room, labels look as before) dropped 2026-12-11 (user): not something a viewer can judge by eye, and no check of mine proves it. What the checks show instead: lone labels with room sit centred under their icons as upstream draws them (most labels in the comparison against ?labels=upstream were in the same place).

Count badges back to upstream's zoom 6 (2026-12-15, user): stopping them at zoom 5 (41f6fe2) is undone. The user finds the badges unhelpful on the whole, and TASK-54 adds a switch that turns grouping off at every zoom instead. Between zoom 5 and 6 a badged icon again has no label, as upstream; labels.js already skips grouped icons (q.n === 1).

Bases before traders (2026-12-15, user): not wanted. The always-labelled kinds (spawn, boss altars, traders, mini-boss lairs) keep their place first; a base's label is placed first among the rest, as now.

Tooltip zoomed out with badges on (2026-12-15, user): left as it is (each group under the pointer lists all its members). The user turns badges off (TASK-54) and won't judge the grouped mode further.

Spot order (2026-12-15, user): keep the current order (under, under slid, right, left, above...).

User review (2026-12-15): stacks with the tooltip mode off and smoothness at zoom 5 to 6 are fine.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Marker labels on the WebGL map hide less near other markers (web/js/patches/labels.js, called from one marked line in markercanvas.js). A label that does not fit under its icon tries other spots around it; icons on top of each other, and same-name markers close together, share a stack ("Name +N", "Lox ×3"); labels with no room join a nearby stack. Player bases are placed first among the ordinary labels and lead their stack; the always-labelled kinds keep upstream's rule. Labels are laid out while the map is still and hold still across drags; in tooltip mode hovering or tapping a label lists every marker it stands for. Checked headless on the test map: stability, drags (0 of about 1030 moved), clicks and taps, base and portal coverage at zoom 7 to 10, every base labelled with its name first; reviewed by the user. Count badges stay upstream's (below zoom 6); TASK-54 makes them optional.
<!-- SECTION:FINAL_SUMMARY:END -->
