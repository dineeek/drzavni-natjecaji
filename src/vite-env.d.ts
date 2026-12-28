/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SELEKCIJA_URL?: string;
}

interface ImportMeta {
  readonly env?: ImportMetaEnv;
}
