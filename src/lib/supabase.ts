import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const RUNTIME_CONFIG_KEY = 'proposalpro_supabase_runtime_v1'

interface RuntimeSupabaseConfig {
  url: string
  anonKey: string
}

function readRuntimeConfig(): RuntimeSupabaseConfig | null {
  try {
    const raw = localStorage.getItem(RUNTIME_CONFIG_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<RuntimeSupabaseConfig>
    if (parsed.url && parsed.anonKey) {
      return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() }
    }
    return null
  } catch {
    return null
  }
}

function isValidCreds(url?: string, key?: string): boolean {
  return Boolean(
    url &&
      key &&
      url.startsWith('http') &&
      !url.includes('your-project-ref') &&
      !key.includes('your-supabase-anon-key')
  )
}

const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()
const runtimeCfg = typeof window !== 'undefined' ? readRuntimeConfig() : null

const activeUrl = isValidCreds(envUrl, envKey) ? envUrl : runtimeCfg?.url
const activeKey = isValidCreds(envUrl, envKey) ? envKey : runtimeCfg?.anonKey

export const configSource: 'env' | 'runtime' | 'none' = isValidCreds(envUrl, envKey)
  ? 'env'
  : isValidCreds(runtimeCfg?.url, runtimeCfg?.anonKey)
  ? 'runtime'
  : 'none'

export let isSupabaseConfigured = isValidCreds(activeUrl, activeKey)

export let supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(activeUrl!, activeKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null

export function getActiveSupabaseUrl(): string {
  return activeUrl ?? ''
}

export function saveRuntimeSupabaseConfig(url: string, anonKey: string): void {
  const cleanUrl = url.trim()
  const cleanKey = anonKey.trim()
  if (!isValidCreds(cleanUrl, cleanKey)) {
    throw new Error('Please provide a valid https:// Supabase Project URL and Anon Key.')
  }
  localStorage.setItem(RUNTIME_CONFIG_KEY, JSON.stringify({ url: cleanUrl, anonKey: cleanKey }))
  window.location.reload()
}

export function clearRuntimeSupabaseConfig(): void {
  localStorage.removeItem(RUNTIME_CONFIG_KEY)
  window.location.reload()
}
