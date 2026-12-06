import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { isValidSupabaseUrl } from './security';

const RUNTIME_CFG_KEY = 'guild_base_supabase_cfg_v1';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
}

export function isEnvSupabaseConfigured(): boolean {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  return Boolean(
    envUrl &&
      envKey &&
      !envUrl.includes('your-project-ref') &&
      isValidSupabaseUrl(envUrl.trim()),
  );
}

export function getSupabaseConfig(): SupabaseRuntimeConfig | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (envUrl && envKey && !envUrl.includes('your-project-ref') && isValidSupabaseUrl(envUrl.trim())) {
    return { url: envUrl.trim(), anonKey: envKey.trim() };
  }

  try {
    const raw = localStorage.getItem(RUNTIME_CFG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SupabaseRuntimeConfig;
      if (parsed?.url && parsed?.anonKey && isValidSupabaseUrl(parsed.url.trim())) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
      }
    }
  } catch {
    // Ignore storage errors
  }

  return null;
}

export function saveSupabaseConfig(cfg: SupabaseRuntimeConfig | null): void {
  try {
    if (!cfg || !cfg.url.trim() || !cfg.anonKey.trim()) {
      localStorage.removeItem(RUNTIME_CFG_KEY);
    } else if (isValidSupabaseUrl(cfg.url.trim())) {
      localStorage.setItem(
        RUNTIME_CFG_KEY,
        JSON.stringify({ url: cfg.url.trim(), anonKey: cfg.anonKey.trim() }),
      );
    }
  } catch {
    // Ignore storage errors
  }
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const signature = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedKey === signature) {
    return cachedClient;
  }
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
  cachedKey = signature;
  return cachedClient;
}
