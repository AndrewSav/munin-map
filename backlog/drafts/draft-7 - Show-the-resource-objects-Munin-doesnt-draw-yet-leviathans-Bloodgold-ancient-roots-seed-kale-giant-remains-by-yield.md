---
id: DRAFT-7
title: >-
  Show the resource objects Munin doesn't draw yet: leviathans, Bloodgold,
  ancient roots, seed kale, giant remains by yield
status: Draft
assignee: []
created_date: '2026-11-21T10:00:00Z'
updated_date: '2026-12-17T05:44:37Z'
labels:
  - plugin
  - web
dependencies: []
type: feature
ordinal: 25000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Other Valheim maps show resource spots that Munin doesn't: Leviathan, Gold, Kale seeds, Ancient root, Giant remains, Black metal. Munin draws a world object only if its prefab name matches a rule in the vegetation classifier (`src/Tiles/Vegetation.cs`, around line 377). Anything else is filed as `None` and not drawn. The test world's `vegetation-kinds.txt` lists `leviathan` (7) and `blackmetalscrap` (4) as `None`, for example.

What each one is (from the 1.0.21 game data and English text, not checked in game):
- **Leviathan** (`leviathan`, Ocean, about 1 in 100 ocean zones): a barnacle-covered sea creature, hover text "Abyssal Barnacle". Mined from a boat for Chitin before it sinks.
- **Lava Leviathan** (`LeviathanLava`, Ashlands): a location, not vegetation; the game plans up to 100. Its back is covered in Flametal ore. The old flametal meteorite (`MineRock_Meteorite`) is no longer placed, so this is the flametal source to show, along with Charred fortress loot.
- **Bloodgold**, the Deep North gold. Two sources:
  - `goldvein` (needs a tier-5 hit: Battering Ram, Catapult or Explosive Payload);
  - frozen troll corpses (`DN_gammeltroll*`, `TrollFrost_Frac`; tier-6, Fader's Ember Charge only).
  - Both give Petrified Tissue (`GoldOre`).
- **Seed kale** (`Pickable_SeedKale`, Deep North): wild seed kale. Deep North village granaries (`northvillage_granary`) give seeds too.
- **Ancient root** (`YggdrasilRoot`, Mistlands, 2-4 per area): a Sap Extractor goes on it for Sap. It can't be broken.
- **Giant remains** (Mistlands, `giant_*`). Munin already draws them, as "Giant bones" under Rocks. Split by what they give:
  - the ribs and skulls give Black Marble;
  - the helmets and swords give Copper and Iron Scrap.
- **Black metal:** on other maps it marks a Fuling village. Munin already marks Fuling camps (`src/World/Markers.cs:447`), so nothing is missing there.

The local server has a fully generated copy of the world (TASK-27, `patches-tools/local-test/README.md`, "A fully generated world"), so every biome can be checked there. Only objects in generated zones are drawn; predicting ungenerated ones is TASK-4.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Leviathans, ancient roots, Bloodgold sources and seed kale each have their own entry in the map's layer panel, with a name saying what they give, and are drawn where the save has them
- [ ] #2 Lava Leviathans are shown, as a marker or in the layer panel, named as a Flametal source
- [ ] #3 Giant remains are split by yield: bones (Black Marble) and helmets and swords (Copper and Iron Scrap) can be shown and hidden separately
- [ ] #4 Every new rule matches the exact prefab names, checked against a save where those zones are generated, and no object that was drawn before changes kind by accident
- [ ] #5 The new names live in a file of ours, with one marked hook into the upstream classifier (decision-2)
- [ ] #6 `PATCHES.md` has an entry for this change: what changes for players and admins, and how it differs from upstream
- [ ] #7 Sulfur arches, volture nests, the Places of Mystery and Charred ruins are shown as location markers, named by what they give (sulfur, volture eggs, molten cores, vineberries and fiddleheads)
- [ ] #8 Unstable lava rock (proustite powder) has its own entry in the layer panel
- [ ] #9 Greydwarf camps are shown as location markers, named as a source of ancient seeds
- [ ] #10 Where the save has them, a location's popup says whether its boss-item object is still there: totem poles in Fuling villages and stone towers, the bell fragment altar in Charred fortresses, sealbreaker crystals in infested mines
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Scope check against what Munin already shows (2026-11-22, from `src/World/Markers.cs` location names and `web/js/vegpack.js` vegetation kinds), against the game's own resource objects (Valheim 1.0.21).
<!-- SECTION:NOTES:END -->
