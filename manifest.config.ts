import { defineManifest } from '@crxjs/vite-plugin';
import { loadEnv } from 'vite';
import packageJson from './package.json' with { type: 'json' };
import { SELEKCIJA_URL } from './src/meta/selekcija-url.ts';

export const MIN_CHROME_VERSION = 111;

const NOTIFICATIONS = ['notifications'];
const ICONS = {
  16: 'icons/icon16.png',
  32: 'icons/icon32.png',
  48: 'icons/icon48.png',
  128: 'icons/icon128.png'
};

export default defineManifest(({ mode }) => {
  const isE2e = mode === 'e2e';
  const apiOrigin =
    loadEnv(mode, process.cwd()).VITE_SELEKCIJA_URL || SELEKCIJA_URL;

  return {
    manifest_version: 3,
    version: packageJson.version,
    name: '__MSG_extensionName__',
    short_name: 'Državni natječaji',
    description: '__MSG_extensionDescription__',
    default_locale: 'hr',
    minimum_chrome_version: String(MIN_CHROME_VERSION),

    permissions: ['storage', 'alarms', ...(isE2e ? NOTIFICATIONS : [])],
    optional_permissions: isE2e ? [] : NOTIFICATIONS,
    host_permissions: [`${apiOrigin}/*`],

    background: {
      service_worker: 'src/background/service-worker.ts',
      type: 'module'
    },

    options_ui: {
      page: 'options.html',
      open_in_tab: true
    },

    action: {
      default_icon: ICONS,
      default_popup: 'popup.html',
      default_title: 'Državni natječaji'
    },

    icons: ICONS
  };
});
