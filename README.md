# Velvet Project company website

The informational company website for Velvet Project LLC, hosted on GitHub Pages.
The custom domain is `velvetproject.app`.

## Development

Use Node 24. The development server binds to loopback.

```sh
npm ci
npm run dev
```

Verify before publishing:

```sh
npm run check
npm run build
npm run check:site
npx playwright install chromium
npm run check:browser
```

Source lives in `company/src`; public static files live in `company/public`.
Manrope is self-hosted through Fontsource. Its SIL Open Font License is included
in `company/public/font-license.txt`.

## Publication

Pushes to `main` build, verify and deploy through GitHub Actions. Pull requests run
checks without deploying. Jobs execute in a Debian container; actions are pinned
to commit SHAs. Enable GitHub Actions as the Pages publishing source.

The workflow uses the origin and base path returned by GitHub Pages. To verify a
project path locally, build with `SITE_URL=https://velvet-project.github.io` and
`BASE_PATH=/velvet-website`; pass the same `BASE_PATH` to both check scripts.

Configure the custom domain in Pages before changing its DNS. Follow GitHub's
[custom-domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

## Media and contact

The December 11, 2026 captures use Velvet Web at `50074e0b` with local API
fixtures. Scenes shows four U.S. Fish and Wildlife Service clips. Films shows
four Blender titles. We manually supplied artwork, dates and species or
character names. The recording skips loading and seeking during playback.
The [0.5.0 beta install guide](https://github.com/Velvet-Project/velvet/blob/v0.5.0-beta.1/docs/install.md#organize-scenes-and-films)
documents both catalogs. Keep the development preview label on these sample
captures and keep the attribution and license links in `company/src/lib/films.ts`
and the credits page in sync with the media.
The walkthrough is silent and plays on request. The interactive demo is separate.

Product questions and private security reports go through the public project's
GitHub support channels. Add company addresses only after confirming the
mailboxes work. This site has no accounts, analytics, forms, remote fonts or embeds.
