---
title: Troubleshooting
description: Narrow down sign-in, scanning, playback and sync problems before collecting a report.
reference: docs/install.md
---

Start with one device and one short video. Change one thing at a time so you know which step affected the result.

## The site won’t open

For a local install, open `http://127.0.0.1:13000` on the computer running Velvet. From another device, check the full HTTPS address with the administrator. Each library has its own server address. The Velvet Project site has no library sign-in.

If you run the server, run `docker compose ps` from the folder containing `compose.yaml`. Check service health. If the services are running, verify the public address and [reverse proxy configuration](../advanced-setup/#connect-your-proxy). Review logs privately on the server.

## Sign-in fails

The username and password form is for the local administrator. A viewer should use the configured identity provider. If the provider returns you to the wrong page, ask the administrator to check the exact callback address and account roles.

## The scan finished but a title is missing

- Clear the current search and filters. Check the selected library and both Scenes and Films.
- In **Administration → Library**, confirm that **Browse server** shows the expected files under `/media`. Check the container user’s read access.
- Open the **Review inbox** and check [location types and folder rules](../library/#resolve-mixed-folders).

## Playback is slow or stops

Try a second title in the same browser. Then play the original on another device if possible. A delay on a single format can mean the server needs to convert the video. Give the stream time to start.

If playback stops as you switch tabs, check [Discreet mode](../privacy/#discreet-mode). It deliberately pauses the player when the page loses focus.

## My favorites are missing on another device

Check that you used the same account and server. [Check the User data module](../sync/) on each device. Keep the original browser’s site data intact while you investigate.

## Still stuck?

Write down the step that failed, the browser and whether the issue affects one video or several. [Review a problem report](../report-a-problem/) before sending it to the administrator.
