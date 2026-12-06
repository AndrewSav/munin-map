---
id: TASK-49
title: Redesign the map's tooltips and popups (hover and click)
status: To Do
assignee: []
created_date: '2026-12-06T03:18:38Z'
updated_date: '2026-12-06T04:55:39Z'
labels:
  - web
dependencies: []
references:
  - web/js/app.js
  - web/js/layers/markercanvas.js
  - web/js/layers/markers.js
  - web/js/layers/activity.js
type: spike
ordinal: 53000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The map's tooltips and popups grew one at a time, and they don't work together. At a base, the building hover tooltip ("wood_wall_roof_67_a / Thatch · y 65 / +16 more pieces here") and a marker's click popup ("Player B's bed") both open at the same spot, overlap, and don't describe the same thing. The building tooltip shows the game's internal piece names, which aren't meant for players, and the user doesn't find it useful: Munin's 2D map (and its 3D view, an overview) isn't the tool for examining base builds piece by piece.

Work through a redesign of the whole tooltip system, hover and click, so that:
- hover and click each have one clear job, and never open on top of each other or disagree about what is under the pointer;
- it can take what the map labels can't show (TASK-44): in a dense spot where every name can't have a label without overlap, the names left out could be found through the tooltip instead;
- it covers DRAFT-3 (what a colour-coded dot is: plants, mushrooms, ore) and the part of DRAFT-4 that still matters: not the pieces under a thatch roof, but the things in a base worth finding (a workbench, a chest, a portal).

The user's starting point: remove the building tooltip layer altogether, then build hover and click so they are logical and don't conflict.

This is a design task first: the inventory below, then a proposal agreed with the user before anything is built. Split the building into subtasks once the design is agreed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An inventory of every tooltip and popup on the map (hover and click, 2D and 3D, upstream and fork) is recorded in this task: what triggers it, what it shows, where the code is
- [ ] #2 A proposal is recorded and agreed with the user: the job of hover and of click, how they avoid overlapping or disagreeing, how several things under the pointer are shown, and what happens to the building tooltip
- [ ] #3 The proposal says how names left out of map labels in dense spots (TASK-44) are found, and covers DRAFT-3 and the remaining DRAFT-4 need
- [ ] #4 The agreed work is split into subtasks before any implementation starts
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Inventory

From reading the web code on 2026-12-06. It covers the map's own surfaces, not the side panels' button titles.

### Hover tooltips

- **Building piece** (upstream; `app.js` onMouseMove, `layers/structures.js` pick): a Leaflet tooltip after 60 ms, at zoom 6 and over, when the buildings layer is on. Shows the top piece's internal prefab name, its material and height, and "+N more pieces here". It is the one in the user's screenshot, and it opens over marker popups.
- **Marker** (upstream; `layers/markercanvas.js` onMouseMove, hit): the hovered marker's own label is drawn if it isn't showing, and the cursor changes. Picks the nearest icon within 15 px.
- **Player** (upstream; `layers/players.js`): a Leaflet tooltip on the player's DOM marker with name, health, biome, weather, position, and dead / PvP / sleeping.

### Click popups (left button)

- **Marker popup** (upstream; `layers/markers.js` drawList open, popupHtml): name, kind, position and kind-specific rows. The fork adds who built it (TASK-17, `builtby.js`) and who renamed it (TASK-20).
- **Portal popup** (upstream; `markers.js` portalPopup): its tag and the portals it links to, each with "Go to the other end", which glides there and opens that portal's popup.
- **Base popup, editable** (upstream `web_edit_bases`; `markers.js` basePopup): rename and remove form. The fork adds the claim form (TASK-20).
- **Pin popup** (upstream; `markers.js` openPin): the pin's text and owner, and "Remove pin" for the browser's own pins or the admin. The fork adds the claim form (TASK-20).
- **Boss and big-enemy popup** (fork; `patches/creatures.js`): health, time to full health, when a player was near. Follows the creature while open.
- **Raid and invasion popup** (upstream; `layers/raid.js`): click the raid area or its marker.
- **Activity popup** (upstream; `layers/activity.js` onClick): only with at least one Activity layer on (Trails, Time spent, Deaths, New building, Lag hotspots; all off by default). A click anywhere on the map that isn't on a marker icon opens it when the spot is within 8 px of a shown trail, or in a 64 m square that has data for a layer that is on (time spent, deaths, building, a hotspot). One popup combines all of them: the trail (who, when), the square's time spent and deaths (fetched), hotspots, building activity, headed by the nearest base. Two Layers rows say so ("Click a square for who and how long", "click one for why"). With Time spent on, almost any click in a busy area opens it.

