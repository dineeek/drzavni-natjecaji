import { type BrowserContext, chromium, type Worker } from '@playwright/test';
import { resolve } from 'node:path';

export interface IExtension {
  context: BrowserContext;
  serviceWorker: Worker;
  url: string;
}

export async function openExtension(
  directory: string,
  extraArgs: string[] = [],
  deviceScaleFactor = 1
): Promise<IExtension> {
  const extensionDirectory = resolve(import.meta.dirname, '..', directory);
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    locale: 'hr-HR',
    viewport: { width: 540, height: 600 },
    deviceScaleFactor,
    args: [
      '--lang=hr',
      `--disable-extensions-except=${extensionDirectory}`,
      `--load-extension=${extensionDirectory}`,
      ...extraArgs
    ]
  });
  const serviceWorker =
    context.serviceWorkers()[0] ??
    (await context.waitForEvent('serviceworker'));

  return {
    context,
    serviceWorker,
    url: `chrome-extension://${new URL(serviceWorker.url()).host}`
  };
}
