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

## Releases and help

The site builds without a live GitHub request. For a new public release, check the
[published tag](https://github.com/Velvet-Project/velvet/releases)
and update `company/src/lib/links.ts`. Keep version numbers in pinned URLs, install
settings and version-specific instructions. Check the release notes, menu labels and
linked source documents at that tag before updating the feature list and guides.
Change `captureVersion` only when refreshing the screenshots and walkthrough.

Help pages live under `company/src/pages/help/`. Add each guide to
`company/src/lib/guides.ts` with its source and group, render it with
`GuideLayout.astro`, and include its route in `scripts/check-company-browser.mjs`.
The website adapts [Velvet documentation](https://github.com/Velvet-Project/velvet),
copyright Velvet Project contributors, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Media and contact

The December 19, 2026 screenshots use Velvet Web `v0.5.0-beta.1` (`3291c304`)
with isolated local API fixtures. The sample library has eight U.S. Fish and
Wildlife Service clips and eight Blender films. We supplied the thumbnails and
sample metadata, including species and character names. Capture the actual
Scenes and Films views at 1224 × 720 (2×) and 390 × 844 (3×) with reduced motion.
Use only the separate showcase library of openly licensed media.

The 16-second walkthrough uses the same release and sample library. It shows a
search for “Bunny”, playback of Big Buck Bunny and a return to Films with the
mini-player running. Loading and seeking pauses are trimmed. The poster is a
frame from the Films view. Export the silent MP4 at 1280 × 720, H.264, 24 fps,
with the MP4 index at the start for streaming. Keep playback on demand and
update the caption, guide, `company/src/lib/films.ts` and media credits together.

Product questions and private security reports go through the public project's
GitHub support channels. Add company addresses only after confirming the
mailboxes work. This site has no accounts, analytics, forms, remote fonts or embeds.
