---
id: TASK-49
title: Redesign the map's tooltips and popups (hover and click)
status: Done
assignee: []
created_date: '2026-12-06T03:18:38Z'
updated_date: '2026-12-10T08:26:56Z'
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
- [x] #2 A proposal is recorded and agreed with the user: the job of hover and of click, how they avoid overlapping or disagreeing, how several things under the pointer are shown, and what happens to the building tooltip
- [x] #3 The proposal says how names left out of map labels in dense spots (TASK-44) are found, and covers DRAFT-3 and the remaining DRAFT-4 need
- [x] #4 The agreed work is split into subtasks before any implementation starts
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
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

Three kinds of thing, each with its own trigger:
- **Tooltip:** everything read-only. Small, follows the pointer, nothing to click in it. Hover. Read-only things get no click window as well.
- **Ctrl tooltip:** the same kind of tooltip for areas, shown only while Ctrl is held.
- **Click window:** only where there is something to do; the short list of today's editable windows, which stay as they are.

### Hover: tooltips

- What is under the pointer: markers (what their popups show today, e.g. a boss's health), players, creatures, the vegetation kinds (DRAFT-3: every kind under the vegetation switches, by name) and predicted ore.
- Several things under the pointer: one tooltip listing them, a row each, grouped by kind with counts ("Burial chamber ×3"), at most a handful, then "+N more"; zooming in separates them.
- Over a stacked map label (TASK-44): the same list, for the markers the label stands for, so names that get no label in dense spots can still be read, and labels never need to overlap. Labels themselves stay unclickable, as today (a click hits icons only, within 15 px).
- A raid has a hover tooltip (not an area click), and while it lasts it takes priority over every other tooltip.

### Ctrl + hover: area tooltips

- The activity of the 64 m square under the pointer (trails, time spent, deaths, new building, lag hotspots, for the Activity layers that are on), as a tooltip, instead of today's click popup. It is read-only text, so a tooltip fits.
- Why Ctrl: the activity layers cover almost every spot in a busy area, so on plain hover they would bury the marker tooltips; and it frees the click on empty ground for the place window (below). A line under the Activity rows says "hold Ctrl over a square".
- To work out: the square's time spent is fetched from the server (`data/activity/zone.json`), so the tooltip needs a short delay and a cache per square; the player list is capped like any other list.

### Click: windows, only where there is something to do

- Unchanged, on the icon as today: a portal (Go to the other end), a pin (remove, claim). A player base: the base window (under Buildings), which keeps today's rename, remove and claim. A player's icon keeps opening the player card in the side panel. Everything else that has a click popup today (location markers, beds, wards, tombstones, bosses and big enemies, raids...) moves to a hover tooltip and gets no click.
- On empty ground (icons still take priority): the place window, new: biome, and for an alt biome what makes it different (DRAFT-11: which enemies spawn there, as icons and names), weather, coordinates. It is bigger than a tooltip and has icons, so it is a click window although it is read-only: one of two exceptions (the other is the base window, under Buildings), since it belongs to no icon to hover.
- The same spot can have an activity tooltip (Ctrl) and a place window (click); they no longer compete for the click.

### Touch screens

- No hover and no Ctrl, and long press is taken: it is the right click, which opens the new-pin form (upstream, `app.js` contextmenu).
- Tap on an icon: its tooltip, or its window where it has one (portal, pin, base). Tap on empty ground: the place window, which on touch screens also carries the square's activity (the Ctrl tooltip's content) when an Activity layer is on. To be checked on a phone.

### Buildings