### Right-click popup

- **Right click** (upstream; `app.js` contextmenu): the new-pin form as a popup at that spot. While measuring, it undoes the last point instead.

### Not tooltips or popups (listed for completeness)

On hover:

- **Coordinates and biome** (upstream; `app.js`, `biomehover.js`): the chips at the bottom left follow the cursor; the biome includes the alt biome name.
- **No hover at all** on vegetation and ore dots (DRAFT-3), the fork's ore layer, ruins and other drawn shapes, fog, or the activity layers.

On click, other buttons and events:

- **Player** (upstream; `players.js`): opens the player card in the side panel.
- **Measure tool** (upstream; `measure.js`): while measuring, clicks add ruler points and snap to markers instead of opening popups.
- **Search box** (upstream; `app.js`): any map click closes it.
- **Double click** (upstream; `smoothzoom.js`): zoom in; Shift and double click zooms out.
- **Ping** (upstream; `players.js`): a player's ping shows a permanent "<name> pinged" label for a while.

In the 3D view (`view3d.js`), which has no hover and no popups:

- **Click a player's figure:** their player card.
- **Double click:** centre the view there.

### Conflicts seen

- The building tooltip and any click popup can be open at once at the same spot, describing different things.
- The building tooltip picks the top building piece; marker hover and click pick the nearest marker icon.
- The activity popup combines several layers in one popup; markers get one popup each.
- Nothing lists several markers under the pointer, so a stacked label (TASK-44) has nowhere to expand.

## Proposal, first draft (2026-12-06)

From the user's ideas and the discussion that followed; not agreed yet.

### Opt-in, like every fork addition

- One switch in the fork's section, off by default. Off: exactly upstream's tooltips and popups, and none of this code runs. On: the whole new system, building piece names included (gone).
- So there is one new system to maintain, plus the hooks that hand over from upstream's handlers when the switch is on. Upstream's behaviour stays upstream's code.

### Hover

- Information only: a light card for what is under the pointer (markers, players, creatures, colour-coded dots: DRAFT-3).
- Several things under the pointer: one card listing them, a row each. Kept short: rows grouped by kind with counts ("Burial chamber ×3"), at most a handful, then "+N more", which the pinned card (click) shows in full, scrolling if needed.
- Hovering a stacked map label (TASK-44) lists its members: names that get no label in dense spots are found here, so labels never need to overlap.
- Holding Ctrl adds the area layers that have no icon: the activity card (trails, time spent, deaths, building, lag), with a line under the Activity rows saying so.

### Click

- On an icon or its label: pins the card open and adds the actions (Go to the other end, rename, remove, claim). On a stacked label: pins its list, each row opening that marker.
- On empty ground (icons still take priority): an explicit info window for the place: biome, the alt biome's differences (DRAFT-11), weather, coordinates.
- Touch screens have neither hover nor Ctrl: tap does what hover and click do, long press what Ctrl does (to be checked on a phone).

### Buildings

- The building piece tooltip goes (with the switch on).
- In its place a base summary, opened from a base: the kinds of pieces with counts, in player-facing names (the game's own translations, looked up on the server), showing at a glance how advanced the base is.
- What counts as a base: upstream already decides for its base markers (`Structures.ComputeBases`: 32 m cells with at least `base_min_per_cell` pieces, 6 by default, joined into clusters of at least `base_min_pieces`, 30 by default). Use that. The game's own idea of a base (for raids) to be checked in the game data.
- Later, maybe: what the base's chests hold (DRAFT-8 covers locations and dungeons, not bases). Who may see it to be decided first: chests behind a ward open only to its permitted players in game, and there may be a personal chest only its builder can open (to be checked).

### Separate from this

- Rename the fork's "Settings" group to "Patches", with a link to PATCHES.md for the fork release the server runs; a note at the top of the README linking to PATCHES.md.
<!-- SECTION:NOTES:END -->
