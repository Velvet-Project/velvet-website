---
title: Organize your library
description: Map host folders to Velvet, choose a location type, run a scan and resolve missing or conflicting titles.
reference: docs/install.md#organize-scenes-and-films
---

A library contains one or more locations. A location tells Velvet which folder to scan and how to classify the videos it finds. You can keep short clips and full films in the same library while browsing them separately.

## Map your folders

The standard Compose setup mounts your media folder read-only at `/media`. If you set `VELVET_MEDIA_PATH=/srv/media`, the folder `/srv/media/trips` appears as `/media/trips` in **Browse server**.

| Path in Velvet | Location type |
| --- | --- |
| `/media/trips` | Scenes for short clips |
| `/media/movies` | Films for movies |
| `/media/archive` | Mixed for both |

## Scan one location

1. As administrator, open **Quick Settings → Administration → Library**. Select **Main Library**.
2. Choose **Add a location**, name it and select **Browse server**.
3. Pick a folder, set its location type and check the VR setting separately. Choose **Add source**.
4. Choose **Scan** next to that location. Follow the job in **Administration → Scanning**.
5. Open the matching catalog. Play a title and check its details before scanning more folders.

If a server restarts during a scan, counters can start over while Velvet checks its work. A scan you cancelled stays cancelled.

## Resolve mixed folders

**Mixed** leaves videos without a default type. For a location at `/media/archive`, a rule for `Features` can classify the contents of `/media/archive/Features` as Films. The most specific matching folder rule wins. A manual choice for a title takes priority over folder rules.

Open **Administration → Review inbox** for unclassified titles. If two copies disagree, open **Conflicting title types**. Renaming a location won’t change its type.

After an upgrade, check **Review location types** under **Administration → Library**. Applying a type reclassifies indexed titles without another scan. A new folder still needs its first scan.

Once the catalog looks right, [make a backup](../backups/).
