# Državni natječaji

Unofficial Chrome extension that lists open civil service jobs in Croatia. It
reads them from [selekcija.gov.hr](https://selekcija.gov.hr) and has no
connection to the ministry that runs the site.

The extension is in development and isn't in the Chrome Web Store yet.

## Features

- Jobs that fit your places, education and title keywords come first, with a
  toolbar badge for new ones
- Gross pay estimated from the job coefficient
- Search, and sorting by place or pay
- Saved jobs stay in the popup after the site closes or cancels them
- Optional notifications for new matches, and for saved jobs three days before
  the deadline and on the last day
- Croatian and English, light and dark theme

## Data source

The jobs come from the JSON API behind the public list on selekcija.gov.hr. It
needs no login. The API is undocumented, so it can change without notice.
`src/utils/fetch-jobs.ts` holds the request.

- New jobs appear on Fridays, usually between 14:00 and 16:00, and stay open for
  15 days.
- `ZupanijaNaziv` is unreliable: 20 of 67 recent jobs in Rijeka say Grad Zagreb.
  Filter by `MjestoRada`.

## Development

```bash
npm install        # install dependencies
npm run dev        # start dev server
npm run check      # lint, typecheck, unit tests and build
npm run test:e2e   # run the built extension in Chromium against a local stand-in
npm run test:live  # run the built extension in Chromium against selekcija.gov.hr
```

Node comes from `.nvmrc`. Run `npx playwright install chromium` once before
`npm run test:e2e`.

To try it by hand, run `npm run build` and load `dist/` as an unpacked extension
in `chrome://extensions`.

## Permissions

- `storage` keeps the last fetched job list on your device and your settings in
  Chrome sync.
- `notifications` is optional. Chrome asks for it when you switch on
  notifications in the settings.
- `alarms` runs the background check every three hours.
- Access to `https://selekcija.gov.hr/*` reads the jobs. The extension asks for
  no other site.

## License

MIT. The Public Sans font uses the SIL Open Font License, see
`public/licenses/public-sans-OFL.txt`.
