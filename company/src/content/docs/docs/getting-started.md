---
title: Connect to a server
description: Open Velvet Web, choose the right sign-in method and check that the library is available.
reference: docs/install.md#4-set-up-sign-in
---

Open your Velvet Server’s address in a browser. Each server has its own address and accounts. You won’t need to register with Velvet Project.

## Someone shared a server with me

1. Ask the administrator for the server address and which account to use. An address might look like `https://velvet.example.com`.
2. Choose **Sign in with your identity provider**. Check that you recognize the service before continuing.
3. After sign-in, choose the library you want to browse. Open **Scenes** for clips or **Films** for movies.
4. Bookmark the library so you can get back to it on this device.

If you only see a username and password form, ask the administrator to check sign-in for additional users. Keep the administrator password private.

## I run the server

On the computer running Velvet, open `http://127.0.0.1:13000` for a local install. If you configured a proxy, open the HTTPS address you set in `VELVET_PUBLIC_URL`. Use the administrator credentials from `.env` beside `compose.yaml`. You can choose **Later** on the plugin setup screen and [scan a folder](../library/) first.

For other viewers, [configure additional accounts](../advanced-setup/#additional-viewers) through your identity provider. Give each viewer their own account so they can keep separate favorites and progress.

## Try a video

Start with a short clip you recognize. If it plays, [try the mini-player](../playback/#browse-without-stopping-the-video). If the library is empty or the page won’t open, [check the connection and scan](../troubleshooting/).
