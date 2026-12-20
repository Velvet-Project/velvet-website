---
title: Privacy in Velvet Web
sidebar:
  label: Privacy controls
description: Use Discreet mode, blur previews, control viewing history and understand what reaches your server.
reference: apps/server/docs/deployment.md#performance-journeys-and-startup-diagnostics
---

Your browser plays videos from your Velvet Server. You can choose what appears on screen and what goes into your viewing history. If someone else runs the server, ask them which services and storage options they’ve enabled.

## Discreet mode

Open **Settings → Privacy** and enable **Discreet mode** on the device you’re using. The tab title changes to “Velvet”. When you switch tabs or apps, the page is covered and playback pauses. When you come back, press play to resume.

In the same panel, turn on **Blur images** to obscure thumbnails and previews until you reveal them. A browser can’t prevent someone from taking a screenshot or recording the display.

## Viewing history

Turn off **Personalization** in **Settings → Browsing** to stop recording new plays in your history. Previously saved history and collection items remain. Your server still receives playback requests and may log activity.

Favorites and progress start in the browser. [Check server storage](../sync/) before using another device. When enabled, it can synchronize history and import items saved in the browser.

## Where information goes

| Action | Who receives it |
| --- | --- |
| Open a video | Your server handles playback. It records performance timings by default. |
| Sign in through a provider | The identity provider configured by your administrator handles authentication. |
| Look up film details | An enabled [metadata provider](../plugins/) may receive a film title or ID. |
| Send a problem report | Administrators of the server you’re using can read the report. Velvet Project receives no copy. |

Before sharing details about a problem, [review the report](../report-a-problem/). A public issue on GitHub is visible to anyone.
