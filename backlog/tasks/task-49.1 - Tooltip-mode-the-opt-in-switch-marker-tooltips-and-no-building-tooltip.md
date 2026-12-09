---
id: TASK-49.1
title: 'Tooltip mode: the opt-in switch, marker tooltips, and no building tooltip'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-06T09:51:22Z'
updated_date: '2026-12-09T19:58:24Z'
labels:
  - web
dependencies: []
parent_task_id: TASK-49
type: feature
ordinal: 61000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The first part of TASK-49's agreed design (its notes hold the inventory, the proposal and the decisions): the switch that turns the new tooltip system on, and the system itself for markers. The map's hover and click grew one at a time and disagree: the building tooltip shows internal piece names and opens over marker popups, read-only things open click popups, and dense spots have names no label can show (TASK-44).

The rule agreed: everything read-only is a hover tooltip and nothing else; a click window only where there is something to do, plus the two windows too big for a tooltip (the place window and the base window, their own subtasks). Like every fork addition this is opt-in: with the switch off the map is exactly upstream's.

The other subtasks of TASK-49 build on this one.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A switch in the Patches group, off by default and remembered per browser, turns the tooltip mode on; off, the map's tooltips and popups are exactly upstream's and none of this code runs
- [x] #2 With it on, the building piece tooltip no longer appears
- [x] #3 With it on, hovering a marker, a player or a creature shows a tooltip with what its click popup shows today; read-only markers no longer open a click popup
- [x] #4 Several things under the pointer are listed in one tooltip, grouped by kind with counts, at most a handful of rows, then "+N more"
- [x] #5 A raid shows a hover tooltip, and while it lasts it takes priority over every other tooltip; its wording says a raid ends when its time runs out (doc-3)
- [x] #6 Pins and editable bases keep their click windows with their actions; a click on a portal with another end goes straight there with no window; a player still opens the player card
- [x] #7 On a touch screen a tap shows an icon's tooltip, or its window where it has one; a long press still opens the new-pin form
- [x] #8 Tooltips follow the map during a glide and close on zoom
- [x] #9 Written per decision-2; PATCHES.md has an entry for the tooltip mode
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. `web/js/patches/tooltips.js` (ours, always loaded): the Patches switch "Tooltips" (key `munin-fork-tooltips`, off by default, flipping it reloads the page like Spoilers) and a small `tips` object the hooks read. Only when on, it loads `web/js/patches/tooltip-mode.js` (ours), which holds everything else; off, that file is never fetched.
2. Hooks in upstream files, each one inserted, marked line: `app.js` onMouseMove returns before the building pick when on; `markercanvas.js` onClick hands the click to the mode; `markers.js` drawList gives each marker and pin item its source (`src`), and exports `popupHtml` from a line at the end.
3. The tooltip: one element of our own in the map container (not a Leaflet layer), placed above the nearest thing under the pointer and worked out again every frame while the pointer is on the map, so it stays on its marker in a drag or glide and follows moving players and creatures; hidden from zoom start to zoom end.
4. What is under the pointer: raid and invasion areas first (alone, when the pointer is inside one), else players, markers, pins and the fork's creatures within an icon of the pointer, and at zoom under 6 every member of a counted group (the same grouping as MarkerGL, from the same view). One thing: what its popup shows today. Several: rows grouped by name and kind with counts, 5 rows, then "+N more".
5. Click (mode on): portals, pins that can be removed and editable bases open their windows as today; everything else does nothing. Raid areas and icons lose their click popup (RaidLayer.draw wrapped from our file). Players keep the card; their Leaflet tooltip is unbound.
6. Touch: a tap shows the tooltip pinned to what was tapped, or opens the window where there is one; long press unchanged.
7. Raid tooltip in our own wording: a raid ends when its time runs out, and the clock stops while no player is in its area.
8. Stacked labels (criterion 5): TASK-44's stacked labels are not on `patches` (prototype on a local branch, undecided). The mode takes label areas from a hook (`tips.labelAreas`) that TASK-44's labels.js can fill; the criterion cannot be met here until TASK-44 lands. To ask the user: move it to TASK-44.
9. Test on the local test server (hover, several, groups, raid via the test plugin, glide, zoom, touch emulation), then PATCHES.md entry and release-notes line.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built 2026-12-10, uncommitted, on the local test server. New files: `web/js/patches/tooltips.js` (the switch and the `tips` object the hooks read) and `web/js/patches/tooltip-mode.js` (the mode, fetched only when the switch is on). Upstream files: 7 inserted, marked lines (app.js 2, markercanvas.js 2, markers.js 3) and no changed ones; creatures.js gives its markers a `tip`. Raid click popups, the raid row's popup and the players' Leaflet tooltips are switched off from our file by wrapping `RaidLayer.draw`, replacing `openInvasion` and unbinding, so raid.js, players.js and ui.js are untouched; if upstream renames `draw`, the console warns and raids keep their click popups.

