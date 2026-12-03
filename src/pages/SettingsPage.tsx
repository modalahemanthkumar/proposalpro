import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  FlaskConical,
  KeyRound,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useAuth } from '../contexts/AuthContext'
import {
  clearAiProviderConfig,
  getActiveAiConfig,
  saveAiProviderConfig,
  testAiApiKey,
  workspaceApiKeyService,
} from '../services/apiKeyService'
import type { AiProvider, WorkspaceApiKey } from '../types/proposal'
import { formatShortDate } from '../utils/format'

export function SettingsPage() {
  const { userId, profile, updateProfile } = useAuth()
  const [fullName, setFullName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [roleTitle, setRoleTitle] = useState('')
  const [brandAccent, setBrandAccent] = useState('#4F46E5')
  const [defaultCurrency, setDefaultCurrency] = useState('USD')
  const [defaultTerms, setDefaultTerms] = useState('')
  const [saved, setSaved] = useState(false)

  // AI Provider API Key
  const initialAi = getActiveAiConfig()
  const [aiProvider, setAiProvider] = useState<AiProvider>(initialAi.provider)
  const [aiApiKey, setAiApiKey] = useState(initialAi.apiKey)
  const [showAiKey, setShowAiKey] = useState(false)
  const [aiSource, setAiSource] = useState(initialAi.source ?? 'none')
  const [aiStatusMsg, setAiStatusMsg] = useState<string | null>(null)
  const [aiErrorMsg, setAiErrorMsg] = useState<string | null>(null)
  const [testingAi, setTestingAi] = useState(false)

  // Workspace REST API Keys (`pp_live_...`)
  const [apiKeys, setApiKeys] = useState<WorkspaceApiKey[]>([])
  const [newKeyName, setNewKeyName] = useState('')
  const [creatingKey, setCreatingKey] = useState(false)
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null)
  const [copiedNewKey, setCopiedNewKey] = useState(false)

  useEffect(() => {
    if (!profile) return
    setFullName(profile.full_name)
    setCompanyName(profile.company_name)
    setRoleTitle(profile.role_title)
    setBrandAccent(profile.brand_accent)
    setDefaultCurrency(profile.default_currency)
    setDefaultTerms(profile.default_terms)
  }, [profile])

  useEffect(() => {
    if (!userId) return
    workspaceApiKeyService.listKeys(userId).then(setApiKeys)
  }, [userId])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateProfile({
      full_name: fullName,
      company_name: companyName,
      role_title: roleTitle,
      brand_accent: brandAccent,
      default_currency: defaultCurrency,
      default_terms: defaultTerms,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const handleSaveAiKey = (e: React.FormEvent) => {
    e.preventDefault()
    setAiErrorMsg(null)
    setAiStatusMsg(null)
    saveAiProviderConfig(aiProvider, aiApiKey)
    const updated = getActiveAiConfig()
    setAiSource(updated.source ?? 'none')
    setAiStatusMsg(
      updated.apiKey
        ? `${aiProvider === 'gemini' ? 'Gemini' : 'OpenAI'} API key saved! AI generation will use your key.`
        : 'AI API key cleared.'
    )
  }

  const handleTestAiKey = async () => {
    setTestingAi(true)
    setAiErrorMsg(null)
    setAiStatusMsg(null)
    try {
      const msg = await testAiApiKey(aiProvider, aiApiKey)
      saveAiProviderConfig(aiProvider, aiApiKey)
      setAiSource('browser')
      setAiStatusMsg(msg)
    } catch (err) {
      setAiErrorMsg(err instanceof Error ? err.message : 'API key verification failed.')
    } finally {
      setTestingAi(false)
    }
  }

  const handleClearAiKey = () => {
    clearAiProviderConfig()
    const next = getActiveAiConfig()
    setAiApiKey(next.apiKey)
    setAiSource(next.source ?? 'none')
    setAiStatusMsg('Saved AI key removed.')
    setAiErrorMsg(null)
  }

  const handleCreateWorkspaceKey = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId) return
    setCreatingKey(true)
    try {
      const { record, plainKey } = await workspaceApiKeyService.createKey(
        userId,
        newKeyName || 'Business CRM Integration'
      )
      setApiKeys((prev) => [record, ...prev])
      setNewlyCreatedKey(plainKey)
      setNewKeyName('')
    } finally {
      setCreatingKey(false)
    }
  }

  const handleRevokeWorkspaceKey = async (keyId: string) => {
    if (!userId) return
    await workspaceApiKeyService.revokeKey(userId, keyId)
    setApiKeys((prev) =>
      prev.map((k) => (k.id === keyId ? { ...k, revoked_at: new Date().toISOString() } : k))
    )
  }

  const backendEndpoint = `${window.location.origin}/api/proposals/generate`

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-slate-900">
              API Keys &amp; Workspace Settings
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage your AI model API keys, REST API keys, and firm proposal defaults.
            </p>
          </div>
          <Link
            to="/app/api-testing"
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <FlaskConical className="h-4 w-4 text-indigo-300" />
            Open API Testing Console
          </Link>
        </div>

        {/* 1. AI Provider API Key Card */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  AI Model API Key (Gemini or OpenAI)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Power business proposal synthesis and section rewriting with your own model API
                  key, or configure keys in your backend <code className="font-mono bg-slate-100 px-1 rounded">.env</code>.
                </p>
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono border ${
                aiSource !== 'none'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {aiSource === 'browser'
                ? 'API Key Active'
                : aiSource === 'env'
                ? '.env Key Active'
                : 'Using Built-in Synthesizer'}
            </span>
          </div>

          <form onSubmit={handleSaveAiKey} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  AI Provider
                </label>
                <select
                  value={aiProvider}
                  onChange={(e) => setAiProvider(e.target.value as AiProvider)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="gemini">Google Gemini 2.5 Flash</option>
                  <option value="openai">OpenAI GPT-4o-mini</option>
                </select>
              </div>

              <div className="sm:col-span-8">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {aiProvider === 'gemini' ? 'Gemini API Key' : 'OpenAI API Key'}
                </label>
                <div className="relative">
                  <input
                    type={showAiKey ? 'text' : 'password'}
                    value={aiApiKey}
                    onChange={(e) => setAiApiKey(e.target.value)}
                    placeholder={aiProvider === 'gemini' ? 'AIzaSy...' : 'sk-...'}
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAiKey((v) => !v)}
                    aria-label={showAiKey ? 'Hide API key' : 'Show API key'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showAiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            {aiStatusMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {aiStatusMsg}
              </div>
            )}
            {aiErrorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {aiErrorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {aiSource === 'browser' ? (
                <button
                  type="button"
                  onClick={handleClearAiKey}
                  className="text-xs text-rose-600 hover:underline cursor-pointer"
                >
                  Clear saved key
                </button>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Verify your key live before generating proposals.
                </span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestAiKey}
                  disabled={testingAi || !aiApiKey.trim()}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
                >
                  {testingAi ? 'Testing...' : 'Verify Key'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Save AI Key
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* 2. Business Proposal REST API Keys (`x-api-key`) */}
        <section className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <KeyRound className="h-5 w-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Business Proposal API Keys (<code className="font-mono text-xs">x-api-key</code>)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Generate workspace API keys (SHA-256 hashed on the backend) to trigger automated
                business proposals from your CRM, ERP, or the API Testing console.
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateWorkspaceKey} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key label (e.g. HubSpot Deal Sync, Production ERP)"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              disabled={creatingKey}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              {creatingKey ? 'Generating...' : 'Generate API Key'}
            </button>
          </form>

          {newlyCreatedKey && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-900">
                  Copy your new API key now — it will not be shown in full again:
                </p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(newlyCreatedKey)
                    setCopiedNewKey(true)
                    setTimeout(() => setCopiedNewKey(false), 2000)
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-xs font-medium text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedNewKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedNewKey ? 'Copied' : 'Copy'}
                </button>
              </div>
              <code className="block font-mono text-xs bg-white px-3 py-2 rounded-lg border border-emerald-200 text-slate-900 break-all">
                {newlyCreatedKey}
              </code>
            </div>
          )}

          {apiKeys.length > 0 && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {apiKeys.map((k) => (
                <div
                  key={k.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs bg-white"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{k.name}</span>
                      {k.revoked_at ? (
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-mono text-[10px]">
                          Revoked
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[10px]">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                      {k.key_prefix} · Created {formatShortDate(k.created_at)}
                    </p>
                  </div>
                  {!k.revoked_at && (
                    <button
                      type="button"
                      onClick={() => handleRevokeWorkspaceKey(k.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Revoke API key"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl bg-slate-950 text-slate-300 p-4 font-mono text-[11px] overflow-x-auto">
            <p className="text-slate-400 mb-2"># Generate &amp; save a Business Proposal via Backend API</p>
            <pre>{`curl -X POST "${backendEndpoint}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${newlyCreatedKey || 'pp_live_your_workspace_api_key'}" \\
  -d '{"projectTitle":"Q3 Strategic Partnership","clientName":"Jordan Avery","clientCompany":"Meridian Holdings","brief":"Joint co-selling charter & 90-day enterprise rollout","budgetHint":45000,"saveToDatabase":true}'`}</pre>
          </div>
        </section>

        {/* 3. Business Profile & Default Commercial Terms */}
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-5"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Firm Identity &amp; Default Commercial Terms
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Firm / Company Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Role Title</label>
              <input
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Default Currency
              </label>
              <select
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Brand Accent Color
              </label>
              <input
                type="color"
                value={brandAccent}
                onChange={(e) => setBrandAccent(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 p-1 cursor-pointer"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Default Commercial Terms
            </label>
            <textarea
              rows={3}
              value={defaultTerms}
              onChange={(e) => setDefaultTerms(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-3">
            {saved && (
              <span className="text-xs text-emerald-600 font-medium inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Preferences saved
              </span>
            )}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  )
}
