# Državni natječaji

Unofficial Chrome extension that lists open civil service jobs in Croatia. It
reads them from [selekcija.gov.hr](https://selekcija.gov.hr) and has no
connection to the ministry that runs the site.

The extension is in development and isn't in the Chrome Web Store yet.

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
npm run test:live  # run the built extension in Chromium against selekcija.gov.hr
```

Node comes from `.nvmrc`. Run `npx playwright install chromium` once before
`npm run test:live`.

To try it by hand, run `npm run build` and load `dist/` as an unpacked extension
in `chrome://extensions`.

## Permissions

- `storage` keeps the last fetched job list on your device and your settings in
  Chrome sync.
- `alarms` runs the background check every three hours.
- Access to `https://selekcija.gov.hr/*` reads the jobs. The extension asks for
  no other site.

## License

MIT
