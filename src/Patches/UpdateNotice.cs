// patches: TASK-40. Telegram posts when the game server or Munin was updated (fork only, see PATCHES.md).
//
// The server restarts for a Valheim patch and for a new Munin release, so on startup Munin compares
// the versions it runs with the ones it last ran with (versions.txt in its data folder) and posts
// server_update and/or munin_update. A server_update links Steam's patch notes for every version
// published since the old one (Steam's public news API; versions aren't consecutive, 1.0.21 was
// followed by 1.0.30, so the list comes from Steam's entries, never from counting).
//
// Runs from Telegram.Online, on its own thread: the Steam lookup has a short timeout and never holds
// up startup. versions.txt is written only after the posts are queued, so a start that ends before
// then posts again next time. A first start (no file) only records.
using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using MuninMap.Util;

namespace MuninMap.Patches
{
    internal static class UpdateNotice
    {
        public const string FileName = "versions.txt";
        private const string SteamNews = "https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=892970&count=30&maxlength=1&format=json&feeds=steam_community_announcements";
        private static int started;

        // the game's thread, from Telegram.Online: reads what it needs, then leaves the rest to a thread
        public static void Check(bool postServer, bool postMunin)
        {
            if (Interlocked.Exchange(ref started, 1) == 1) return;   // once per process
            try
            {
                string dir = global::MuninMap.MuninMap.mapDataPath;
                if (string.IsNullOrEmpty(dir)) return;
                string path = Path.Combine(dir, FileName);
                string game = global::Version.CurrentVersion.ToString();
                string munin = ForkVersion.Version;
                string server = Telegram.ServerName();
                new Thread(() => Run(path, game, munin, server, postServer, postMunin)) { IsBackground = true, Name = "MuninMap update notice" }.Start();
            }
            catch (Exception e) { ZLog.LogWarning("MuninMap: update notice: " + e.Message); }
        }

        private static void Run(string path, string game, string munin, string server, bool postServer, bool postMunin)
        {
            try
            {
                var old = Read(path);
                if (old == null)
                {
                    ZLog.Log($"MuninMap: update notice: first start, recording Valheim {game} and Munin {munin}");
                    Write(path, game, munin);
                    return;
                }
                old.TryGetValue("game", out string oldGame);
                old.TryGetValue("munin", out string oldMunin);
                bool gameChanged = !string.IsNullOrEmpty(oldGame) && oldGame != game;
                bool muninChanged = !string.IsNullOrEmpty(oldMunin) && oldMunin != munin;
                if (gameChanged)
                {
                    if (postServer)
                    {
                        var notes = PatchNotes(oldGame, game);
                        ZLog.Log($"MuninMap: update notice: Valheim {oldGame} -> {game}, Steam patch notes: "
                            + (notes.Count == 0 ? "none" : string.Join(", ", notes.ConvertAll(n => n.Key))));
                        Telegram.QueueUpdate("server_update", TelegramFormat.ServerUpdate(server, oldGame, game, notes));
                    }
                    else ZLog.Log($"MuninMap: update notice: Valheim {oldGame} -> {game}");
                }
                if (muninChanged)
                {
                    ZLog.Log($"MuninMap: update notice: Munin {oldMunin} -> {munin}");
                    if (postMunin) Telegram.QueueUpdate("munin_update", TelegramFormat.MuninUpdate(server, oldMunin, munin, ReleaseUrl(munin)));
                }
                if (gameChanged || muninChanged || string.IsNullOrEmpty(oldGame) || string.IsNullOrEmpty(oldMunin)) Write(path, game, munin);
            }
            catch (Exception e) { ZLog.LogWarning("MuninMap: update notice: " + e.Message); }
        }

