import { defineManifest } from '@crxjs/vite-plugin';
import packageJson from './package.json' with { type: 'json' };
import { SELEKCIJA_URL } from './src/meta/selekcija-url.ts';

export const MIN_CHROME_VERSION = 111;

export default defineManifest({
  manifest_version: 3,
  version: packageJson.version,
  name: '__MSG_extensionName__',
  description: '__MSG_extensionDescription__',
  default_locale: 'hr',
  minimum_chrome_version: String(MIN_CHROME_VERSION),

  permissions: ['storage', 'alarms'],
  host_permissions: [`${SELEKCIJA_URL}/*`],

  background: {
    service_worker: 'src/background/service-worker.ts',
    type: 'module'
  },

  options_ui: {
    page: 'options.html'
  },

  action: {
    default_popup: 'popup.html',
    default_title: '__MSG_extensionName__'
  }
});
