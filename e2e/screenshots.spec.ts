import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { IPreferences } from '../src/models/preferences.model.ts';
import { expect, test } from './fixtures.ts';
import sampleJobs from './sample-jobs.json' with { type: 'json' };
import { createRecord } from './selekcija-server.ts';

const ROOT = resolve(import.meta.dirname, '..');
const POPUP_HEIGHT = 600;
const SETTINGS_HEIGHT = 548;
const PREFERENCES: IPreferences = {
  keywords: ['informatika', 'inspektor'],
  towns: ['Zagreb', 'Rijeka', 'Split'],
  educationLevels: [],
  notify: true
};

const readBase64 = (path: string): string =>
  readFileSync(resolve(ROOT, path)).toString('base64');

const toImage = (png: Buffer | string): string =>
  `data:image/png;base64,${typeof png === 'string' ? png : png.toString('base64')}`;

const ICON = `data:image/svg+xml;base64,${readBase64('design/icons/magnifier.svg')}`;
const FONT_FACES = [
  ['latin-ext', 'U+0100-02BA, U+20A0-20AB'],
  ['latin', 'U+0000-00FF, U+2000-206F, U+20AC']
]
  .map(
    ([subset, range]) =>
      `@font-face { font-family: 'Public Sans'; font-weight: 400 800; src: url(data:font/woff2;base64,${readBase64(`src/styles/fonts/public-sans-${subset}.woff2`)}); unicode-range: ${range}; }`
  )
  .join('');
const STYLES = `<style>
  ${FONT_FACES}
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; overflow: hidden; background: #ededea; color: #1b1b19; font: 21px/1.45 'Public Sans'; }
  body.dark { background: #1b1b1a; color: #f2f2ef; }
  .checks { position: absolute; background: repeating-conic-gradient(#fff 0 25%, #d8131f 0 50%) 0 0 / calc(var(--size) * 2) calc(var(--size) * 2); }
  .shot { position: absolute; border-radius: 10px; box-shadow: 0 24px 60px rgb(0 0 0 / 28%), 0 2px 8px rgb(0 0 0 / 18%); }
  h1 { font-weight: 780; letter-spacing: -0.02em; line-height: 1.12; text-wrap: balance; }
  .text { position: absolute; }
  .text p { margin-top: 18px; color: #55554f; text-wrap: pretty; }
  .dark .text p { color: #b9b8b2; }
  .source { position: absolute; left: 144px; bottom: 44px; color: #66665f; font-size: 15px; }
  .dark .source { color: #abaaa4; }
</style>`;

test.use({ deviceScaleFactor: 2 });