- The building piece tooltip goes (with the switch on).
- In its place a base summary: the kinds of pieces with counts, in player-facing names (the game's own translations, looked up on the server), showing at a glance how advanced the base is. It is a window (a list, maybe icons), too big for a tooltip.
- How it opens (user, 2026-12-06): the base marker is the second read-only exception. Hovering it gives a short tooltip (its name, who built it, "click for the base summary"); clicking it opens the base window: the summary, plus today's rename, remove and claim when the base is editable. With `web_edit_bases` off, the window has the summary only. No clash with the place window: a click on an icon always wins over the empty-ground click.
- What counts as a base: upstream already decides for its base markers (`Structures.ComputeBases`: 32 m cells with at least `base_min_per_cell` pieces, 6 by default, joined into clusters of at least `base_min_pieces`, 30 by default). Use that. The game's own idea of a base (for raids) to be checked in the game data.
- Later, maybe: what the base's chests hold (DRAFT-8 covers locations and dungeons, not bases). Who may see it to be decided first: chests behind a ward open only to its permitted players in game, and there may be a personal chest only its builder can open (to be checked).

## From the game's data (Valheim 1.0.32 code and assets, 2026-12-06; not tested in a running game)

### Who may open a chest

- **Personal chest:** one prefab, `piece_chest_private` ("Personal Chest", 3x2), the only container that isn't public. Only its builder opens it: `Container.CheckAccess` compares the piece's ZDO `creator` with the player ID, a per-character ID, not a Steam ID. Wards don't apply to it.
- **Wards:** `guard_stone`, radius 32 m (XZ), off when placed. A container that checks wards (`m_checkGuardStone`: wood, reinforced, black metal, barrel, grausten chests, the wardrobe, the incinerator) can be opened when no enabled ward within 32 m exists, or when the player is the creator of, or permitted on, at least one of them (ZDO `enabled`, `creator`, `permitted`, `pu_id<i>`). Not checked by carts, sleds, ship holds, gift boxes or pots.
- The ward check is made on the client only (the server doesn't repeat it), so it is a courtesy lock, not enforced.
- For the map: chest contents are the ZDO string `items`. What the game hides: personal chests from everyone but their builder; warded chests from everyone not allowed by an enabled ward within 32 m.

### What the game counts as a base

- No base object. Each player has a "base value": every 2 s, the number of `PlayerBase` effect areas within 20 m (`EffectArea.GetBaseValue`), sent to the server (player ZDO `baseValue`).
- Pieces with that area (one each; shield generator 2): crafting stations and their kin (workbench, forge, stonecutter, artisan and galdr tables, black forge, smelter, kiln, blast furnace, eitr refinery and so on), beds, portals, wards, ballistas, and player-built fires, torches and braziers, lit or not.
- Raids need `baseValue >= 3` at a player's position (every raid but wolves), and target a player standing at a base, never an unattended one. The same areas stop world spawns and make a player "safe in home" (`baseValue >= 1`).
- Upstream's base markers use their own rule (`Structures.ComputeBases`: piece clusters), not this one. Which to use for a base summary is still open.

### Player-facing piece names

- `Piece.m_name` is a token (`wood_roof` has `$piece_woodroof26`, "Thatch Roof 26°"; `wood_wall_roof` has `$piece_woodwallroof`, "Wood Wall 26°"); the prefab name doesn't predict it. A few are plain text ("Chest", "Longship").
- The dedicated server has the translations (the localization CSV is in its `resources.assets`), and `Localization.instance.Localize` resolves tokens there, English by default. Untested on a server; reading the English column directly (`LocalizationSettings`) avoids depending on a language setting.
- A prefab's token without placing it: `ZNetScene.instance.GetPrefab(hash).GetComponent<Piece>().m_name`.

Raid areas (2026-12-06): the user wants to see what a raid looks like on the map before deciding whether its popup moves to hover on the raid icon or the raid area is treated like the activity areas (click). Needs a demo raid, e.g. started on the local server.

Raid areas, decided after seeing a demo raid (user, 2026-12-06): not treated like the activity areas, because a raid can sit in an area that is already coloured (time spent, biomes). It gets a hover tooltip instead, and while a raid lasts its tooltip takes priority over every other hover.

Raid popup wording (upstream, layers/raid.js): 'A raid lasts a few minutes, or until its attackers are beaten.' is wrong. The game ends a raid only when its time runs out (RandomEvent.Update: m_time > m_duration; killing the attackers doesn't end it), and the clock stops while no player is in the raid's area (m_pauseIfNoPlayerInArea, true by default). The tooltip should say that instead.

Decisions (user, 2026-12-06):
- Base summary: its subtask starts by proving the server can turn piece names into English (Localization on a dedicated server, untested). If it can't, the whole base summary subtask is dropped.
- DRAFT-4's remaining need (finding things inside a base): no positions; the base summary is enough. DRAFT-4 is to be closed after the rework.
- Which bases: upstream's base markers (Structures.ComputeBases), final.
- Chest contents: left out; DRAFT-12 (similar to DRAFT-8; to be re-evaluated once TASK-49 is implemented).
- 3D view: stays as it is.
- Hovering a marker whose label is hidden draws the label today: keep whatever is least change, if it looks fine next to the tooltip; decided when it is built.
- Wood type in the tree tooltip: being explored (asked which wood each tree kind gives).

Proposal agreed with the user (2026-12-06), as it stands in these notes with the decisions above. Split into subtasks: TASK-49.1 the opt-in switch, marker tooltips and no building tooltip (the others depend on it); TASK-49.2 vegetation and predicted ore tooltips, tree kinds split by wood (covers DRAFT-3); TASK-49.3 the square's activity as a Ctrl tooltip; TASK-49.4 the place window (covers DRAFT-11); TASK-49.5 the base window (covers DRAFT-4's remaining need; dropped if piece names can't be translated on the server).

## What gets no tooltip (carried over from DRAFT-3, archived 2026-12-07)

DRAFT-3 listed everything the map draws with nothing to hover, and the user decided item by item (2026-12-06). The vegetation and predicted ore part is in TASK-49.2; the rest:

- **Ground, biomes, height style; alt biomes overlay; Mistlands mist:** no tooltip. They are areas with no single place to attach one; the place window covers biomes (TASK-49.4).
- **Fog of war, world edge:** no tooltip, nothing to say.
- **World structures** (ruins, villages, wrecks; `layers/ruins.js`, on the WebGL canvas; each shape has its site kind from the `RUIN_SITES` list): no tooltip, nothing useful to say unless someone finds something.
- **Grid, distance rings, contour lines:** nothing that isn't covered already (the coordinate chip covers the grid).
- **Trails, time spent, deaths, new building, lag hotspots:** areas, not hover (the Ctrl tooltip, TASK-49.3).
- **Ward rings:** covered by the ward icons. **Portal link lines:** nothing for now (a tag could help when the other end isn't on the map; left for later). **Pings, measure lines:** nothing to add.
- **3D view:** nothing has hover there, and it stays so.

DRAFT-3, DRAFT-4 and DRAFT-11 are archived (2026-12-07): their findings are in TASK-49.2 and TASK-49.4, and DRAFT-4's remaining need is TASK-49.5.

Changed (user, 2026-12-07): the place window opens on Ctrl + click on empty ground, not a plain click as the proposal's Click section says. A plain click on empty ground does nothing in the tooltip mode; the plain clicks on icons that stay (portal, pin, base, player) are unchanged, and a touch screen still opens the place window with a tap. Details and the two points to settle (macOS, where Ctrl + click is a right click; the activity Ctrl tooltip at the same spot) are in TASK-49.4.

Closed 2026-12-10 (user): all five subtasks Done (TASK-49.1 to 49.5), covering the agreed proposal. Hovering a stacked map label is TASK-44's (the tips.labelAreas hook is in the tooltip mode). Left open elsewhere: DRAFT-12 (base chest contents) is due for its re-judging now that TASK-49 is built; 49.2 to 49.5 touch behaviour seen only in Chrome's touch emulation (49.1 was checked on a phone); the place window's heading wording ("Roams here" / "No longer roams here") undecided.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The map's tooltips and popups were redesigned and built as one opt-in tooltip mode (a switch in the Patches group, off by default).

- TASK-49.1: the switch, marker / player / creature tooltips with grouped lists, raid priority, no building piece tooltip, clicks only where there is something to do.
- TASK-49.2: vegetation and predicted ore tooltips, tree kinds split by the wood they give.
- TASK-49.3: a square's activity as a Ctrl tooltip.
- TASK-49.4: the place window (Ctrl + click on empty ground): biome, alt biome differences, what spawns, weather now and next.
- TASK-49.5: the base window (what a base is built of) and a chooser for overlapping icons.

Each subtask carries its own verification. Follow-ups: hovering a stacked label is TASK-44's; DRAFT-12 to be re-judged; later touch behaviour to be tried on a phone.
<!-- SECTION:FINAL_SUMMARY:END -->
