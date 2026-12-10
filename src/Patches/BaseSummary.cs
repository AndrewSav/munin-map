// patches: TASK-49.5. What a player base is built of, for the tooltip mode's base window (fork only,
// see PATCHES.md; the page: web/js/patches/base-window.js).
//
// A base is upstream's (Structures.ComputeBases: player-built pieces in 64 m cells, neighbouring busy
// cells joined, the cluster's centroid). The same clustering is done again here over the sweep's
// pieces (Structures.AllPieces, one marked line there), the cluster whose centroid is the asked one
// is found, and its pieces are counted by kind under the names players see in the game: each piece
// prefab's Piece.m_name, put into English by the game's own Localization (Live.WorldEvents.Localize),
// with its build menu category and whether it is a crafting station or an upgrade of one. The names
// are read once on the main thread (prefabs), the counts on the web thread from the sweep's arrays.
// Served as data/base.json?x=&z=, only for a base on explored ground (as its marker).
using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using MuninMap.Util;
using MuninMap.World;
using UnityEngine;
using WebSocketSharp.Server;

namespace MuninMap.Patches
{
    internal static class BaseSummary
    {
        private sealed class Kind { public string name, cat, station; }   // station: for an upgrade, the station it belongs to
        private static volatile Dictionary<int, Kind> kinds;

        // started with the plugin's other loops (MuninMap.cs, one line)
        public static IEnumerator Build()
        {
            for (int i = 0; i < 600 && (ZNetScene.instance == null || ObjectDB.instance == null || ObjectDB.instance.m_items.Count == 0); i++) yield return new WaitForSeconds(1f);
            yield return new WaitForSeconds(5f);
            var map = new Dictionary<int, Kind>();
            try
            {
                foreach (var go in ZNetScene.instance.m_prefabs)
                {
                    var piece = go != null ? go.GetComponent<Piece>() : null;
                    if (piece == null || string.IsNullOrEmpty(piece.m_name)) continue;
                    string name = Live.WorldEvents.Localize(piece.m_name, null);
                    if (string.IsNullOrEmpty(name)) continue;   // no English for it: left out
                    var k = new Kind { name = name, cat = piece.m_category.ToString() };
                    var ext = go.GetComponent<StationExtension>();
                    if (ext != null && ext.m_craftingStation != null) k.station = Live.WorldEvents.Localize(ext.m_craftingStation.m_name, null);
                    if (go.GetComponent<CraftingStation>() != null) k.station = name;
                    map[go.name.GetStableHashCode()] = k;
                }
            }
            catch (Exception e) { ZLog.LogWarning("MuninMap: base summary names not read: " + e.Message); }
            kinds = map;
        }

        public static bool Handle(HttpRequestEventArgs e, string path, bool post)
        {
            if (path != "/data/base.json" || post) return false;
            var q = e.Request.QueryString;
            if (!float.TryParse(q["x"], NumberStyles.Float, CultureInfo.InvariantCulture, out float x) || !float.TryParse(q["z"], NumberStyles.Float, CultureInfo.InvariantCulture, out float z))
                return Access.Json(e, 400, "{\"error\":\"x and z\"}");
            var names = kinds;
            if (names == null) return Access.Json(e, 200, "{\"wait\":true}");
            if (!Spoilers.Requested && !Fog.IsExplored(x, z)) return Access.Json(e, 404, "{\"error\":\"no base there\"}");
            var counts = Count(x, z);
            if (counts == null) return Access.Json(e, 404, "{\"error\":\"no base there\"}");
            // by name: several prefabs can share one (the worn and the new of a piece)
            var byName = new Dictionary<string, (Kind k, int n)>();
            int total = 0, unnamed = 0;
            foreach (var kv in counts)
            {
                total += kv.Value;
                if (!names.TryGetValue(kv.Key, out var k)) { unnamed += kv.Value; continue; }
                byName.TryGetValue(k.name, out var have);
                byName[k.name] = (k, have.n + kv.Value);
            }
            var j = new JsonWriter(4096);
            j.BeginObject().Prop("pieces", total).Prop("unnamed", unnamed).Key("kinds").BeginArray();
            foreach (var v in byName.Values)
            {
                j.BeginObject().Prop("name", v.k.name).Prop("cat", v.k.cat).Prop("n", v.n);
                if (v.k.station != null) j.Prop("station", v.k.station);
                j.End();
            }
            j.End().End();
            return Access.Json(e, 200, j.ToString());
        }

        // the pieces of the base whose centroid is at x,z, counted by prefab; null when there is none
        // (Structures.Bases: the same cells, the same joining, the same thresholds)
        private static Dictionary<int, int> Count(float x, float z)
        {
            const float CELL = 64f;
            int minPerCell = MuninConfig.BASE_MIN_PER_CELL, minPieces = MuninConfig.BASE_MIN_PIECES;
            var cells = new Dictionary<long, List<Structures.Piece>>();
            foreach (var p in Structures.AllPieces())
            {
                if (p.creator == 0L) continue;
                long key = ((long)(int)Math.Floor((p.x + 10240f) / CELL) << 32) | (uint)(int)Math.Floor((p.z + 10240f) / CELL);
                if (!cells.TryGetValue(key, out var l)) cells[key] = l = new List<Structures.Piece>();
                l.Add(p);
            }
            var busy = new HashSet<long>();
            foreach (var kv in cells) if (kv.Value.Count >= minPerCell) busy.Add(kv.Key);
            var seen = new HashSet<long>();
            var stack = new Stack<long>();
            Dictionary<int, int> best = null; double bestD = 3.0 * 3.0;   // the marker's centroid, to the decimetre it is sent with
            foreach (long start in busy)
            {
                if (seen.Contains(start)) continue;
                var part = new List<long>();
                stack.Push(start); seen.Add(start);
                while (stack.Count > 0)
                {
                    long k = stack.Pop();
                    part.Add(k);
                    int cx = (int)(k >> 32), cz = (int)(uint)(k & 0xffffffff);
                    for (int dx = -1; dx <= 1; dx++)
                        for (int dz = -1; dz <= 1; dz++)
                        {
                            if (dx == 0 && dz == 0) continue;
                            long nk = ((long)(cx + dx) << 32) | (uint)(cz + dz);
                            if (busy.Contains(nk) && !seen.Contains(nk)) { seen.Add(nk); stack.Push(nk); }
                        }
                }
                int n = 0; double sx = 0, sz = 0;
                foreach (long k in part) foreach (var p in cells[k]) { n++; sx += p.x; sz += p.z; }
                if (n < minPieces) continue;
                double d = (sx / n - x) * (sx / n - x) + (sz / n - z) * (sz / n - z);
                if (d > bestD) continue;
                bestD = d;
                best = new Dictionary<int, int>();
                foreach (long k in part) foreach (var p in cells[k]) { best.TryGetValue(p.prefab, out int c); best[p.prefab] = c + 1; }
            }
            return best;
        }
    }
}
