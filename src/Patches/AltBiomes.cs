// patches: TASK-49.4. What each of the game's alt biomes changes, for the map's place window
// (fork only, see PATCHES.md; the page: web/js/patches/place-window.js).
//
// Upstream draws the alt biomes and names the one under the cursor ("Ruin Black Forest"), from the
// game's own data. This sends the rest of that data: the creatures an alt biome adds (with the
// levels, group size and time of day of each spawner) and the spawners it blocks, its star chance,
// the vegetation and locations it adds or blocks, and its weather. All public fields of AltBiome,
// read once on the main thread after the world has loaded (prefabs can't be read off it).
// Served as data/altbiomes.json: the same for everyone, as the names upstream already sends.
using System;
using System.Collections;
using System.Collections.Generic;
using MuninMap.Util;
using MuninMap.World;
using UnityEngine;
using WebSocketSharp.Server;

namespace MuninMap.Patches
{
    internal static class AltBiomes
    {
        private static volatile string json;

        public static bool Handle(HttpRequestEventArgs e, string path, bool post)
        {
            if (path != "/data/altbiomes.json" || post) return false;
            return Access.Json(e, 200, json ?? "{\"ready\":false}");
        }

        // started with the plugin's other loops (MuninMap.cs, one line): waits for the game's data
        public static IEnumerator Build()
        {
            for (int i = 0; i < 600; i++)
            {
                if (ZNetScene.instance != null && ZoneSystem.instance != null && AltBiomeList.m_altBiomes != null && AltBiomeList.m_altBiomes.Count > 0) break;
                yield return new WaitForSeconds(1f);
            }
            yield return new WaitForSeconds(5f);   // (the item icons and names are made at start-up too)
            try { json = Make(); }
            catch (Exception ex) { ZLog.LogWarning("MuninMap: alt biome details not read: " + ex.Message); json = "{\"ready\":true,\"alts\":[]}"; }
        }