        // key=value lines; null when there is no file or it holds nothing usable
        private static Dictionary<string, string> Read(string path)
        {
            if (!File.Exists(path)) return null;
            var d = new Dictionary<string, string>();
            foreach (var line in File.ReadAllLines(path))
            {
                int eq = line.IndexOf('=');
                if (eq > 0) d[line.Substring(0, eq).Trim()] = line.Substring(eq + 1).Trim();
            }
            return d.Count > 0 ? d : null;
        }

        private static void Write(string path, string game, string munin)
        {
            string tmp = path + ".tmp";
            File.WriteAllText(tmp, "game=" + game + "\nmunin=" + munin + "\n");
            if (File.Exists(path)) File.Delete(path);
            File.Move(tmp, path);
        }

        // the fork's release page, for a release build ("3.4.1-1"); none for a local "-dev" build
        public static string ReleaseUrl(string munin) =>
            Regex.IsMatch(munin ?? "", @"^\d+\.\d+\.\d+-\d+$") ? ForkVersion.Repo + "/releases/tag/patches-" + munin : null;

        // Steam's patch notes for the versions above oldGame up to newGame, newest first: (title, url).
        // Empty when Steam can't be reached in time or has none yet.
        private static List<KeyValuePair<string, string>> PatchNotes(string oldGame, string newGame)
        {
            var found = new List<KeyValuePair<string, string>>();
            try
            {
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                var req = (HttpWebRequest)WebRequest.Create(SteamNews);
                req.UserAgent = "MuninMap/" + ForkVersion.Version;
                req.Timeout = 5000;
                req.ReadWriteTimeout = 5000;
                string json;
                using (var resp = (HttpWebResponse)req.GetResponse())
                using (var rd = new StreamReader(resp.GetResponseStream(), Encoding.UTF8))
                    json = rd.ReadToEnd();
                var items = JsonParser.Arr(JsonParser.Obj(JsonParser.ParseObject(json), "appnews"), "newsitems");
                found = SelectPatchNotes(items, oldGame, newGame);
            }
            catch (Exception e) { ZLog.Log("MuninMap: update notice: no Steam patch notes (" + e.Message + ")"); }
            return found;
        }

        // the patchnotes-tagged items whose title names a version in (oldGame, newGame], newest version first
        internal static List<KeyValuePair<string, string>> SelectPatchNotes(List<object> items, string oldGame, string newGame)
        {
            var hits = new List<(int[] v, string title, string url)>();
            int[] lo = Parts(oldGame), hi = Parts(newGame);
            foreach (var o in items ?? new List<object>())
            {
                if (!(o is Dictionary<string, object> n)) continue;
                var tags = JsonParser.Arr(n, "tags");
                bool notes = false;
                if (tags != null) foreach (var t in tags) if ((t as string) == "patchnotes") notes = true;
                if (!notes) continue;
                string title = JsonParser.Str(n, "title"), url = JsonParser.Str(n, "url");
                var m = Regex.Match(title ?? "", @"(?<![\d.])(\d+\.\d+\.\d+)(?![\d.])");
                if (!m.Success || string.IsNullOrEmpty(url)) continue;
                int[] v = Parts(m.Groups[1].Value);
                if (Compare(v, lo) > 0 && Compare(v, hi) <= 0) hits.Add((v, title, url));
            }
            hits.Sort((a, b) => Compare(b.v, a.v));
            var list = new List<KeyValuePair<string, string>>();
            foreach (var h in hits) list.Add(new KeyValuePair<string, string>(h.title, h.url));
            return list;
        }

        private static int[] Parts(string v)
        {
            var p = (v ?? "").Split('.');
            var n = new int[p.Length];
            for (int i = 0; i < p.Length; i++) int.TryParse(p[i], out n[i]);
            return n;
        }

        private static int Compare(int[] a, int[] b)
        {
            for (int i = 0; i < Math.Max(a.Length, b.Length); i++)
            {
                int x = i < a.Length ? a[i] : 0, y = i < b.Length ? b[i] : 0;
                if (x != y) return x.CompareTo(y);
            }
            return 0;
        }
    }
}
