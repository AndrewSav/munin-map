// patches: TASK-43. Living bosses and big enemies with their current health (fork only, see PATCHES.md).
//
// The server has every creature's position and health in its object table (ZDOs), loaded or not.
// Which of them are ours comes from the world sweep (WorldSweep.cs, one line) and, for new ones, from
// every object a player's game sends (ArrivePatch, as Legacy/Vehicles.cs does).
//
// Health of one nobody is near: the game stops updating it, and heals it in one go when a player comes
// back (BaseAI.UpdateRegeneration: max / m_regenAllHPTime for each second of world time since the
// stored lastWorldTime). Now() does the same sum, so the map shows what a player would find. World time
// stands still while the server is empty, and so does the healing.
//
// Served as data/creatures.json, filtered by explored ground for each viewer (everything in the spoiler
// view). Not over the websocket: that sends everyone the same. The page asks every couple of seconds
// while one of its switches is on (web/js/patches/creatures.js); while nobody asks, the loop only
// forgets the dead now and then.
using System;
using System.Collections;
using System.Collections.Generic;
using HarmonyLib;
using MuninMap.Util;
using MuninMap.World;
using UnityEngine;
using WebSocketSharp.Server;

namespace MuninMap.Patches
{
    internal static class Creatures
    {
        // prefab -> the page's type (a checklist entry: creatures.js has the same names), the name shown
        // when it isn't the type's, and whether it's a boss. Kept by hand: the game flags no mini-boss
        // (Character.m_boss), and has no notion of a big enemy.
        private sealed class Kind
        {
            public string type, name; public bool boss;
            public bool looked; public float maxHealth, regenTime; public string icon;   // from the prefab
        }
        private static readonly Dictionary<int, Kind> kinds = new Dictionary<int, Kind>();

        private static void Add(bool boss, string type, params string[] prefabs)
        {
            foreach (var p in prefabs) kinds[p.GetStableHashCode()] = new Kind { type = type, name = type, boss = boss };
        }
        private static void Named(string type, string name, params string[] prefabs)
        {
            foreach (var p in prefabs) kinds[p.GetStableHashCode()] = new Kind { type = type, name = name, boss = true };
        }

        static Creatures()
        {
            Add(true, "Eikthyr", "Eikthyr");
            Add(true, "The Elder", "gd_king");
            Add(true, "Bonemass", "Bonemass");
            Add(true, "Moder", "Dragon");
            Add(true, "Yagluth", "GoblinKing");
            Add(true, "The Queen", "SeekerQueen");
            Add(true, "Fader", "Fader");
            Add(true, "Kall Fimbulbringer", "FrozenKing", "FrozenKing_p2", "FrozenKing_p3");
            Add(true, "Brenna", "Skeleton_Hildir", "Skeleton_Hildir_nochest");
            Add(true, "Geirrhafa", "Fenring_Cultist_Hildir", "Fenring_Cultist_Hildir_nochest");
            Add(true, "Zil & Thungr", "GoblinBruteBros", "GoblinBruteBros_nochest");
            Named("Zil & Thungr", "Zil", "GoblinShaman_Hildir", "GoblinShaman_Hildir_nochest");
            Named("Zil & Thungr", "Thungr", "GoblinBrute_Hildir");
            Add(true, "Lord Reto", "Charred_Melee_Dyrnwyn");

            Add(false, "Bear", "Bjorn", "Bjorn_sleeping");
            Add(false, "Troll", "Troll", "Troll_sleeping");
            Add(false, "Abomination", "Abomination");
            Add(false, "Writhan", "Writhan");
            Add(false, "Vile", "Unbjorn");
            Add(false, "Lox", "Lox");
            Add(false, "Serpent", "Serpent");
            Add(false, "Gjall", "Gjall");
            Add(false, "Seeker Soldier", "SeekerBrute");
            Add(false, "Fallen Valkyrie", "FallenValkyrie");
            Add(false, "Morgen", "Morgen", "Morgen_NonSleeping");
            Add(false, "Barka", "Barka");
            Add(false, "Gammeltroll", "TrollFrost");
            Add(false, "Moose", "Moose");
            Add(false, "Krigen", "JotunWarrior", "JotunWarriorDualWield");
            Add(false, "Hexen", "JotunWitch");
        }

        // ---- which ones live (main thread)

        private static readonly HashSet<ZDOID> living = new HashSet<ZDOID>();

        // every object of the world sweep, and every one a player's game sends: one lookup for the rest
        public static void Observe(ZDO zdo, int prefab)
        {
            if (kinds.ContainsKey(prefab)) living.Add(zdo.m_uid);
        }

        [HarmonyPatch(typeof(ZDOMan), nameof(ZDOMan.AddIfPortal))]
        private static class ArrivePatch
        {
            private static void Postfix(ZDO zdo, int prefabHash)
            {
                if (prefabHash != 0 && zdo != null) Observe(zdo, prefabHash);
            }
        }

        // ---- a snapshot of them, for the web server's threads

        private struct One
        {
            public string id, icon; public Kind kind; public float x, z, hp, max, rate; public int stars; public bool near; public double since;
        }
        private sealed class Snapshot { public One[] all = new One[0]; public bool paused; public DateTime at; }
        private static volatile Snapshot snapshot = new Snapshot();
        private static long askedTicks;   // when a browser last asked (UtcNow ticks)

        private const int FreshSeconds = 5, AskedSeconds = 10, PruneSeconds = 60;

