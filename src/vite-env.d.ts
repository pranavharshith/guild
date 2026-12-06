/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const __GUILD_BUILD_INFO__: {
  readonly app: string;
  readonly version: string;
  readonly commitSha: string;
  readonly buildTimestamp: string;
  readonly expectedMigration: string;
};
