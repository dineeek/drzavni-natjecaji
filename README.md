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

[**Chrome Web Store**](https://chromewebstore.google.com/detail/ecgpbbgkegbikflfbhamkdcehnkbgnhf)

## Features

| Your jobs first | Saved jobs | Settings |
|-|-|-|
| ![Matching jobs in dark mode](assets/screenshots/popup-dark.png) | ![Saved jobs, one of them in the testing stage](assets/screenshots/saved.png) | ![Settings with the number of open jobs for a law degree](assets/screenshots/settings-light.png) |

- **Matches on top.** Set an education level, a field of study, a place or a
  word. The number on the toolbar icon shows how many jobs fit, in red when there
  are new ones.
- **Your field of study.** Most titles say only "Viši savjetnik" or "Referent".
  "Pravo" finds the jobs that accept a law degree, whatever the title says.
- **Close word forms count.** "informatika" finds "Informatički savjetnik", with
  or without accents. The search covers the title, department, employer and the
  occupation a job asks for.
- **Pay and department next to each job**, for trainees and part-time work too.
- **Saved jobs** stay in the popup after the deadline and show the official stage
  of the competition: testing, interviews, a decision or a cancellation.
- **Internal vacancies**, off until you switch them on. They are for permanent
  officials of the state and public services, cities, municipalities and counties.
- **Optional notifications** for new matches, and for saved jobs three days before
  the deadline, the day before and on the last day. They also tell you when testing
  or interviews start, when a decision is made and when a job is cancelled. They
  arrive while Chrome is open.
- Search, sorting by place or pay, light and dark theme, Croatian and English.

The site covers state bodies: ministries, courts, state attorney's offices, the
Tax Administration, prisons and others. Schools, hospitals, cities and
municipalities publish their jobs elsewhere.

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
compares it with the official details of the same job: place, deadline and
contract type, and the pay worked out from the coefficient, base, trainee flag
and hours in those details. It also checks that "Pravo", "Ekonomija" and
"Računarstvo" find the jobs whose official text names them. On December 29, 2026,
all 136 open jobs matched.

## Permissions and privacy

The extension has no server, no analytics and no ads. Your settings stay in your
browser and your Chrome sync. See the [privacy policy](PRIVACY_POLICY.md).

| Permission | Why |
|-|-|
| `storage` | Keeps the last job list, your settings, your saved jobs and their stage |
| `alarms` | Checks for new jobs every three hours, and once a day for the stage of saved jobs |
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
- The list gives the required field of study as codes in `Podrucje` and `Polje`.
  `src/meta/study-fields.json` turns them into names. An area listed more often
  than its fields means that the job accepts the whole area.
- School-level jobs have no codes. Their requirement is free text in `Zanimanje`.
- The table was built from the job details. Povijest, Povijest umjetnosti and
  Arheologija share three codes, and Metalurgija and Brodogradnja share two,
  because no job so far listed one without the others. Fields with no code yet
  match only jobs that accept their whole area.
- `StatusNaziv` is the stage of a job. Once a day the extension asks for all jobs
  with the same deadline as a saved one, so the request holds a date and no job. It
  stops when the stage is final or a year after the deadline.
- Internal vacancies (*interni oglasi*) are always in the downloaded list. The
  switch only filters them on the device.
- Working hours are only in the job details. The extension reads the details of
  fixed-term jobs, once per job, because part-time work shows up only there.

### Testing notes

- `dist-e2e` has the notification permission from the start, because a test cannot
  answer Chrome's question. In `dist-e2e-optional` it stays optional, as in the
  store. Use that build for anything that happens without the permission.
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
   version=$(node -p "require('./package.json').version")
   (cd dist && zip -qr "../tmp/drzavni-natjecaji-$version.zip" . -x '.*')
   ```

5. Upload the zip to the Chrome Web Store. The steps, texts and images are in
   [docs/chrome-web-store.md](docs/chrome-web-store.md).
6. Publish a GitHub release with the same zip and the version as the tag, such as
   `v1.1.0`.

## License

MIT. The Public Sans font uses the SIL Open Font License, see
`public/licenses/public-sans-OFL.txt`.
