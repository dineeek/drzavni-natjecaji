import type { Locator, Page } from '@playwright/test';
import { resolve } from 'node:path';
import type { IPreferences } from '../src/models/preferences.model.ts';
import { expect, test } from './fixtures.ts';
import sampleJobs from './sample-jobs.json' with { type: 'json' };
import { createRecord } from './selekcija-server.ts';
import {
  drawLens,
  drawShot,
  drawText,
  FLOOR,
  ICON,
  type IShot,
  POPUP_WIDTH,
  STYLES
} from './store-images.ts';

const ASSETS = resolve(import.meta.dirname, '../assets');
const POPUP_HEIGHT = 600;
const SETTINGS_HEIGHT = 640;
const GROUND = {
  charcoal: '#1b1b1a',
  red: '#c20f1a',
  green: '#0d5b3e',
  blue: '#1a45b4'
};
const SOURCE =
  '<p style="left: 72px; bottom: 44px; font-size: 18px; opacity: 0.8">Neslužbeno proširenje. Podaci: selekcija.gov.hr</p>';
const PREFERENCES: IPreferences = {
  keywords: [],
  towns: ['Zagreb', 'Rijeka', 'Split'],
  educationLevels: ['master'],
  qualifications: ['Pravo'],
  showInternal: false,
  notify: true
};

test.use({ deviceScaleFactor: 3 });