        private static string Make()
        {
            // the plain biomes' spawners by name, for the ones an alt biome blocks
            var byName = new Dictionary<string, SpawnSystem.SpawnData>();
            try
            {
                var ss = ZoneSystem.instance.m_zoneCtrlPrefab != null ? ZoneSystem.instance.m_zoneCtrlPrefab.GetComponent<SpawnSystem>() : null;
                if (ss != null)
                    foreach (var l in ss.m_spawnLists)
                        if (l != null && l.m_spawners != null)
                            foreach (var s in l.m_spawners)
                                if (s != null && !string.IsNullOrEmpty(s.m_name) && !byName.ContainsKey(s.m_name)) byName[s.m_name] = s;
            }
            catch { }

            var vegByName = new Dictionary<string, GameObject>();
            try
            {
                foreach (var v in ZoneSystem.instance.m_vegetation)
                    if (v != null && v.m_prefab != null && !string.IsNullOrEmpty(v.m_name) && !vegByName.ContainsKey(v.m_name)) vegByName[v.m_name] = v.m_prefab;
            }
            catch { }

            var j = new JsonWriter(65536);
            j.BeginObject().Prop("ready", true);
            // what spawns in each plain biome: the game's own spawners, under each biome they name
            j.Key("biomes").BeginObject();
            foreach (Heightmap.Biome b in Enum.GetValues(typeof(Heightmap.Biome)))
            {
                if (b == Heightmap.Biome.None || b == Heightmap.Biome.All) continue;
                string bn = Tiles.Palette.BiomeName((int)b);
                if (string.IsNullOrEmpty(bn) || bn == "Unknown") continue;
                j.Key(bn).BeginArray();
                foreach (var s in byName.Values)
                    if (s.m_enabled && s.m_prefab != null && (s.m_biome & b) != 0) Spawner(j, s);
                j.End();
            }
            j.End();
            j.Key("alts").BeginArray();
            foreach (var a in AltBiomeList.m_altBiomes)
            {
                if (a == null || !a.m_enabled || string.IsNullOrEmpty(a.m_name)) continue;
                j.BeginObject().Prop("name", a.m_name.Trim()).Prop("stars", a.m_levelUpChanceMultiplier, 2);
                j.Key("spawns").BeginArray();
                foreach (var s in a.m_spawn) if (s != null && s.m_enabled && s.m_prefab != null) Spawner(j, s);
                j.End();
                j.Key("blocked").BeginArray();
                foreach (var n in a.m_blockSpawnNames)
                {
                    if (string.IsNullOrEmpty(n)) continue;
                    // a spawner's name, which is often its creature's prefab name too
                    GameObject go = byName.TryGetValue(n, out var s) ? s.m_prefab : null;
                    if (go == null) try { go = ZNetScene.instance.GetPrefab(n); } catch { }
                    var c = go != null ? go.GetComponent<Character>() : null;
                    j.BeginObject().Prop("id", n).Prop("name", c != null ? Live.WorldEvents.Localize(c.m_name, go.name) : n);
                    string icon = go != null ? Trophy(go) : null;
                    if (icon != null) j.Prop("icon", icon);
                    j.End();
                }
                j.End();
                var addVeg = new List<GameObject>();
                foreach (var v in a.m_addVegetation) if (v != null && v.m_enable && v.m_prefab != null) addVeg.Add(v.m_prefab);
                Things(j, "addVeg", addVeg, null);
                // (a blocked one is named by its entry in the game's vegetation list)
                var blockVeg = new List<GameObject>();
                var unknown = new List<string>();
                foreach (var n in a.m_blockVegetationNames)
                {
                    if (string.IsNullOrEmpty(n)) continue;
                    if (vegByName.TryGetValue(n, out var go)) blockVeg.Add(go); else unknown.Add(n);
                }
                Things(j, "blockVeg", blockVeg, unknown);
                Names(j, "addLoc", a.m_addLocations, l => l != null && l.m_enable ? (string.IsNullOrEmpty(l.m_prefabName) ? l.m_name : l.m_prefabName) : null);
                Names(j, "blockLoc", a.m_blockLocationNames, n => n);
                Names(j, "addEnv", a.m_addEnvironments, v => v?.m_environment);
                Names(j, "blockEnv", a.m_blockEnvironments, n => n);
                if (!string.IsNullOrEmpty(a.m_forceEnvironment)) j.Prop("forceEnv", a.m_forceEnvironment);
                j.End();
            }
            j.End().End();
            return j.ToString();
        }

        // What a thing the game scatters is, for a reader: {n: the game's name for it where it has one
        // (what its hover text says, the item a pickable gives, a build piece's name), k: the map's
        // vegetation kind otherwise (Vegetation.ClassifyName: the page has names for those), p: the
        // prefab, hatch: the creature that comes out of it when a player is near}. Same-named once.
        private static void Things(JsonWriter j, string key, List<GameObject> list, List<string> unknown)
        {
            var seen = new HashSet<string>();
            j.Key(key).BeginArray();
            foreach (var go in list)
            {
                string name = null, hatch = null; int kind = 0;
                try
                {
                    var hover = go.GetComponent<HoverText>();
                    if (hover != null && !string.IsNullOrEmpty(hover.m_text)) name = Live.WorldEvents.Localize(hover.m_text, null);
                    if (string.IsNullOrEmpty(name))
                    {
                        var pick = go.GetComponent<Pickable>();
                        var item = pick != null && pick.m_itemPrefab != null ? pick.m_itemPrefab.GetComponent<ItemDrop>() : null;
                        if (item?.m_itemData?.m_shared != null) name = Live.WorldEvents.Localize(item.m_itemData.m_shared.m_name, null);
                    }
                    if (string.IsNullOrEmpty(name))
                    {
                        var piece = go.GetComponent<Piece>();
                        if (piece != null && !string.IsNullOrEmpty(piece.m_name)) name = Live.WorldEvents.Localize(piece.m_name, null);
                    }
                    if (name != null && name.StartsWith("$", StringComparison.Ordinal)) name = null;   // a text the server has no words for
                    if (string.IsNullOrEmpty(name)) kind = (int)Tiles.Vegetation.ClassifyName(go.name.ToLowerInvariant()).kind;
                    var egg = go.GetComponentInChildren<EggHatch>(true);
                    var ch = egg != null && egg.m_spawnPrefab != null ? egg.m_spawnPrefab.GetComponent<Character>() : null;
                    // (what comes out is often a spawner that puts the creature there)
                    var cs = ch == null && egg != null && egg.m_spawnPrefab != null ? egg.m_spawnPrefab.GetComponentInChildren<CreatureSpawner>(true) : null;
                    if (cs != null && cs.m_creaturePrefab != null) ch = cs.m_creaturePrefab.GetComponent<Character>();
                    if (ch != null) hatch = Live.WorldEvents.Localize(ch.m_name, ch.gameObject.name);
                }
                catch { }
                string id = (string.IsNullOrEmpty(name) ? (kind > 0 ? "k" + kind : go.name) : name) + "|" + hatch;
                if (!seen.Add(id)) continue;
                j.BeginObject().Prop("p", go.name);
                if (!string.IsNullOrEmpty(name)) j.Prop("n", name);
                if (kind > 0) j.Prop("k", kind);
                if (hatch != null) j.Prop("hatch", hatch);
                j.End();
            }
            if (unknown != null) foreach (var n in unknown) if (seen.Add(n)) j.BeginObject().Prop("p", n).End();
            j.End();
        }

