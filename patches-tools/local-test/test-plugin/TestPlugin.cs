// The local test server's helper plugin (fork tooling, never shipped; see README.md next to this file).
//
// - Kit: each character that joins gets the items in BepInEx/config/test-kit.txt dropped at their feet,
//   15 s after they are in the world, once per character per server run. (A character is saved on the
//   player's PC, so the server can't put items in it; dropped items it can.)
// - Commands: lines written to BepInEx/config/test-commands.txt run within half a second, and the file
//   is deleted. Each line is one command:
//     kit                        everyone online gets the kit again
//     add <prefab> <x> <z> <health> <maxHealth> <level> <secondsAgo> <tamed 0|1> <event 0|1>
//                                a creature ZDO at x,z (health -1: the prefab's own)
//     hp <zdoid> <health>        set a ZDO's health (zdoid as "user:id", from the log)
//     move <zdoid> <x> <z>       move a ZDO
//     del <zdoid>                destroy a ZDO
//     save                       save the world now
//     raid <event> <x> <z>       start a raid there (the game's event names: army_eikthyr, army_theelder,
//                                army_bonemass, army_moder, army_goblin, foresttrolls, skeletons...)
//     raid stop                  end the raid going on
//   Results and errors go to the server log, prefixed "TEST".

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using BepInEx;
using UnityEngine;

[BepInPlugin("munin.patches.testhelper", "Munin test helper", "1.0.0")]
public class MuninTestHelper : BaseUnityPlugin
{
    private float next;
    private static string KitFile => Path.Combine(Paths.ConfigPath, "test-kit.txt");
    private static string CommandFile => Path.Combine(Paths.ConfigPath, "test-commands.txt");

    private void Update()
    {
        if (Time.unscaledTime < next) return;
        next = Time.unscaledTime + 0.5f;
        if (ZDOMan.instance == null || ZNet.instance == null) return;
        Kits();
        if (!File.Exists(CommandFile)) return;
        var lines = File.ReadAllLines(CommandFile);
        File.Delete(CommandFile);
        foreach (var l in lines)
        {
            var a = l.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);
            if (a.Length == 0 || a[0].StartsWith("#")) continue;
            try { Run(a); } catch (Exception e) { Logger.LogWarning("TEST " + l + ": " + e.Message); }
        }
    }

    // character name -> when their kit is due (-1: given this run)
    private readonly Dictionary<string, float> seen = new Dictionary<string, float>();

    private void Kits()
    {
        foreach (var p in ZNet.instance.GetPeers())
        {
            if (!p.IsReady() || p.m_characterID.IsNone()) continue;
            var z = ZDOMan.instance.GetZDO(p.m_characterID);
            if (z == null) continue;
            if (!seen.TryGetValue(p.m_playerName, out var t)) { seen[p.m_playerName] = Time.unscaledTime + 15f; continue; }
            if (t < 0 || Time.unscaledTime < t) continue;
            seen[p.m_playerName] = -1;
            if (!File.Exists(KitFile)) continue;
            var at = z.GetPosition();
            int n = 0;
            foreach (var line in File.ReadAllLines(KitFile))
            {
                var a = line.Split(new[] { ' ', '\t' }, StringSplitOptions.RemoveEmptyEntries);
                if (a.Length == 0 || a[0].StartsWith("#")) continue;
                try
                {
                    var pf = ObjectDB.instance.GetItemPrefab(a[0]) ?? throw new Exception("no such item");
                    var d = pf.GetComponent<ItemDrop>().m_itemData.Clone();
                    d.m_dropPrefab = pf;
                    // gear at its best quality (a club stays a club: it is the quality-1 test weapon)
                    if (d.m_shared.m_maxStackSize == 1 && a[0] != "Club") d.m_quality = d.m_shared.m_maxQuality;
                    d.m_durability = d.GetMaxDurability();
                    // in stacks the game allows (fine wood: 50 a stack, so 60 drops as 50 and 10)
                    int left = a.Length > 1 ? int.Parse(a[1]) : 1, max = Math.Max(1, d.m_shared.m_maxStackSize);
                    while (left > 0)
                    {
                        int k = Math.Min(left, max);
                        left -= k;
                        float r = n++ * 0.52f;
                        ItemDrop.DropItem(d.Clone(), k, at + new Vector3(Mathf.Cos(r) * 1.2f, 1f, Mathf.Sin(r) * 1.2f), Quaternion.identity);
                    }
                }
                catch (Exception e) { Logger.LogWarning("TEST kit " + line + ": " + e.Message); }
            }
            Logger.LogInfo("TEST kit for " + p.m_playerName + ": " + n + " items at " + at);
        }
    }

    private static float N(string s) => float.Parse(s, CultureInfo.InvariantCulture);

    private static ZDO Z(string s)
    {
        var p = s.Split(':');
        return ZDOMan.instance.GetZDO(new ZDOID(long.Parse(p[0]), uint.Parse(p[1])));
    }

    private void Run(string[] a)
    {
        switch (a[0])
        {
            case "kit":
                seen.Clear();
                break;
            case "add":
            {
                int h = a[1].GetStableHashCode();
                var z = ZDOMan.instance.CreateNewZDO(new Vector3(N(a[2]), 40, N(a[3])), h);
                z.Persistent = true;
                z.SetPrefab(h);
                if (N(a[4]) >= 0) z.Set(ZDOVars.s_health, N(a[4]));
                if (N(a[5]) > 0) z.Set(ZDOVars.s_maxHealth, N(a[5]));
                z.Set(ZDOVars.s_level, int.Parse(a[6]));
                z.Set(ZDOVars.s_worldTimeHash, (long)((ZNet.instance.GetTimeSeconds() - N(a[7])) * 1e7));
                if (a[8] == "1") z.Set(ZDOVars.s_tamed, true);
                if (a[9] == "1") z.Set(ZDOVars.s_eventCreature, true);
                Logger.LogInfo("TEST added " + a[1] + " " + z.m_uid);
                break;
            }
            case "hp":
                Z(a[1]).Set(ZDOVars.s_health, N(a[2]));
                Logger.LogInfo("TEST hp " + a[1]);
                break;
            case "move":
                Z(a[1]).SetPosition(new Vector3(N(a[2]), 40, N(a[3])));
                Logger.LogInfo("TEST move " + a[1]);
                break;
            case "del":
            {
                var z = Z(a[1]);
                z.SetOwner(ZDOMan.GetSessionID());
                ZDOMan.instance.DestroyZDO(z);
                Logger.LogInfo("TEST del " + a[1]);
                break;
            }
            case "raid":
                if (a[1] == "stop") { RandEventSystem.instance.SetRandomEventByName("", Vector3.zero); Logger.LogInfo("TEST raid stopped"); break; }
                if (RandEventSystem.instance.GetEvent(a[1]) == null) throw new Exception("no such event");
                RandEventSystem.instance.SetRandomEventByName(a[1], new Vector3(N(a[2]), 0, N(a[3])));
                Logger.LogInfo("TEST raid " + a[1] + " at " + a[2] + "," + a[3]);
                break;
            case "save":
                ZNet.instance.Save(true);
                Logger.LogInfo("TEST saved");
                break;
            default:
                Logger.LogWarning("TEST unknown command " + a[0]);
                break;
        }
    }
}