Choices made while building, for the user to confirm:
- Flipping the switch reloads the page (as Spoilers does), so the mode never hands the map back half way.
- The tooltip sits over the thing it describes (under it when there is no room), not at the pointer; a raid's follows the pointer. Several things: what lies under the pointer within half an icon; otherwise the nearest within 15 px, the marker upstream's hover and click pick.
- A click window stays only where it has something to do: a portal with another end, a pin this browser (or the admin key) can remove, a base when `web_edit_bases` is on. A portal with no other end and somebody else's pin are tooltip only.
- The hovered marker's label still shows (upstream, unchanged); the cursor is a hand only over something with a window.
- Inside a raid's area nothing else has a tooltip, pins and portals included; a portal there can still be clicked (upstream's area swallows that click).
- A tooltip is hidden over the marker whose window is open.

Checked in headless Chrome with GPU against the test server (scripts in the session scratchpad, not kept):
- Fresh browser: switch off, `tooltip-mode.js` not requested, a marker click opens upstream's popup and a base shows upstream's piece tooltips. Switched on: reload at the same view, kept in the browser; off again likewise. No console errors either way.
- On: one tooltip each for a dungeon, camp, trader, table pin, runestone, vegvisir, bed, base, peak, tombstone, boat, portal, pin and a troll (creature switches on), with the popup's content; a click on the read-only ones opens nothing. No Leaflet tooltip over a base at zoom 8.
- Three markers at one spot: three rows. Zoom 4.5 over a counted group: its members, the same ones counted, 5 rows and "+3 more".
- A raid running on the test server: its tooltip anywhere in the area with the new wording, no popup from the area or the icon, nothing from its Markers-list row but the move.
- Linked portal, editable base and a pin marked as this browser's own: tooltip with its hint, hand cursor, the window opens on click and the tooltip goes. Player (a made-up one fed to the players layer, nobody was online): tooltip, no Leaflet tooltip bound, click opens the card.
- Wheel zoom: hidden from the first frame of the zoom until 150 ms after it rests. Glide at one zoom: within 0.1 px of its marker in every frame (the first try trailed by a frame until the tooltip was also updated on the map's `move`). Mouse drag across a marker: none.
- Touch emulation: a tap shows the tooltip, it stays on its marker through a finger drag and a glide, goes on a zoom or a tap on empty ground; a tap on a linked portal opens its window; a tap in a raid's area shows the raid. A `contextmenu` event still opens the new-pin form.

Not met:
- Criterion 5: TASK-44's stacked labels are not on `patches` (prototype on the local branch `task-44-label-prototype`, undecided). The mode lists whatever `tips.labelAreas()` returns (areas in container pixels, each with its marker items), checked with a made-up area; labels.js has to fill it.
- Criterion 8 is proven only in Chrome's touch emulation, and the long press only by the event it raises; not tried on a phone.
- Pins: adding and removing one was not exercised (the test server needs a claimed player); the remove button is upstream's window, unchanged.

Changed (user, 2026-12-10): a portal had both a tooltip and a click window, which the design rules out. In the mode a click on a portal with another end now takes the map straight there (as upstream's "Go to the other end" button: a jump, zoom 6 at least) and opens no window; the tooltip's hint says so with the distance. On a touch screen the first tap shows the tooltip ("Tap again to go to the other end") and a second tap on the same portal goes. Checked with mouse and touch emulation: the map lands on the other end, no popup; a portal with no other end does nothing on a click. Open: where several portals share a spot the tooltip is the list, which has no hint, and a click follows the nearest one.

Criterion 5 (hovering a stacked map label lists its markers) moved to TASK-44 (user, 2026-12-10): the stacked labels it needs are built there. The hook stays here: `tips.labelAreas`, set by whatever draws the labels, returns the areas in container pixels, each with the marker items it stands for (see the head of patches/tooltip-mode.js); checked with a made-up area.

Touch checked by the user on a phone (2026-12-10), over a temporary LAN relay to the test server: a tap shows the tooltip and it stays on its marker in a drag, a tap on empty ground or a pinch closes it, a second tap on a linked portal goes to the other end, a tap on a base opens its window, a long press opens the new-pin form.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The fork's tooltip mode, behind a Tooltips switch in the Patches group (off by default, kept per browser, flipping it reloads). Off, the map is upstream's and the mode's file is never fetched. On: one hover tooltip for markers, pins, players, bosses and big enemies with what their popups show; several things at one spot or in a counted group listed with counts, 5 rows then "+N more"; a raid or invasion has the only tooltip in its area, with the wording about what ends a raid put right; no building piece tooltip. A click answers only where there is something to do: a removable pin and an editable base open their windows, a linked portal goes straight to its other end, a player opens the card. Touch: a tap pins the tooltip, a second tap on a portal goes.

Code: `web/js/patches/tooltips.js` and `web/js/patches/tooltip-mode.js` (ours), 7 inserted marked lines in app.js, markercanvas.js and markers.js, one line in creatures.js. Raid popups and player tooltips are switched off from our file (RaidLayer.draw wrapped, openInvasion replaced, tooltips unbound).

Verified in headless Chrome with GPU on the local test server and by the user on a phone; details in the notes. Not exercised: adding and removing a pin (the test server needs a claimed player), and a real player (a made-up one was used).

Follow-ups: hovering a stacked label is TASK-44's criterion now, through the `tips.labelAreas` hook; where several linked portals share a spot, a click follows the nearest and the list tooltip does not say so.
<!-- SECTION:FINAL_SUMMARY:END -->