        // a list as names with how many times each comes: [["Rock_3", 2], ...]
        private static void Names<T>(JsonWriter j, string key, List<T> list, Func<T, string> name)
        {
            var count = new Dictionary<string, int>();
            var order = new List<string>();
            if (list != null)
                foreach (var v in list)
                {
                    string n = null;
                    try { n = name(v); } catch { }
                    if (string.IsNullOrEmpty(n)) continue;
                    if (count.ContainsKey(n)) count[n]++; else { count[n] = 1; order.Add(n); }
                }
            j.Key(key).BeginArray();
            foreach (var n in order) j.BeginArray().Value(n).Value(count[n]).End();
            j.End();
        }

        private static void Spawner(JsonWriter j, SpawnSystem.SpawnData s)
        {
            var go = s.m_prefab;
            var c = go.GetComponent<Character>();
            string name = c != null ? Live.WorldEvents.Localize(c.m_name, go.name) : go.name;
            j.BeginObject().Prop("id", s.m_name ?? "").Prop("prefab", go.name).Prop("name", name).Prop("creature", c != null);
            string icon = Trophy(go);
            if (icon != null) j.Prop("icon", icon);
            j.Prop("minLevel", s.m_minLevel).Prop("maxLevel", s.m_maxLevel).Prop("groupMin", s.m_groupSizeMin).Prop("groupMax", s.m_groupSizeMax)
             .Prop("day", s.m_spawnAtDay).Prop("night", s.m_spawnAtNight).Prop("max", s.m_maxSpawned).Prop("chance", s.m_spawnChance, 1).Prop("every", s.m_spawnInterval, 0);
            if (!string.IsNullOrEmpty(s.m_requiredGlobalKey)) j.Prop("key", s.m_requiredGlobalKey);
            if (!string.IsNullOrEmpty(s.m_requiredPersistentEvent)) j.Prop("event", s.m_requiredPersistentEvent);
            if (s.m_requiredEnvironments != null && s.m_requiredEnvironments.Count > 0)
            {
                j.Key("env").BeginArray();
                foreach (var e in s.m_requiredEnvironments) j.Value(e);
                j.End();
            }
            j.End();
        }

        // the trophy a creature drops, whose icon stands for it (as Creatures.Look)
        private static string Trophy(GameObject go)
        {
            try
            {
                var drops = go.GetComponent<CharacterDrop>();
                if (drops == null || drops.m_drops == null) return null;
                foreach (var d in drops.m_drops)
                {
                    var item = d != null && d.m_prefab != null ? d.m_prefab.GetComponent<ItemDrop>() : null;
                    if (item?.m_itemData?.m_shared == null || item.m_itemData.m_shared.m_itemType != ItemDrop.ItemData.ItemType.Trophy) continue;
                    return ItemIcons.Safe(d.m_prefab.name);
                }
            }
            catch { }
            return null;
        }
    }
}