async function capture(
  page: Page,
  target: Locator,
  theme: 'light' | 'dark' = 'light'
): Promise<IShot> {
  await page.emulateMedia({ colorScheme: theme });
  await page.mouse.move(0, 0);

  const focus = await target.evaluate(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const { x, y, width, height } = range.getBoundingClientRect();

    return { x: x + width / 2, y: y + height / 2 };
  });

  return { png: await page.screenshot(), focus };
}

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
    ground: string,
    body: string
  ) => {
    await canvas.setViewportSize({ width, height });
    await canvas.setContent(
      `${STYLES}<body style="--ground: ${ground}">${body}`
    );
    await canvas.evaluate(() => document.fonts.ready);
    await canvas.screenshot({ path: resolve(ASSETS, path), scale: 'css' });
  };

  const records = sampleJobs.map(createRecord);

  server.serve(records);
  await setPreferences(PREFERENCES);
  await runBackgroundCheck();

  const popup = await openPopup();
  const title = popup.locator('.title', {
    hasText: 'Viši savjetnik - specijalist'
  });
  await expect(popup.locator('.matches .job').first()).toBeVisible();
  const matches = await capture(popup, title);
  const matchesDark = await capture(popup, title, 'dark');
  const pay = await capture(popup, popup.locator('.matches .pay').nth(1));

  await setPreferences({
    ...PREFERENCES,
    keywords: ['informatika'],
    educationLevels: [],
    qualifications: []
  });
  await popup.reload();

  for (const title of ['Voditelj pododsjeka - I. vrste', 'Poreznik']) {
    await popup
      .locator('.others .job', { hasText: title })
      .first()
      .locator('.star')
      .click();
  }

  await expect(popup.locator('.saved .job')).toHaveCount(2);
  await runBackgroundCheck();
  server.serve(
    records.map(record =>
      record.RadnoMjestoNaziv === 'voditelj pododsjeka - I. vrste'
        ? {
            ...record,
            StatusNaziv: 'Pozivanje kandidata i postupak testiranja u tijeku'
          }
        : record
    )
  );
  await runBackgroundCheck();
  await popup.reload();
  await expect(popup.locator('.stage')).toBeVisible();
  await popup.evaluate(() => scrollTo(0, 0));
  const saved = await capture(popup, popup.locator('.stage'));

  const settings = await extension.context.newPage();
  await settings.setViewportSize({
    width: POPUP_WIDTH,
    height: SETTINGS_HEIGHT
  });
  await setPreferences(PREFERENCES);
  await settings.goto(`${extension.url}/options.html`);
  await expect(settings.getByRole('status')).toContainText('za Vas');
  const word = settings.getByRole('listitem').first();
  const settingsShot = await capture(settings, word);
  const settingsDark = await capture(settings, word, 'dark');

  for (const [name, shot] of Object.entries({
    'popup-light': matches,
    'popup-dark': matchesDark,
    saved,
    'settings-light': settingsShot,
    'settings-dark': settingsDark
  })) {
    await draw(
      `screenshots/${name}.png`,
      [
        POPUP_WIDTH,
        name.startsWith('settings') ? SETTINGS_HEIGHT : POPUP_HEIGHT
      ],
      '#fff',
      `<img src="data:image/png;base64,${shot.png.toString('base64')}" width="${POPUP_WIDTH}">`
    );
  }

  const slide: [number, number] = [1280, 800];
  const right = { left: 700, top: 96, width: POPUP_WIDTH };

  await draw(
    'store/1-za-vas.png',
    slide,
    GROUND.charcoal,
    `${FLOOR}
     ${drawText('Vaš državni posao na vrhu', 'Petkom često izađe više od sto natječaja. Vi odmah vidite svoje.')}
     <p style="left: 72px; top: 408px; font-size: 18px; opacity: 0.8">Neslužbeno proširenje. Podaci: selekcija.gov.hr</p>
     ${drawShot(matches, right)}
     ${drawLens(matches, right, { zoom: 1.9, radius: 182, angle: 52, shift: 40 })}`
  );
  await draw(
    'store/2-placa.png',
    slide,
    GROUND.red,
    `${drawText('Bruto plaća uz svaki natječaj', 'Službeni koeficijent puta službena osnovica. Dodatak za staž nije uračunat.', { width: 490 })}${SOURCE}
     ${drawShot(pay, { ...right, left: 596 })}
     ${drawLens(pay, { ...right, left: 596 }, { zoom: 3.1, radius: 158, shift: -6 })}`
  );
  await draw(
    'store/3-rokovi.png',
    slide,
    GROUND.green,
    `${drawText('Pratite natječaj do rješenja', 'Spremite ga zvjezdicom i nakon roka vidite dokle je postupak stigao. Uz uključene obavijesti stiže i podsjetnik prije roka.')}${SOURCE}
     ${drawShot(saved, right)}
     ${drawLens(saved, right, { zoom: 2.5, radius: 172, angle: 135, shift: 0 })}`
  );
  await draw(
    'store/4-ikona.png',
    slide,
    GROUND.blue,
    `${drawText('Jedan pogled na ikonu', 'Broj pokazuje koliko je natječaja za Vas. Crven je kad ima novih.', { width: 540 })}${SOURCE}
     <div class="glow"></div>
     <img src="${ICON}" width="560" style="left: 664px; top: 96px">
     <div class="badge" style="left: 1000px; top: 508px; width: 214px; height: 178px; border-radius: 46px; font-size: 138px; line-height: 176px">5</div>`
  );
  await draw(
    'store/5-struka.png',
    slide,
    GROUND.charcoal,
    `${drawText('Natječaji za Vašu struku', 'Odaberite struku, npr. Pravo ili Ekonomija. Odmah vidite koliko je takvih natječaja otvoreno.')}${SOURCE}
     ${drawShot(settingsShot, { ...right, top: 80 })}
     ${drawLens(settingsShot, { ...right, top: 80 }, { zoom: 2.5, radius: 158, angle: 135, shift: 24 })}`
  );

  await draw(
    'store/promo-small.png',
    [440, 280],
    GROUND.red,
    `<div class="checks" style="--size: 56px; inset: 0; opacity: 0.16"></div>
     <img src="${ICON}" width="292" style="left: 196px; top: 22px">
     <h1 style="left: 26px; top: 84px; font-size: 45px">Državni<br>natječaji</h1>`
  );
  const marqueeShot = { left: 780, top: 54, width: 560 };
  await draw(
    'store/promo-marquee.png',
    [1400, 560],
    GROUND.charcoal,
    `${FLOOR}
     <h1 style="left: 76px; top: 116px; font-size: 104px">Državni<br>natječaji</h1>
     ${drawShot(matches, marqueeShot)}
     ${drawLens(matches, marqueeShot, { zoom: 1.75, radius: 172, angle: 52, shift: 40 })}`
  );
  const socialShot = { left: 700, top: 70, width: POPUP_WIDTH };
  await draw(
    'social-preview.png',
    [1280, 640],
    GROUND.charcoal,
    `${FLOOR}
     ${drawText('Državni natječaji', 'Croatian civil service jobs, with the ones that fit you on top.', { top: 100, size: 88 })}
     ${drawShot(matches, socialShot)}
     ${drawLens(matches, socialShot, { zoom: 1.9, radius: 178, angle: 52, shift: 40 })}`
  );
});
