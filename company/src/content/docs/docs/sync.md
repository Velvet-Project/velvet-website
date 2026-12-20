---
title: Sync across devices
description: Check storage for favorites, saved searches, playlists and playback progress before changing devices.
reference: apps/server/docs/plugins/first-party-portfolio.md
---

By default, Velvet Web stores favorites and progress in the browser you use. Signing in on a second device alone won’t bring those items over. Your server administrator can enable storage for your account.

## Check what your account supports

1. In **Settings → About**, look under **Modules** for **User data**.
2. If it’s **Active**, check which features are listed. On both devices, sign in to the same server with the same account.
3. Add a favorite on one device. On the other, reopen **My Collection** and look for that title.

If the module is **Unavailable**, keep using the original browser until you’ve checked with the administrator. Clearing its site data can erase browser-only progress.

## Save a search

If **Saved searches** appears in the feature list, run a search and select **Save search**. Give it a recognizable name. Look under **My Collection → Saved searches** to open it again.

## Enable server storage

As an administrator, open **Administration → Plugins**. Choose **User Data**. During installation, review the requested permissions. For an enabled plugin, open **Data storage**.

Select **Store user data on this server** only after explaining the change to viewers. The server can store viewing history, progress, playlists, favorites and settings. Existing browser data may also be imported.

After enabling storage, repeat the favorite test above. If the two devices still disagree, check [what Velvet remembers](../privacy/#viewing-history) before clearing anything.
