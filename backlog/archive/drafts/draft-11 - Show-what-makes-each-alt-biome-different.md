---
id: DRAFT-11
title: Show what makes each alt biome different
status: Draft
assignee: []
created_date: '2026-12-06T02:58:53Z'
updated_date: '2026-12-06T19:55:06Z'
labels:
  - web
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Upstream stripes the game's alt biomes over the map (Layers: Alt biomes; layers/ground.js AltBiomeGL, with a key of the ones this world has) and names the one under the cursor in the biome chip at the bottom left (biomehover.js). Neither says how an alt biome differs from its plain biome, so the stripes tell a viewer that something is different but not what.

Wanted: a way to see what actually differs for an alt biome, where it matters on the map. Some other Valheim maps show this as pop-up text for the biome.

What differs, to be found out first: the user's understanding is that it is only the enemy spawners (which creatures spawn there). Upstream's own comment says "their own creatures, plants and places". Check against the game (what the variant changes: spawn lists, vegetation, locations) and decide what is worth showing; the server would have to send it (a new field in data/biomes.json, or a new endpoint).

Options the user has considered and doesn't like:
- Click or double-click on the biome: clashes with clicking icons, too easy to hit one by mistake.
- Click the biome chip at the bottom left: the chip shows the biome under the cursor, so moving the mouse to it changes it.
- A static info tab somewhere: divorced from the place it describes.

Ideas still open (to weigh when this is picked up): the details on the chip itself after the cursor rests on an alt biome for a moment, or while a key is held, so the mouse never has to leave the spot; a hover card near the cursor after a short dwell, only over alt biome ground with the Alt biomes layer on; each entry of the Alt biomes key in the Layers panel opening its details, with hovering the entry highlighting that variant on the map.

Files: web/js/layers/ground.js (AltBiomeGL), web/js/biomehover.js, src/World/BiomeMap.cs (data/biomes.json, alt names).
<!-- SECTION:DESCRIPTION:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## From the game's data (Valheim 1.0.32 code and assets, 2026-12-06)

- 35 alt biomes (`AltBiomeList`, class `AltBiome`). What one can change: extra spawners (full spawn entries: creature, levels, group, chance, time of day, world keys) and blocked ones (`m_spawn`, `m_blockSpawnNames`); the star chance (`m_levelUpChanceMultiplier`); vegetation added or blocked; locations added or blocked; weather added, blocked or forced; music; ground texture.
- In the 1.0.32 data, everything is spawns, star chance, vegetation and locations. Only Dark Meadows touches weather (it blocks clear, light rain and Deep Forest mist); none forces music, weather or texture.
- Examples: Ruin Black Forest adds ruined stone walls and ghost skulls, and more StoneTowerRuins09 towers; no spawn change. Root Black Forest adds wild tentaroots and extra greydwarf brutes (1-3 stars), blocks the skeleton spawner, and adds greydwarf roots.
- Players never see these names: the prefixes and suffixes that would show them are empty on all 35, so the game says "Black Forest" (the internal name shows only in debug mode). It does show a "biome found" message on first entering a sector with alts. So the map's alt biome names come from internal data.
- Not in the save: worked out again at every world load from the seed and the game version's data (`AltBiomeWorldData`: biome sectors flood-filled from a 12 m grid, alts assigned with a seeded random). So they can move between game versions (1.0.30 and 1.0.31 placed three differently).
- Readable on the server at runtime, all public fields: definitions in `AltBiomeList.m_altBiomes`; per position `WorldGenerator.instance.GetBiomeSector(pos).AltBiomes`; all sectors in `ZNet.World.m_biomeData.Sectors`. So the server can send each variant's differences (a field in data/biomes.json, or a new endpoint).
- Spawns apply when any of a zone's four corners is in the sector, so spawn effects reach about one zone (64 m) past the sector's edge.

Built as part of TASK-49.4: the place window on empty ground shows what makes an alt biome different.

Archived 2026-12-07: built as part of TASK-49.4 (the place window), which now holds this draft's findings.
<!-- SECTION:NOTES:END -->
