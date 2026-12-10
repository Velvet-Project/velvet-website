# Velvet Project company website

The informational company website for Velvet Project LLC, hosted on GitHub Pages.
The intended custom domain is `velvetproject.app`.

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

## Contact status

Company email is being set up. The owner authorized publication with that status
stated explicitly. No unverified email address or security-reporting endpoint is
advertised. Add tested contacts and `security.txt` when mail is ready.

This site has no accounts, analytics, forms, payment flow, remote fonts or embeds.
The privacy notice accounts for GitHub Pages hosting logs. Product and interactive
demo hosting are separate work.