        public static IEnumerator Loop()
        {
            while (true)
            {
                var now = DateTime.UtcNow;
                bool asked = (now - new DateTime(System.Threading.Interlocked.Read(ref askedTicks), DateTimeKind.Utc)).TotalSeconds < AskedSeconds;
                if (asked || (now - snapshot.at).TotalSeconds > PruneSeconds)
                {
                    try { Take(now); }
                    catch (Exception e) { if (MuninConfig.DEBUG) ZLog.LogWarning("MuninMap: creatures: " + e.Message); }
                }
                yield return new WaitForSeconds(1f);
            }
        }

        private static readonly List<ZDOID> gone = new List<ZDOID>();

        private static void Take(DateTime utc)
        {
            if (ZDOMan.instance == null || ZNet.instance == null || ZNetScene.instance == null) return;
            double time = ZNet.instance.GetTimeSeconds();
            var list = new List<One>(living.Count);
            gone.Clear();
            foreach (var id in living)
            {
                var zdo = ZDOMan.instance.GetZDO(id);
                if (zdo == null || !zdo.IsValid() || !kinds.TryGetValue(zdo.GetPrefab(), out var k)) { gone.Add(id); continue; }
                if (zdo.GetBool(ZDOVars.s_tamed) || zdo.GetBool(ZDOVars.s_eventCreature)) continue;   // someone's lox; a raid's, gone with it
                Look(k, zdo.GetPrefab());
                float max = zdo.GetFloat(ZDOVars.s_maxHealth, k.maxHealth);   // (star levels are in it)
                if (max <= 0f) continue;
                float stored = zdo.GetFloat(ZDOVars.s_health, max);            // (not kept while it's full)
                if (stored <= 0f) continue;                                    // dying
                long last = zdo.GetLong(ZDOVars.s_worldTimeHash, 0L);
                double since = last > 0L ? Math.Max(0.0, time - last / (double)TimeSpan.TicksPerSecond) : 0.0;
                float rate = k.regenTime > 0f ? max / k.regenTime : 0f;
                var p = zdo.GetPosition();
                list.Add(new One
                {
                    id = id.ToString(), icon = k.icon, kind = k, x = p.x, z = p.z, max = max, rate = rate,
                    hp = Now(stored, max, rate, since), since = since,
                    stars = Math.Max(0, zdo.GetInt(ZDOVars.s_level, 1) - 1),
                    near = zdo.HasOwner() && ZNet.instance.GetPeer(zdo.GetOwner()) != null,   // a player's game is running it
                });
            }
            foreach (var id in gone) living.Remove(id);
            snapshot = new Snapshot { all = list.ToArray(), paused = ZNet.instance.GetNrOfPlayers() == 0, at = utc };
        }

        // BaseAI.UpdateRegeneration and Character.Heal (watched in patches-tools/game-update/watch.txt)
        private static float Now(float stored, float max, float rate, double since) => (float)Math.Min(max, stored + rate * since);

        // what the prefab says: health, healing, and the trophy it drops, whose icon stands for it
        private static void Look(Kind k, int prefab)
        {
            if (k.looked) return;
            k.looked = true;
            var go = ZNetScene.instance.GetPrefab(prefab);
            var c = go != null ? go.GetComponent<Character>() : null;
            if (c == null) return;
            k.maxHealth = c.m_health; k.regenTime = c.m_regenAllHPTime;
            var drops = go.GetComponent<CharacterDrop>();
            if (drops == null || drops.m_drops == null) return;
            foreach (var d in drops.m_drops)
            {
                var item = d != null && d.m_prefab != null ? d.m_prefab.GetComponent<ItemDrop>() : null;
                if (item?.m_itemData?.m_shared == null || item.m_itemData.m_shared.m_itemType != ItemDrop.ItemData.ItemType.Trophy) continue;
                k.icon = ItemIcons.Safe(d.m_prefab.name);
                return;
            }
        }

        // ---- data/creatures.json, before upstream's routing (from Access.Handle): true when answered here

        public static bool Handle(HttpRequestEventArgs e, string path, bool post)
        {
            if (path != "/data/creatures.json" || post) return false;
            System.Threading.Interlocked.Exchange(ref askedTicks, DateTime.UtcNow.Ticks);
            var s = snapshot;
            // nobody asked for a while: the loop takes a new one within a second, the page asks again
            if ((DateTime.UtcNow - s.at).TotalSeconds > FreshSeconds) return Access.Json(e, 200, "{\"wait\":true}");
            bool all = Spoilers.Requested;
            var j = new JsonWriter(256 + s.all.Length * 160);
            j.BeginObject().Prop("paused", s.paused).Key("creatures").BeginArray();
            foreach (var c in s.all)
            {
                if (!all && !Fog.IsExplored(c.x, c.z)) continue;
                j.BeginObject().Prop("id", c.id).Prop("type", c.kind.type).Prop("name", c.kind.name).Prop("boss", c.kind.boss)
                 .Prop("x", c.x, 1).Prop("z", c.z, 1).Prop("hp", c.hp, 1).Prop("max", c.max, 1).Prop("rate", c.rate, 5)
                 .Prop("near", c.near).Prop("since", c.since, 0);
                if (c.stars > 0) j.Prop("stars", c.stars);
                if (!string.IsNullOrEmpty(c.icon)) j.Prop("icon", c.icon);
                j.End();
            }
            j.End().End();
            return Access.Json(e, 200, j.ToString());
        }
    }
}
