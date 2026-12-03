import { useState } from 'react'
import {
  CheckCircle2,
  Copy,
  FlaskConical,
  Play,
  PlayCircle,
  Terminal,
  XCircle,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { getActiveAiConfig } from '../services/apiKeyService'

interface EndpointPreset {
  id: string
  label: string
  method: 'GET' | 'POST' | 'DELETE'
  path: string
  needsApiKey?: boolean
  body?: string
}

const PRESETS: EndpointPreset[] = [
  {
    id: 'health',
    label: 'Health Check',
    method: 'GET',
    path: '/api/health',
  },
  {
    id: 'create-key',
    label: 'Create API Key',
    method: 'POST',
    path: '/api/api-keys',
    body: JSON.stringify({ name: 'API Tester Key' }, null, 2),
  },
  {
    id: 'generate',
    label: 'Generate Proposal',
    method: 'POST',
    path: '/api/proposals/generate',
    needsApiKey: true,
    body: JSON.stringify(
      {
        projectTitle: 'Q4 Strategic Enterprise Partnership',
        businessCategory: 'Strategic Partnership',
        clientName: 'Jordan Avery',
        clientCompany: 'Meridian Holdings',
        brief: 'Joint co-selling charter, enterprise pricing schedule, and 90-day rollout.',
        tone: 'executive',
        currency: 'USD',
        budgetHint: 45000,
        timelineWeeks: 8,
        saveToDatabase: true,
      },
      null,
      2
    ),
  },
  {
    id: 'list-proposals',
    label: 'List Proposals',
    method: 'GET',
    path: '/api/proposals',
  },
  {
    id: 'list-clients',
    label: 'List Clients',
    method: 'GET',
    path: '/api/clients',
  },
  {
    id: 'portal-view',
    label: 'Client Portal GET',
    method: 'GET',
    path: '/api/portal/northstar-ai-quote',
  },
]

interface SuiteResult {
  name: string
  passed: boolean
  status: number | string
  durationMs: number
  detail: string
}

export function ApiTestingPage() {
  const [baseUrl, setBaseUrl] = useState('')
  const [method, setMethod] = useState<'GET' | 'POST' | 'DELETE'>('POST')
  const [path, setPath] = useState('/api/proposals/generate')
  const [apiKeyHeader, setApiKeyHeader] = useState('pp_live_test_key_0001')
  const [requestBody, setRequestBody] = useState(PRESETS[2].body ?? '')

  const [running, setRunning] = useState(false)
  const [statusCode, setStatusCode] = useState<number | null>(null)
  const [latencyMs, setLatencyMs] = useState<number | null>(null)
  const [responseBody, setResponseBody] = useState<string>('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [suiteRunning, setSuiteRunning] = useState(false)
  const [suiteResults, setSuiteResults] = useState<SuiteResult[]>([])

  const aiConfig = getActiveAiConfig()

  const applyPreset = (preset: EndpointPreset) => {
    setMethod(preset.method)
    setPath(preset.path)
    setRequestBody(preset.body ?? '')
    setErrorMsg(null)
  }

  const executeRequest = async () => {
    setRunning(true)
    setErrorMsg(null)
    const start = performance.now()
    try {
      const targetUrl = `${baseUrl.replace(/\/$/, '')}${path}`
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }
      if (apiKeyHeader.trim()) {
        headers['x-api-key'] = apiKeyHeader.trim()
      }
      if (aiConfig.apiKey) {
        headers['x-ai-key'] = aiConfig.apiKey
        headers['x-ai-provider'] = aiConfig.provider
      }

      const resp = await fetch(targetUrl, {
        method,
        headers,
        ...(method !== 'GET' && requestBody.trim() ? { body: requestBody } : {}),
      })

      const elapsed = Math.round(performance.now() - start)
      setStatusCode(resp.status)
      setLatencyMs(elapsed)

      const text = await resp.text()
      try {
        const parsed = JSON.parse(text)
        setResponseBody(JSON.stringify(parsed, null, 2))
        if (parsed.plainKey) {
          setApiKeyHeader(parsed.plainKey)
        }
      } catch {
        setResponseBody(text)
      }
    } catch (err) {
      setStatusCode(null)
      setLatencyMs(null)
      setErrorMsg(
        err instanceof Error
          ? `${err.message}. Start the backend server with "npm run server" or enter a reachable backend URL.`
          : 'Network error reaching backend API.'
      )
    } finally {
      setRunning(false)
    }
  }

  const runFullSuite = async () => {
    setSuiteRunning(true)
    setSuiteResults([])
    const results: SuiteResult[] = []
    const root = baseUrl.replace(/\/$/, '')

    const runStep = async (
      name: string,
      urlPath: string,
      init: RequestInit,
      expectStatus: number
    ) => {
      const t0 = performance.now()
      try {
        const res = await fetch(`${root}${urlPath}`, init)
        const dt = Math.round(performance.now() - t0)
        const json = await res.json().catch(() => ({}))
        results.push({
          name,
          passed: res.status === expectStatus,
          status: res.status,
          durationMs: dt,
          detail: res.status === expectStatus ? 'Matched expected status' : JSON.stringify(json),
        })
        return json
      } catch (err) {
        results.push({
          name,
          passed: false,
          status: 'ERR',
          durationMs: Math.round(performance.now() - t0),
          detail: err instanceof Error ? err.message : 'Connection failed (run npm run server)',
        })
        return null
      }
    }

    await runStep('1. GET /api/health', '/api/health', { method: 'GET' }, 200)

    const keyData = await runStep(
      '2. POST /api/api-keys (Create Key)',
      '/api/api-keys',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Suite Verification Key' }),
      },
      201
    )

    await runStep(
      '3. Reject invalid x-api-key (401)',
      '/api/proposals/generate',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': 'pp_live_invalid' },
        body: JSON.stringify({ projectTitle: 'Unauthorized Check' }),
      },
      401
    )

    const activeKey = keyData?.plainKey || apiKeyHeader
    if (keyData?.plainKey) setApiKeyHeader(keyData.plainKey)

    const genData = await runStep(
      '4. POST /api/proposals/generate (Business Proposal + ROI)',
      '/api/proposals/generate',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': activeKey,
          ...(aiConfig.apiKey
            ? { 'x-ai-key': aiConfig.apiKey, 'x-ai-provider': aiConfig.provider }
            : {}),
        },
        body: PRESETS[2].body,
      },
      200
    )

    await runStep('5. GET /api/proposals', '/api/proposals', { method: 'GET' }, 200)

    const shareToken = genData?.savedProposal?.share_token || 'northstar-ai-quote'
    await runStep(
      `6. GET /api/portal/${shareToken}`,
      `/api/portal/${shareToken}`,
      { method: 'GET' },
      200
    )

    setSuiteResults([...results])
    setSuiteRunning(false)
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-indigo-600 uppercase tracking-wider font-semibold">
              <FlaskConical className="h-3.5 w-3.5" />
              Backend Verification
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl text-slate-900 mt-0.5">
              API Testing Console
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Test backend business proposal endpoints, <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">x-api-key</code>{' '}
              auth, and automated integration checks.
            </p>
          </div>

          <button
            type="button"
            onClick={runFullSuite}
            disabled={suiteRunning}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer self-start sm:self-auto"
          >
            <PlayCircle className="h-4 w-4" />
            {suiteRunning ? 'Running API Suite...' : 'Run Full API Test Suite'}
          </button>
        </div>

        {/* Suite Results Banner */}
        {suiteResults.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Automated API Suite Results ({suiteResults.filter((r) => r.passed).length}/
                {suiteResults.length} Passed)
              </h2>
              <span className="text-[11px] font-mono text-slate-400">
                CLI equivalent: npm run test:api
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {suiteResults.map((res) => (
                <div
                  key={res.name}
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                    res.passed
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50/70 border-rose-200 text-rose-950'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {res.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{res.name}</p>
                      {!res.passed && (
                        <p className="text-[11px] text-rose-700 truncate">{res.detail}</p>
                      )}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] shrink-0">
                    {res.status} · {res.durationMs}ms
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Preset Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                path === preset.path && method === preset.method
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="font-mono text-[10px] opacity-75">{preset.method}</span>
              {preset.label}
            </button>
          ))}
        </div>

        {/* Main Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Request Builder */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Terminal className="h-4 w-4 text-indigo-600" />
              Request Builder
            </div>

            <div className="grid grid-cols-12 gap-2">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as 'GET' | 'POST' | 'DELETE')}
                className="col-span-3 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs font-semibold"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="DELETE">DELETE</option>
              </select>
              <input
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                className="col-span-9 px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Backend Base URL (blank = Vite /api proxy)
                </label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="http://127.0.0.1:8787"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  x-api-key Header
                </label>
                <input
                  type="text"
                  value={apiKeyHeader}
                  onChange={(e) => setApiKeyHeader(e.target.value)}
                  placeholder="pp_live_..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"
                />
              </div>
            </div>

            {method !== 'GET' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  JSON Request Body
                </label>
                <textarea
                  rows={11}
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-400">
                Start local backend via <code className="font-mono bg-slate-100 px-1 rounded">npm run server</code>
              </span>
              <button
                type="button"
                onClick={executeRequest}
                disabled={running}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 text-emerald-400" />
                {running ? 'Sending...' : 'Send Request'}
              </button>
            </div>
          </div>

          {/* Response Inspector */}
          <div className="lg:col-span-6 bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-slate-400">Response</span>
                {statusCode !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold ${
                      statusCode >= 200 && statusCode < 300
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    HTTP {statusCode}
                  </span>
                )}
                {latencyMs !== null && (
                  <span className="text-[11px] font-mono text-slate-400">{latencyMs} ms</span>
                )}
              </div>

              {responseBody && (
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(responseBody)}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-mono text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  Copy JSON
                </button>
              )}
            </div>

            <div className="p-5 flex-1 overflow-auto max-h-[520px]">
              {errorMsg ? (
                <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-200 leading-relaxed">
                  {errorMsg}
                </div>
              ) : responseBody ? (
                <pre className="font-mono text-xs leading-relaxed text-emerald-200 whitespace-pre-wrap break-words">
                  {responseBody}
                </pre>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-center text-slate-500 text-xs space-y-2">
                  <FlaskConical className="h-6 w-6 text-slate-600" />
                  <p>Select an endpoint preset and click &ldquo;Send Request&rdquo; or run the full suite.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
