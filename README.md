<p align="center">
  <img src="public/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Državni natječaji</h1>

<p align="center">Croatian civil service jobs, with the ones that fit you on top.</p>

<p align="center">
  <a href="https://github.com/dineeek/drzavni-natjecaji/actions/workflows/lint-test-build.yml"><img src="https://github.com/dineeek/drzavni-natjecaji/actions/workflows/lint-test-build.yml/badge.svg?branch=main" alt="lint:test:build"></a>
  <img src="https://img.shields.io/github/license/dineeek/drzavni-natjecaji" alt="MIT license">
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript 6">
  <img src="https://img.shields.io/badge/Manifest-V3-1f6feb" alt="Manifest V3">
</p>

![Državni natječaji: a magnifier over the popup enlarges a matching job](assets/social-preview.png)

Croatia publishes its civil service jobs on
[selekcija.gov.hr](https://selekcija.gov.hr), mostly on Friday afternoons and
often more than a hundred at once. Each one takes applications for 15 days. This
Chrome extension checks the list for you, puts the jobs that fit at the top and
shows the pay in euros.

It is unofficial and has no connection to the ministry that runs the site.

## Install

[**Chrome Web Store**](https://chromewebstore.google.com/detail/ecgpbbgkegbikflfbhamkdcehnkbgnhf),
submitted on December 28, 2026 and waiting for Google's review.

Until the page opens, download the zip from the
[latest release](https://github.com/dineeek/drzavni-natjecaji/releases/latest),
unzip it, switch on Developer mode in `chrome://extensions` and choose "Load
unpacked".

## Features

| Your jobs first | Saved jobs | Settings |
|-|-|-|
| ![Matching jobs in dark mode](assets/screenshots/popup-dark.png) | ![Saved jobs with a reminder date](assets/screenshots/saved.png) | ![Settings with the number of open jobs per word](assets/screenshots/settings-light.png) |

- **Matches on top.** Set a job, a place and an education level. The number
  on the toolbar icon shows how many fit, in red when there are new ones.
- **Words the way people say them.** "informatika" finds "Informatički
  savjetnik", with or without accents.
- **Pay next to each job**, for trainees and part-time work too.
- **Saved jobs** stay in the popup after the site closes or cancels them.
- **Optional notifications** for new matches, and for saved jobs three days
  before the deadline and on the last day.
- Search, sorting by place or pay, light and dark theme, Croatian and English.

## How the pay is calculated

The site publishes a coefficient for each job and one pay base for the civil
service. The extension reads both.

| Job | Gross pay |
|-|-|
| Full-time | coefficient × base |
| Trainee (*vježbenik*) | 90% of that, as the job notices say |
| Part-time, 4 of 8 hours | half of that |

The seniority bonus is not included. A base outside 900 to 3,000 euros is
treated as a mistake, and the last good one stays in use.

## Is the data right?

`npm run test:live` opens the built extension, reads each row of the popup and
compares it with the official details of the same job: place, deadline, contract
type and pay. On December 28, 2026, all 136 open jobs matched.

## Permissions and privacy

The extension has no server, no analytics and no ads. Your settings stay in your
browser and your Chrome sync. See the [privacy policy](PRIVACY_POLICY.md).

| Permission | Why |
|-|-|
| `storage` | Keeps the last job list, your settings and your saved jobs |
| `alarms` | Checks for new jobs every three hours |
| `https://selekcija.gov.hr/*` | Reads the jobs. The extension asks for no other site |
| `notifications` | Optional. Chrome asks when you switch notifications on |

## Development

React 19, TypeScript 6 and Vite 8 with `@crxjs/vite-plugin`. Node comes from
`.nvmrc`.

```bash
npm install
npx playwright install chromium  # once, for the browser tests
npm run dev                      # dev server
npm run check                    # lint, typecheck, unit tests and build
npm run test:e2e                 # built extension against a local stand-in server
npm run test:live                # built extension against selekcija.gov.hr
npm run screenshots              # README and Chrome Web Store images
```

To try it by hand, run `npm run build` and load `dist/` as an unpacked extension
in `chrome://extensions`.

### Where the data comes from

The jobs come from the JSON API behind the public list on selekcija.gov.hr. It
needs no login. It is undocumented and can change without notice, and
`src/utils/fetch-jobs.ts` is the place to look when it does.

- `ZupanijaNaziv` is unreliable: 20 of 67 recent jobs in Rijeka say Grad Zagreb.
  Filter by `MjestoRada`.
- Working hours are only in the job details. The extension reads the details of
  fixed-term jobs, once per job, because part-time work shows up only there.

### Testing notes

- The browser tests expect Croatian. Chrome takes the language from the system,
  so CI sets `LANGUAGE=hr`.
- Open the popup from the toolbar icon in a test, as `e2e/cdp-target.ts` does. A
  button can work in a tab with `popup.html` and still do nothing in the real
  popup.
- The list can be empty after a holiday Friday. `test:live` then has no rows to
  compare, so run it again after the next batch.

### Release

1. Set the version in `package.json`. The manifest takes it from there.
2. Add the changes to `CHANGELOG.md`.
3. Run `npm run check`, `npm run test:e2e` and `npm run test:live`. If the popup
   looks different, run `npm run screenshots` too.
4. Zip the contents of `dist/`, not the folder itself:

   ```bash
   npm run build && mkdir -p tmp
   (cd dist && zip -qr ../tmp/drzavni-natjecaji-1.0.1.zip . -x '.*')
   ```

5. Upload the zip to the Chrome Web Store. The steps, texts and images are in
   [docs/chrome-web-store.md](docs/chrome-web-store.md).
6. Publish a GitHub release with the tag `v1.0.1` and the same zip.

## License

MIT. The Public Sans font uses the SIL Open Font License, see
`public/licenses/public-sans-OFL.txt`.
