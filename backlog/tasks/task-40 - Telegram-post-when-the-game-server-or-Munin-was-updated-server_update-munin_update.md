---
id: TASK-40
title: >-
  Telegram: post when the game server or Munin was updated (server_update,
  munin_update)
status: Done
assignee:
  - '@claude'
created_date: '2026-11-28T22:43:52Z'
updated_date: '2026-11-29T00:48:40Z'
labels:
  - telegram
dependencies: []
type: feature
ordinal: 46000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
After a Valheim patch or a new Munin release, nobody in the group knows the server changed until someone notices. The server restarts anyway for either, so Munin can tell on startup: keep the last game version and the last Munin version it ran with, and post to Telegram when either differs. Game patches can change what players see (and, after TASK-36, can break mods), so the group hearing about it is useful. Builds on TASK-18 (Telegram posts) and TASK-34 (kinds chosen per post in telegram_post / telegram_post_silent).
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Munin keeps the last Valheim version and the last Munin version (the fork version, as ForkVersion shows it) it started with, in a file that survives restarts and updates of the plugin
- [x] #2 On startup, when the stored Valheim version differs from the running one, a server_update post goes out naming the old and the new version
- [x] #3 On startup, when the stored Munin version differs from the running one, a munin_update post goes out naming the old and the new version, with a link to that release
- [x] #4 When both changed in one restart, both posts go out (or one post covering both, decided during the work), and neither is lost or sent twice
- [x] #5 With no stored versions (first start, or after the file is deleted) the versions are only recorded; nothing is posted
- [x] #6 server_update and munin_update are kinds in telegram_post and telegram_post_silent like the others, with unknown-kind warnings and the setting descriptions updated; the task decides and documents whether they are in the default list
- [x] #7 The versions are stored only after the post was queued, so a restart that fails before Telegram is reached still posts next time; a slow or unreachable Telegram never holds up startup
- [x] #8 Tested on the local test server: a changed Munin build and a faked game version change each produce their post; an unchanged restart posts nothing
- [x] #9 docs/ADVANCED.md (Telegram) and the PATCHES.md TASK-18 entry describe the new kinds; release-notes line added
- [x] #10 The Steam lookup runs in the background with a short timeout and never delays startup or the post beyond a few seconds
- [x] #11 When the server missed patches (e.g. it ran 1.0.21 and now runs 1.0.31, so 1.0.30 was never run), the post links every patch-notes entry Steam published for a version above the old one and up to the new one, newest first. Versions are not consecutive (1.0.21 was followed by 1.0.30), so the list comes from the entries Steam has, never from counting version numbers
- [x] #12 A server_update post links the Steam patch notes for the new version when Steam has them: the patchnotes-tagged entry from the public Steam news API (ISteamNews/GetNewsForApp, appid 892970, no key) whose title names that version (titles like "Patch 1.0.30", "Hotfix 1.0.31"); the post goes out without a link when none is found
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Written to decision-2 (rebases easily): new behaviour in files we own, upstream edits small and marked, PATCHES.md entry current for a product change
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. New file src/Patches/UpdateNotice.cs: versions.txt (game=, munin=) in Munin's data folder (mapDataPath, per server); on startup compare with Version.CurrentVersion and ForkVersion.Version on a background thread; Steam news lookup (5 s timeout); queue the posts, then write the file; first start only records.
2. Called from Telegram.Online (our file), before the online-kind check, so no new upstream hook.
3. Two posts, not one: separate kinds can be silent separately. Both kinds in the default telegram_post (existing configs keep their own list).
4. Texts in TelegramFormat (ServerUpdate, MuninUpdate).
5. Test on the test server by editing versions.txt; docs, PATCHES.md TASK-18 entry, release notes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Steam news (checked 2026-11-29): GetNewsForApp/v2/?appid=892970&feeds=steam_community_announcements returns the patch notes with tags ["patchnotes"] and titles "Hotfix 1.0.31", "Patch 1.0.30", "Patch 1.0.21". The item url (steamstore-a.akamaihd.net/news/externalpost/steam_community_announcements/<gid>) redirects to the steamcommunity.com announcement for that post (checked for Hotfix 1.0.31). The user has been posting the store.steampowered.com/news/app/892970/view/<id> form, whose id differs from the API gid; store view/<gid> loads only the generic News Hub, so use the API url (or its redirect target).

Decisions: two posts when both changed (each kind keeps its own silent setting); both kinds in the default telegram_post. A config file from before keeps its list, so live needs server_update, munin_update added by hand.
Tests on the test server (Valheim 1.0.31, posting to the test chat): first start (no versions.txt) recorded game=1.0.31 munin=3.4.1-dev and posted nothing; versions.txt set to 1.0.21 / 3.4.0-13: both detected and posted, file updated; unchanged restart: nothing; stamped build 3.4.1+patches.1 over 3.4.1-dev: munin_update with the patches-3.4.1-1 link (200); versions.txt game=1.0.21 again: "Steam patch notes: Hotfix 1.0.31, Patch 1.0.30" (newest first, 1.0.21 itself left out). No Telegram send errors in the log. How the posts look in Telegram is for the user to check in the test chat.

User checked the test chat (screenshot) and clicked the links: the four posts read as intended and the links open. Seen there: the update posts can land before the online card. On the test server the card is sent twice (map_url is not public, so the first try with the map button is refused and it is resent without it), so it ends up last; order between the card and the update posts is not guaranteed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
On startup Munin compares the Valheim and Munin versions with versions.txt in its data folder and posts server_update (old -> new, with links to every Steam patch-notes entry since the old version, newest first) and munin_update (with the release link) to Telegram; a first start only records. New file src/Patches/UpdateNotice.cs, run from Telegram.Online on its own thread (5 s Steam timeout, file written after the posts are queued); both kinds in the default telegram_post (existing configs keep their list). Tested on the test server for first start, both changes, an unchanged restart, a stamped release build and skipped patches; the user checked the posts and links. Docs, PATCHES.md TASK-18 entry and release notes updated.
<!-- SECTION:FINAL_SUMMARY:END -->
