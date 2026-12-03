import { DEMO_USER_ID } from '../data/mockSeed'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { AiProvider, AiProviderConfig, WorkspaceApiKey } from '../types/proposal'

const AI_CONFIG_KEY = 'proposalpro_ai_provider_config_v1'
const LOCAL_WORKSPACE_KEYS = 'proposalpro_demo_workspace_api_keys_v1'

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function generateSecretToken(): string {
  const bytes = new Uint8Array(20)
  crypto.getRandomValues(bytes)
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `pp_live_${hex}`
}

export function getActiveAiConfig(): AiProviderConfig {
  const envGemini = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim()
  const envOpenAi = (import.meta.env.VITE_OPENAI_API_KEY as string | undefined)?.trim()

  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AiProviderConfig>
      if (parsed.apiKey?.trim()) {
        return {
          provider: parsed.provider === 'openai' ? 'openai' : 'gemini',
          apiKey: parsed.apiKey.trim(),
          source: 'browser',
        }
      }
    }
  } catch {
    // ignore storage read error
  }

  if (envGemini && !envGemini.includes('your-gemini-api-key')) {
    return { provider: 'gemini', apiKey: envGemini, source: 'env' }
  }
  if (envOpenAi && !envOpenAi.includes('your-openai-api-key')) {
    return { provider: 'openai', apiKey: envOpenAi, source: 'env' }
  }

  return { provider: 'gemini', apiKey: '', source: 'none' }
}

export function saveAiProviderConfig(provider: AiProvider, apiKey: string): void {
  const cleanKey = apiKey.trim()
  if (!cleanKey) {
    localStorage.removeItem(AI_CONFIG_KEY)
    return
  }
  localStorage.setItem(AI_CONFIG_KEY, JSON.stringify({ provider, apiKey: cleanKey }))
}

export function clearAiProviderConfig(): void {
  localStorage.removeItem(AI_CONFIG_KEY)
}

export async function testAiApiKey(provider: AiProvider, apiKey: string): Promise<string> {
  const key = apiKey.trim()
  if (!key) throw new Error('Please enter an API key first.')

  if (provider === 'gemini') {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
        }),
      }
    )
    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}))
      throw new Error(errData?.error?.message || `Gemini API returned HTTP ${resp.status}`)
    }
    return 'Gemini 2.5 Flash key verified and ready!'
  }

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      max_tokens: 8,
      messages: [{ role: 'user', content: 'Reply with OK' }],
    }),
  })
  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({}))
    throw new Error(errData?.error?.message || `OpenAI API returned HTTP ${resp.status}`)
  }
  return 'OpenAI GPT-4o-mini key verified and ready!'
}

export const workspaceApiKeyService = {
  async listKeys(userId: string): Promise<WorkspaceApiKey[]> {
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('workspace_api_keys')
        .select('id, user_id, name, key_prefix, last_used_at, revoked_at, created_at')
        .order('created_at', { ascending: false })
      if (error) return []
      return (data ?? []) as WorkspaceApiKey[]
    }

    try {
      const raw = localStorage.getItem(LOCAL_WORKSPACE_KEYS)
      return raw ? (JSON.parse(raw) as WorkspaceApiKey[]) : []
    } catch {
      return []
    }
  },

  async createKey(
    userId: string,
    name: string
  ): Promise<{ record: WorkspaceApiKey; plainKey: string }> {
    const plainKey = generateSecretToken()
    const keyPrefix = `${plainKey.slice(0, 14)}...${plainKey.slice(-4)}`
    const keyHash = await sha256Hex(plainKey)

    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { data, error } = await supabase
        .from('workspace_api_keys')
        .insert({
          user_id: userId,
          name: name.trim() || 'Business Proposal API Key',
          key_prefix: keyPrefix,
          key_hash: keyHash,
        })
        .select('id, user_id, name, key_prefix, last_used_at, revoked_at, created_at')
        .single()
      if (error) throw error
      return { record: data as WorkspaceApiKey, plainKey }
    }

    const record: WorkspaceApiKey = {
      id: `key-${Date.now()}`,
      user_id: userId,
      name: name.trim() || 'Business Proposal API Key',
      key_prefix: keyPrefix,
      last_used_at: null,
      revoked_at: null,
      created_at: new Date().toISOString(),
    }
    const existing = await this.listKeys(userId)
    localStorage.setItem(LOCAL_WORKSPACE_KEYS, JSON.stringify([record, ...existing]))
    return { record, plainKey }
  },

  async revokeKey(userId: string, keyId: string): Promise<void> {
    const now = new Date().toISOString()
    if (isSupabaseConfigured && supabase && userId !== DEMO_USER_ID) {
      const { error } = await supabase
        .from('workspace_api_keys')
        .update({ revoked_at: now })
        .eq('id', keyId)
      if (error) throw error
      return
    }
    const existing = await this.listKeys(userId)
    localStorage.setItem(
      LOCAL_WORKSPACE_KEYS,
      JSON.stringify(existing.map((k) => (k.id === keyId ? { ...k, revoked_at: now } : k)))
    )
  },
}
