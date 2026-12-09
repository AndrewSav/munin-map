---
id: TASK-49.4
title: >-
  Tooltip mode: the place window, Ctrl + click on empty ground (biome, alt
  biome, weather)
status: To Do
assignee: []
created_date: '2026-12-06T09:51:58Z'
updated_date: '2026-12-09T21:53:33Z'
labels:
  - web
  - plugin
dependencies:
  - TASK-49.1
parent_task_id: TASK-49
type: feature
ordinal: 59000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Nothing on the map says much about a place itself: the chips at the bottom left give the biome, its alt biome name and the coordinates, but not what makes an alt biome different (which enemies spawn there, for one), nor the weather. In the tooltip mode a Ctrl + click on empty ground opens a place window for that (a plain click on empty ground does nothing; a tap on a touch screen). It is read-only but bigger than a tooltip, with icons, and belongs to no icon to hover, so it is one of the two click windows kept for size (TASK-49 notes). What alt biomes change, and that the server can read it at runtime, is in this task's notes (carried over from DRAFT-11, now archived).

Part of the tooltip mode (TASK-49.1).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 In the tooltip mode, Ctrl + click on empty ground (not on an icon) opens a place window: biome, alt biome, weather and coordinates; a plain click on empty ground opens nothing
- [ ] #2 For an alt biome, the window shows what makes it different from the plain biome, the enemies that spawn there with their icons and names first (DRAFT-11)
- [ ] #3 On a touch screen a tap on empty ground opens the window, and it also carries the square's activity when an Activity layer is on
- [ ] #4 Clicking an icon, with or without Ctrl, still opens that icon's window or nothing, never the place window
- [ ] #5 On macOS, where Ctrl + click is a right click (the new-pin form), the window opens with another key and the new-pin form still works
- [ ] #6 Written per decision-2; PATCHES.md updated
- [ ] #7 A short line under the Alt biomes switch in the Layers panel says "Ctrl + click the map for more info" (naming the Mac's key on a Mac)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Carried over from DRAFT-11 (archived 2026-12-07)

DRAFT-11 asked for a way to see what makes each alt biome different; the place window is where it is shown.

### What the map has today

- Upstream stripes the game's alt biomes over the map (Layers: Alt biomes; `web/js/layers/ground.js` AltBiomeGL, with a key of the ones this world has) and names the one under the cursor in the biome chip at the bottom left (`web/js/biomehover.js`). Neither says how an alt biome differs from its plain biome. Server side: `src/World/BiomeMap.cs` (data/biomes.json, alt names).
- The server would have to send the differences: a new field in data/biomes.json, or a new endpoint.

### From the game's data (Valheim 1.0.32 code and assets, 2026-12-06)

- 35 alt biomes (`AltBiomeList`, class `AltBiome`). What one can change: extra spawners (full spawn entries: creature, levels, group, chance, time of day, world keys) and blocked ones (`m_spawn`, `m_blockSpawnNames`); the star chance (`m_levelUpChanceMultiplier`); vegetation added or blocked; locations added or blocked; weather added, blocked or forced; music; ground texture.
- In the 1.0.32 data, everything is spawns, star chance, vegetation and locations. Only Dark Meadows touches weather (it blocks clear, light rain and Deep Forest mist); none forces music, weather or texture.
- Examples: Ruin Black Forest adds ruined stone walls and ghost skulls, and more StoneTowerRuins09 towers; no spawn change. Root Black Forest adds wild tentaroots and extra greydwarf brutes (1-3 stars), blocks the skeleton spawner, and adds greydwarf roots.
- So it is not only enemy spawners, as the user first understood it; upstream's own comment says "their own creatures, plants and places". Some alt biomes change no spawns at all.
- Players never see these names: the prefixes and suffixes that would show them are empty on all 35, so the game says "Black Forest" (the internal name shows only in debug mode). It does show a "biome found" message on first entering a sector with alts. So the map's alt biome names come from internal data.
- Not in the save: worked out again at every world load from the seed and the game version's data (`AltBiomeWorldData`: biome sectors flood-filled from a 12 m grid, alts assigned with a seeded random). So they can move between game versions (1.0.30 and 1.0.31 placed three differently).
- Readable on the server at runtime, all public fields: definitions in `AltBiomeList.m_altBiomes`; per position `WorldGenerator.instance.GetBiomeSector(pos).AltBiomes`; all sectors in `ZNet.World.m_biomeData.Sectors`.
- Spawns apply when any of a zone's four corners is in the sector, so spawn effects reach about one zone (64 m) past the sector's edge.

### Ways to open it the user weighed before the place window was agreed

- Click or double-click on the biome: clashes with clicking icons, too easy to hit one by mistake. (This is why the place window opens on Ctrl + click, not a plain click: user, 2026-12-07.)
- Click the biome chip at the bottom left: the chip shows the biome under the cursor, so moving the mouse to it changes it.
- A static info tab somewhere: divorced from the place it describes.
- Not taken up: the details on the chip after the cursor rests on an alt biome, or while a key is held; a hover card after a short dwell; each entry of the Alt biomes key in the Layers panel opening its details, with hovering the entry highlighting that variant on the map.

## How it opens: Ctrl + click (user, 2026-12-07)

- The place window opens on Ctrl + click on empty ground, not on a plain click. TASK-49's proposal said a plain click; the user had read its Click section as continuing the "Ctrl + hover" one, and a plain click on the biome is what they had ruled out as too easy to hit by mistake.
- A plain click on empty ground does nothing in the tooltip mode. The clicks that stay (portal, pin, base, player) are plain clicks on their icons, unchanged.
- Touch screens have no Ctrl: a tap on empty ground opens it there, as in TASK-49's notes.
- To settle when it is built: on macOS Ctrl + click is a right click, which opens the new-pin form (upstream, `app.js` contextmenu), so a Mac needs another key (Cmd, say). And holding Ctrl with an Activity layer on shows the square's activity tooltip (TASK-49.3) at the spot being clicked, so the two have to sit together or the tooltip gives way when the window opens.

Hint line (user, 2026-12-07): the Ctrl + click hint probably goes under the Alt biomes switch, as "Hold Ctrl over a square for more info" goes in the Activity section (TASK-49.3). The place window works on every biome and whether the Alt biomes layer is on or not, so the line says more than its place suggests; the user accepts that. Placement to be confirmed when it is seen on the page.

From TASK-49.3 (2026-12-10): until this window exists, a tap on ground with no marker pins the activity tooltip (tooltip-mode.js onClick, `activityThings(cp, { rest: false })`), and the Activity card's hint reads "Tap a square for more info" on touch screens (activity-tip.js). Criterion 3 here replaces both. `activityAt` in activity-tip.js gives the square's activity as HTML for the window.
<!-- SECTION:NOTES:END -->
