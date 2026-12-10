---
id: TASK-49.4
title: >-
  Tooltip mode: the place window, Ctrl + click on empty ground (biome, alt
  biome, weather)
status: Done
assignee:
  - '@claude'
created_date: '2026-12-06T09:51:58Z'
updated_date: '2026-12-10T07:53:00Z'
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
- [x] #1 In the tooltip mode, Ctrl + click on empty ground (not on an icon) opens a place window: biome, alt biome, weather and coordinates; a plain click on empty ground opens nothing
- [x] #2 For an alt biome, the window shows what makes it different from the plain biome, the enemies that spawn there with their icons and names first (DRAFT-11)
- [x] #3 On a touch screen a tap on empty ground opens the window, and it also carries the square's activity when an Activity layer is on
- [x] #4 Clicking an icon, with or without Ctrl, still opens that icon's window or nothing, never the place window
- [x] #5 On macOS, where Ctrl + click is a right click (the new-pin form), the window opens with another key and the new-pin form still works
- [x] #6 Written per decision-2; PATCHES.md updated
- [x] #7 A short line under the Alt biomes switch in the Layers panel says "Ctrl + click the map for more info" (naming the Mac's key on a Mac)
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Server: `src/Patches/AltBiomes.cs` (ours) reads the game's alt biome definitions once on the main thread and serves them as data/altbiomes.json; one marked line each in MuninMap.cs (start) and Access.cs (route, ours).
2. Page: `web/js/patches/place-window.js` (ours): the window from upstream's biome names (biomehover.js), its forecast for the weather, and the new feed. tooltip-mode.js opens it on Ctrl + click (Cmd on a Mac) on ground with no icon and on a tap on touch screens, where it also carries what grows there and the square's activity (replacing TASK-49.3's interim tap).
3. One marked line in ui.js for the hint under the Alt biomes switch.
4. Test in headless Chrome: every alt biome in the explored world, icons, touch, Mac keys, the new-pin form; PATCHES.md, release notes.
<!-- SECTION:PLAN:END -->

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

Built 2026-12-10.

Choices made while building:
- Weather is upstream's forecast for the plain biome ("Weather now"), not worked out for the spot: the game draws it per biome and time. An alt biome that changes the weather (only Dark Meadows in 1.0.32) says so in its own rows.
- A creature's icon is its trophy; one without a trophy (Root, Greyling) has none. Stars are the spawner's top level minus one.
- Vegetation and location names are the prefab names tidied ("Stone tower ruins sunk"), not the game's names.
- Unexplored ground: "Unexplored" and the coordinates only.
- While the window is open no tooltip shows at its spot, and the Ctrl activity tooltip stays away.
- Touch: a tap on ground with no icon opens the window, with what grows there (the list the tooltip would show) and the square's activity. A tap on an icon still shows its tooltip.
- Mac: Cmd + click (Ctrl + click there is the right click and still opens the new-pin form). Detected from navigator.platform.
- data/altbiomes.json is the same for everyone, like the alt biome names upstream already sends.

Checked in headless Chrome with GPU:
- Plain click on ground: nothing. Ctrl + click: Meadows / Black Forest with weather and coordinates.
- Every alt biome in the explored world opened: Peaceful Meadows (adds boar and deer groups, keeps out 11 creatures, fire flies), Root Black Forest (Root, Greydwarf Brute at night, no Skeleton), Menhir + Raspberry Meadows and Blueberry + Ruin Black Forest (two on one sector, a section each), Abomination Swamp. Icons shown.
- Ctrl + click on a read-only icon: no window. Unexplored ground: "Unexplored".
- Ctrl held over a Time spent square shows the activity tooltip; after Ctrl + click the window is open and the tooltip gone.
- Touch emulation: a tap on a square opens the window with the activity in it; a tap on an icon shows its tooltip, no window. Hints read "Tap the map for more info".
- navigator.platform set to a Mac: Ctrl + click opens nothing, Cmd + click opens the window, a right click opens the new-pin form, the hint reads "⌘ + click the map for more info".
- In a glide the window stayed within 3.5 px of its spot.

Not checked: a real Mac or phone; the alt biomes of the far biomes (none in the explored part of this world), though all 35 definitions are in the feed.

Follow-up 2026-12-10 (user: plain biomes should show things too; "Rock meadows" and "Greydwarf surprise" mean nothing):
- Every biome's window lists what spawns there, from the game's own spawners (data/altbiomes.json gained `biomes`: each biome's spawners), creatures only (no fish, birds or effects). An alt biome's window shows its differences first, then "And as in any <biome>" less the spawners it blocks. A spawner's notes also name the event it needs. The window scrolls when long.
- Scattered things are named by the game where it has a name (hover text, the item a pickable gives, a build piece's name), else by the map's vegetation kind (Boulder, Shrub, Stump), else the tidied prefab name; one that hatches a creature says so ("Large Bone (hides a Greydwarf)": that is what Greydwarf_Surprise is, the game shows it as a large bone). Rows renamed "More of" / "None of"; a thing an alt biome both removes and adds again is not listed as gone. Places by a small table of names (Ruined stone tower, Draugr village, Fuling village, Tar pit...).
- Still tidied prefab names, the game has no text for them: Greydwarf root, Stone wall ruin, Ghost skull, Fire flies, Statue evil, Lox ribs, Wooden path, Yggdrasil root.
Checked: Black Forest and Meadows list their spawners with notes; the alt biomes as before, with the new names.

Changed 2026-12-10 (user): a scattered thing with no game name and no map kind is left out of the window (Greydwarf root, Stone wall ruin, Ghost skull, Fire flies and the like: a tidied internal name is nothing a player can match to what they see), and so is a place not in the names table. The "(hides a Greydwarf)" note is removed, with the server code that worked it out. Root Black Forest now reads "More of: Large Bone", the name the game gives that object.

Changed 2026-12-10 (user: the "doesn't spawn here" list and the plain biome's list contradicted each other). Cause: an alt biome blocks spawners by exact name (SpawnSystem.UpdateSpawnList: m_blockSpawnNames.Contains(spawner.m_name)), its list is written for any biome, and several names in it match no spawner (Peaceful Meadows lists "Greydwarf_Shaman" and "Greydwarf_Elite"; the Meadows spawners are named "Greydwarf Shaman" and "Greydwarf Elite", so by the game's code they are not blocked; "Neck" matches neither "Neck lakes" nor "Neck IN RAIN"). Not tested in a running game. The window now shows the outcome: "Never here" lists only creatures whose every spawner in this biome is blocked and that nothing adds back (Peaceful Meadows: Skeleton, Draugr, Greyling), and "The rest of what spawns in <biome>" is the plain list less the blocked spawners, so no creature is in both.

Watched in a running game 2026-12-10 (a character in Peaceful Meadows, Eikthyr, The Elder and Bonemass beaten; the test helper's new `watch` command logged every creature within 120 m). Seen on Peaceful Meadows ground: Necks by day and night (27), Greydwarf Brutes (4) and Shamans (4) at night, lone Greydwarfs at night (3), big Boar and Deer herds; no Greyling and no Skeleton; a group of Draugr by day (12, with archers and an elite), taken to belong to a location there (not checked which). Wolves, Fulings, Lox, Deathsquitos, a bear and a drake were logged where the walk crossed other biomes.
- This matches the reading of the code: the misspelt block names (Greydwarf_Shaman, Greydwarf_Elite, Neck) block nothing; Greyling and Skeleton are blocked.
- The lone Greydwarfs come from the spawner "greydwarf After boss": group 2 to 3 but m_maxSpawned 1, and the game cuts a group to m_maxSpawned less those nearby (SpawnSystem.UpdateSpawnList), so it always places one. The window showed "2–3 at a time" for it: fixed, the group size shown is capped by m_maxSpawned (15 spawners across the biomes).
- The lists cover the biome's roaming spawners only; creatures of a location (a Draugr village) are not in them, so "Never here" overstates it. Renaming the headings ("Roams here", "No longer roams here") was offered to the user and is undecided.

Added 2026-12-10 (user): the window shows the weather now and up to three next changes with the minutes until each ("in 5 min: Clear"), or "no change for N min" when the forecast has none; from upstream's forecast (6 periods of about 11 min, so about an hour ahead), for the plain biome. Times count game seconds, as the Server tab's forecast does: sleeping skips ahead.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The place window: Ctrl + click on ground with no icon (Cmd on a Mac, a tap on touch screens) says what the spot is and what its alt biome changes.

- `src/Patches/AltBiomes.cs`: data/altbiomes.json, the game's alt biome definitions (spawners added and blocked with names and trophy icons, star chance, vegetation, locations, weather). Marked lines in MuninMap.cs and (ours) Access.cs.
- `web/js/patches/place-window.js`: the window and the hint under the Alt biomes switch (one marked line in ui.js); tooltip-mode.js opens it and keeps tooltips off it. On touch it carries the vegetation list and the square's activity.

Verified in headless Chrome on the copied world (all alt biomes explored there, icons, touch, Mac keys, new-pin form). PATCHES.md and release notes updated.
<!-- SECTION:FINAL_SUMMARY:END -->
