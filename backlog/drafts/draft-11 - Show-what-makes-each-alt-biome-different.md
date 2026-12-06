---
id: DRAFT-11
title: Show what makes each alt biome different
status: Draft
assignee: []
created_date: '2026-12-06T02:58:53Z'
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
