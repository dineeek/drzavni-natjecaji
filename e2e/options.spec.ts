import { expect, test } from './fixtures.ts';

test('settings are saved at once and can be removed', async ({ extension }) => {
  const page = await extension.context.newPage();
  const status = page.getByRole('status');

  await page.goto(`${extension.url}/options.html`);
  await page.getByLabel('Mjesto rada').fill('Rijeka');
  await page.keyboard.press('Enter');
  await expect(status).toContainText('Spremljeno');
  await page.getByRole('checkbox', { name: /VSS/ }).check();
  await page.getByRole('checkbox', { name: /Javi mi/ }).click();
  await expect(page.getByRole('checkbox', { name: /Javi mi/ })).toBeChecked();
  await page.reload();

  await expect(page.getByRole('listitem')).toHaveText(['Rijeka 2']);
  await expect(page.getByRole('checkbox', { name: /VSS/ })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: /Javi mi/ })).toBeChecked();

  await page.getByRole('button', { name: 'Ukloni: Rijeka' }).click();
  await page.reload();

  await expect(page.getByRole('checkbox', { name: /VSS/ })).toBeChecked();
  await expect(page.getByRole('listitem')).toHaveCount(0);
});

test('an everyday word shows what it finds', async ({ extension }) => {
  const page = await extension.context.newPage();
  const status = page.getByRole('status');

  await page.goto(`${extension.url}/options.html`);
  await expect(status).toBeEmpty();
  await page.getByRole('combobox', { name: 'Posao' }).fill('informatika');
  await page.keyboard.press('Enter');

  await expect(page.getByRole('listitem')).toHaveText(['informatika 1']);
  await expect(status).toContainText('1 natječaj za Vas');
  await expect(status).toContainText('Informatički tehničar');

  await page.getByRole('button', { name: 'Ukloni: informatika' }).click();
  await page
    .getByRole('combobox', { name: 'Posao' })
    .fill('pilot, referent, Pilot');
  await page.getByRole('button', { name: 'Dodaj' }).first().click();

  await expect(page.getByRole('listitem')).toHaveText([
    'pilot 0',
    'referent 1'
  ]);
  await page.getByRole('button', { name: 'Ukloni: referent' }).click();
  await expect(status).toContainText('Trenutačno nema natječaja za Vas');
});