test('README and store images', async ({
  server,
  extension,
  openPopup,
  setPreferences,
  runBackgroundCheck
}) => {
  test.setTimeout(60_000);

  const canvas = await extension.context.newPage();
  const draw = async (
    path: string,
    [width, height]: [number, number],
    body: string,
    theme = ''
  ) => {
    await canvas.setViewportSize({ width, height });
    await canvas.setContent(`${STYLES}<body class="${theme}">${body}`);
    await canvas.evaluate(() => document.fonts.ready);
    await canvas.screenshot({ path: resolve(ROOT, path), scale: 'css' });
  };
  const drawSlide = (
    name: string,
    title: string,
    text: string,
    shot: Buffer,
    theme = ''
  ) =>
    draw(
      `assets/store/${name}.png`,
      [1280, 800],
      `<div class="checks" style="--size: 40px; inset: 0 auto 0 0; width: 80px"></div>
       <div class="text" style="left: 144px; top: 150px; width: 460px">
         <img src="${ICON}" width="76" style="margin-left: -6px">
         <h1 style="margin-top: 26px; font-size: 48px">${title}</h1><p>${text}</p>
       </div>
       <p class="source">Neslužbeno proširenje. Podaci: selekcija.gov.hr</p>
       <img class="shot" src="${toImage(shot)}" width="540" style="left: 672px; top: 100px">`,
      theme
    );
  const capture = async (page: Page, theme: 'light' | 'dark' = 'light') => {
    await page.emulateMedia({ colorScheme: theme });
    await page.mouse.move(0, 0);

    return page.screenshot();
  };

  server.serve(sampleJobs.map(createRecord));
  await setPreferences(PREFERENCES);
  await runBackgroundCheck();

  const popup = await openPopup();
  await expect(popup.locator('.matches .job').first()).toBeVisible();
  const matches = await capture(popup);
  const matchesDark = await capture(popup, 'dark');
  await popup.evaluate(() =>
    document.querySelector('.others')?.scrollIntoView()
  );
  const allJobs = await capture(popup);

  await popup.evaluate(() => scrollTo(0, 0));
  await setPreferences({ ...PREFERENCES, keywords: ['informatika'] });
  await popup.reload();
  await popup.locator('.matches .star').first().click();
  await popup
    .locator('.job', { hasText: 'Voditelj' })
    .first()
    .locator('.star')
    .click();
  await expect(popup.locator('.saved .job')).toHaveCount(2);
  await popup.evaluate(() => scrollTo(0, 0));
  const saved = await capture(popup);

  const settings = await extension.context.newPage();
  await settings.setViewportSize({ width: 540, height: SETTINGS_HEIGHT });
  await setPreferences({
    ...PREFERENCES,
    keywords: ['informatika', 'inspektor'],
    towns: ['Zagreb', 'Rijeka', 'Split']
  });
  await settings.goto(`${extension.url}/options.html`);
  await expect(settings.getByRole('status')).toContainText('za Vas');
  const settingsShot = await capture(settings);
  const settingsDark = await capture(settings, 'dark');

  for (const [name, shot] of Object.entries({
    'popup-light': matches,
    'popup-dark': matchesDark,
    saved,
    'settings-light': settingsShot,
    'settings-dark': settingsDark
  })) {
    await draw(
      `assets/screenshots/${name}.png`,
      [540, name.startsWith('settings') ? SETTINGS_HEIGHT : POPUP_HEIGHT],
      `<img src="${toImage(shot)}" width="540" style="display: block">`
    );
  }

  await drawSlide(
    '1-za-vas',
    'Natječaji za Vas na vrhu',
    'Upišite posao, mjesto i spremu. Proširenje iz cijelog popisa izdvoji ono što Vam odgovara.',
    matches
  );
  await drawSlide(
    '2-placa',
    'Plaća uz svaki natječaj',
    'Bruto iznos iz službenog koeficijenta i osnovice. Popis možete poredati po plaći ili mjestu.',
    allJobs
  );
  await drawSlide(
    '3-rokovi',
    'Rok koji nećete propustiti',
    'Spremite natječaj. Podsjetnik stiže tri dana prije roka i zadnji dan.',
    saved
  );
  await drawSlide(
    '4-postavke',
    'Odmah vidite što ste pronašli',
    'Uz svaku riječ i mjesto piše koliko je takvih natječaja sada otvoreno.',
    settingsShot
  );
  await drawSlide(
    '5-tamni-nacin',
    'I u tamnom načinu',
    'Izgled prati postavke Vašeg računala.',
    matchesDark,
    'dark'
  );

  await draw(
    'assets/store/promo-small.png',
    [440, 280],
    `<div class="checks" style="--size: 40px; inset: auto 0 0 0; height: 80px"></div>
     <div class="text" style="left: 32px; top: 40px; display: flex; gap: 20px; align-items: center">
       <img src="${ICON}" width="116"><h1 style="font-size: 44px">Državni<br>natječaji</h1>
     </div>`,
    'dark'
  );
  await draw(
    'assets/store/promo-marquee.png',
    [1400, 560],
    `<div class="checks" style="--size: 112px; inset: 0 0 0 auto; width: 560px"></div>
     <div class="text" style="left: 84px; top: 150px; width: 700px"><img src="${ICON}" width="120" style="margin-left: -8px">
       <h1 style="margin-top: 18px; font-size: 84px">Državni natječaji</h1></div>
     <img class="shot" src="${toImage(matches)}" width="540" style="left: 760px; top: 62px">`,
    'dark'
  );
  await draw(
    'assets/social-preview.png',
    [1280, 640],
    `<div class="checks" style="--size: 128px; inset: 0 0 0 auto; width: 512px"></div>
     <div class="text" style="left: 72px; top: 128px; width: 560px"><img src="${ICON}" width="104" style="margin-left: -8px">
       <h1 style="margin-top: 18px; font-size: 68px">Državni natječaji</h1>
       <p style="font-size: 25px">Croatian civil service jobs, with the ones that fit you on top.</p></div>
     <img class="shot" src="${toImage(matches)}" width="540" style="left: 676px; top: 76px">`,
    'dark'
  );
});
