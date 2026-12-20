---
title: Plugins and integrations
description: Review the first-run choices, configure optional metadata lookups and decide whether to store user data.
reference: apps/server/docs/plugins/first-party-portfolio.md
---

You can scan folders and watch videos before installing any optional plugins. Choose **Later** on the initial setup screen to try your library first.

## Review a plugin

Open **Administration → Plugins**. Review what the plugin can read, where it can store data and which external services it can contact. The initial setup can suggest plugins in advance. Review the selection before confirming it.

For a first installation, enable one integration at a time. Test it with a sample title before applying it across the library.

## Add film details

You can supply film details and artwork yourself. To look up a film using TMDB, install the matching provider plugin and use **Administration → Metadata providers** to configure it for the library that contains your films.

- Use your own provider credentials and review the service’s terms.
- Check that the title is classified as a **Film**. A title or provider ID may be sent to the service during a lookup.
- Review outbound permissions and image imports separately. Check the result on one title before starting a wider scan.

## Share progress across devices

**User Data** can store favorites, watch history, settings and progress on the server. Review [server storage and sync](../sync/) with viewers before enabling it. This choice is separate from film metadata lookups.

Building your own integration? See the [developer references](../developers/).
