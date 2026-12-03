import http from 'node:http'
import crypto from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex')
}

function randomToken(bytes = 10) {
  return crypto.randomBytes(bytes).toString('hex')
}

function calculateTotal(pricingItems = []) {
  return pricingItems.reduce((sum, item) => {
    if (item.optional && !item.selected) return sum
    return sum + Number(item.quantity || 1) * Number(item.unit_price || 0)
  }, 0)
}

function synthesizeBusinessProposal(input) {
  const company = (input.clientCompany || input.clientName || 'Your Organization').trim()
  const sender = (input.senderCompany || 'Atelier Advisory & Digital').trim()
  const title = (input.projectTitle || 'Strategic Business Proposal').trim()
  const category = input.businessCategory || 'B2B Commercial'
  const budget = Math.max(2500, Number(input.budgetHint) || 28500)
  const weeks = Math.max(2, Number(input.timelineWeeks) || 6)

  const discovery = Math.round((budget * 0.2) / 100) * 100
  const strategy = Math.round((budget * 0.3) / 100) * 100
  const delivery = Math.max(500, budget - discovery - strategy)
  const retainer = Math.round((budget * 0.18) / 100) * 100

  return {
    executive_summary: `${company} is positioned to capture significant commercial leverage through ${title}. ${sender} proposes a milestone-governed ${category} engagement built to accelerate revenue impact and deliver measurable ROI.`,
    problem_statement: `${company} currently faces fragmented commercial workflows and manual coordination overhead around ${title}, compressing operating margins and slowing execution speed.`,
    proposed_solution: `${sender} will execute ${title} across a structured ${weeks}-week engagement combining executive alignment, resilient operating architecture, and transparent KPI governance.`,
    deliverables: [
      'Commercial discovery audit & executive KPI charter',
      'Core operating framework & stakeholder implementation playbook',
      'Full rollout execution, enablement & ROI verification review',
      'Post-launch governance & executive reporting pack',
    ],
    roi_metrics: [
      { label: 'Projected 12-Mo ROI', value: '3.4x', detail: 'Revenue lift & efficiency gains' },
      { label: 'Target Payback', value: `${Math.max(2, Math.round(weeks * 0.8))} Mos`, detail: 'From rollout kickoff' },
      { label: 'Time Reclaimed', value: '18+ hrs/wk', detail: 'Across account & ops teams' },
    ],
    timeline: [
      {
        phase: 'Phase 1',
        duration: 'Week 1',
        milestone: 'Commercial Discovery & Baseline Audit',
        description: `Kickoff with ${input.clientName || company} and KPI baseline confirmation.`,
      },
      {
        phase: 'Phase 2',
        duration: `Weeks 2–${Math.max(2, Math.round(weeks * 0.6))}`,
        milestone: 'Strategy Blueprint & Pilot Rollout',
        description: 'Deliver core architecture, workflows, and stakeholder sign-off.',
      },
      {
        phase: 'Phase 3',
        duration: `Week ${weeks}`,
        milestone: 'Full Launch & ROI Handover',
        description: 'Organization-wide enablement and 90-day KPI tracking.',
      },
    ],
    pricing_items: [
      {
        id: 'api-item-1',
        name: 'Commercial Discovery & Blueprint',
        description: 'Stakeholder workshops, baseline audit, and KPI charter',
        quantity: 1,
        unit_price: discovery,
        optional: false,
        selected: true,
      },
      {
        id: 'api-item-2',
        name: 'Operating Model & Architecture',
        description: 'Core workflow design and commercial playbooks',
        quantity: 1,
        unit_price: strategy,
        optional: false,
        selected: true,
      },
      {
        id: 'api-item-3',
        name: `${title} — Execution & Launch`,
        description: 'End-to-end delivery, rollout governance, and team enablement',
        quantity: 1,
        unit_price: delivery,
        optional: false,
        selected: true,
      },
      {
        id: 'api-item-4',
        name: 'Quarterly Executive Advisory Retainer',
        description: 'Ongoing KPI reviews & priority leadership support',
        quantity: 1,
        unit_price: retainer,
        optional: true,
        selected: false,
      },
    ],
    terms: `40% mobilization deposit upon acceptance, 30% at Phase 2 milestone sign-off, 30% upon final delivery. Net 14 payment terms. Intellectual property transfers 100% to ${company} upon settlement.`,
  }
}

async function generateWithLlmOrSynthesizer(input, customAiKey, customProvider) {
  const geminiKey =
    (customProvider === 'gemini' && customAiKey) ||
    (!customProvider && customAiKey && customAiKey.startsWith('AIza') ? customAiKey : null) ||
    process.env.GEMINI_API_KEY
  const openAiKey =
    (customProvider === 'openai' && customAiKey) ||
    (!customProvider && customAiKey && customAiKey.startsWith('sk-') ? customAiKey : null) ||
    process.env.OPENAI_API_KEY

  const promptText = `You are ProposalPro AI, an elite B2B business proposal strategist.
Return strictly valid JSON with keys:
- executive_summary (string)
- problem_statement (string)
- proposed_solution (string)
- deliverables (array of 4-5 strings)
- roi_metrics (array of 3 objects: { label, value, detail })
- timeline (array of 3 objects: { phase, duration, milestone, description })
- pricing_items (array of 4 objects: { id, name, description, quantity, unit_price, optional, selected }) matching roughly ${input.budgetHint || 28500} ${input.currency || 'USD'}
- terms (string)
Title: ${input.projectTitle}. Client: ${input.clientName} (${input.clientCompany}). Category: ${input.businessCategory || 'B2B Commercial'}. Brief: ${input.brief}`

  if (geminiKey) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
          }),
        }
      )
      if (resp.ok) {
        const data = await resp.json()
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text
        if (raw) {
          const cleaned = raw.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim()
          return { proposal: JSON.parse(cleaned), engine: 'gemini-2.5-flash' }
        }
      }
    } catch {
      // fall through to local synthesizer
    }
  }

  if (openAiKey) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: promptText }],
        }),
      })
      if (resp.ok) {
        const data = await resp.json()
        const raw = data?.choices?.[0]?.message?.content
        if (raw) {
          return { proposal: JSON.parse(raw), engine: 'gpt-4o-mini' }
        }
      }
    } catch {
      // fall through to local synthesizer
    }
  }

  return { proposal: synthesizeBusinessProposal(input), engine: 'local-business-synthesizer' }
}

export function createApiRouter(options = {}) {
  const supabaseUrl = options.supabaseUrl ?? process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const supabaseKey =
    options.supabaseKey ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    process.env.VITE_SUPABASE_ANON_KEY

  const hasValidSupabase = Boolean(
    supabaseUrl &&
      supabaseKey &&
      supabaseUrl.startsWith('http') &&
      !supabaseUrl.includes('your-project-ref') &&
      !supabaseKey.includes('your-supabase-anon-key')
  )

  const supabase = hasValidSupabase ? createClient(supabaseUrl, supabaseKey) : null

  const store = {
    proposals: [
      {
        id: 'prop-102',
        share_token: 'northstar-ai-quote',
        title: 'AI Commercial Freight Quoting & Proposal Copilot',
        business_category: 'Consulting & AI',
        client_name: 'Marcus Chen',
        client_company: 'Northstar Logistics',
        client_email: 'm.chen@northstarfreight.com',
        sender_name: 'Alex Morgan',
        sender_company: 'Atelier Advisory & Digital',
        status: 'viewed',
        tone: 'technical',
        currency: 'USD',
        total_amount: 28500,
        view_count: 3,
        deliverables: ['Operating audit', 'AI quoting pipeline', 'Executive console'],
        roi_metrics: [
          { label: 'Projected 12-Mo ROI', value: '4.1x', detail: 'Efficiency & faster deal close' },
        ],
        timeline: [],
        pricing_items: [
          {
            id: 'item-1',
            name: 'Operational Audit & AI Platform',
            description: 'End-to-end commercial automation',
            quantity: 1,
            unit_price: 28500,
            optional: false,
            selected: true,
          },
        ],
        terms: '50% upon kickoff, 50% upon production sign-off.',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
    clients: [
      {
        id: 'cli-1',
        name: 'Elena Vance',
        company: 'Veloce Cloud',
        email: 'elena@velocecloud.io',
        industry: 'B2B Enterprise SaaS',
        notes: 'Expanding enterprise billing & commercial operations.',
        created_at: new Date().toISOString(),
      },
    ],
    apiKeys: [
      {
        id: 'key-default',
        name: 'Default Test API Key',
        key_prefix: 'pp_live_test...0001',
        key_hash: sha256('pp_live_test_key_0001'),
        revoked_at: null,
        last_used_at: null,
        created_at: new Date().toISOString(),
      },
    ],
  }

  async function verifyApiKey(apiKey) {
    if (!apiKey) return { valid: false, reason: 'Missing x-api-key header' }
    const hash = sha256(apiKey.trim())

    if (supabase && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { data } = await supabase
        .from('workspace_api_keys')
        .select('id, user_id, revoked_at')
        .eq('key_hash', hash)
        .is('revoked_at', null)
        .single()
      if (data) {
        await supabase
          .from('workspace_api_keys')
          .update({ last_used_at: new Date().toISOString() })
          .eq('id', data.id)
        return { valid: true, userId: data.user_id }
      }
    }

    const found = store.apiKeys.find((k) => k.key_hash === hash && !k.revoked_at)
    if (found) {
      found.last_used_at = new Date().toISOString()
      return { valid: true, userId: 'workspace-owner' }
    }
    return { valid: false, reason: 'Invalid or revoked API key' }
  }

  async function handleRequest({ method, path, headers = {}, body = {} }) {
    if (method === 'OPTIONS') {
      return { status: 200, body: { ok: true } }
    }

    const normalizedHeaders = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    )

    try {
      // 1. Health Check
      if (method === 'GET' && path === '/api/health') {
        return {
          status: 200,
          body: {
            status: 'healthy',
            service: 'proposalpro-backend',
            storage: supabase ? 'supabase' : 'in-memory',
            ai_configured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
            timestamp: new Date().toISOString(),
          },
        }
      }

      // 2. API Keys management
      if (path === '/api/api-keys' && method === 'GET') {
        return {
          status: 200,
          body: {
            keys: store.apiKeys.map(({ key_hash: _h, ...rest }) => rest),
          },
        }
      }

      if (path === '/api/api-keys' && method === 'POST') {
        const plainKey = `pp_live_${randomToken(18)}`
        const record = {
          id: `key-${Date.now()}`,
          name: body.name || 'Business API Key',
          key_prefix: `${plainKey.slice(0, 14)}...${plainKey.slice(-4)}`,
          key_hash: sha256(plainKey),
          revoked_at: null,
          last_used_at: null,
          created_at: new Date().toISOString(),
        }
        store.apiKeys.unshift(record)
        const { key_hash: _h, ...safeRecord } = record
        return { status: 201, body: { key: safeRecord, plainKey } }
      }

      if (path.startsWith('/api/api-keys/') && method === 'DELETE') {
        const keyId = path.replace('/api/api-keys/', '')
        store.apiKeys = store.apiKeys.map((k) =>
          k.id === keyId ? { ...k, revoked_at: new Date().toISOString() } : k
        )
        return { status: 200, body: { revoked: true, id: keyId } }
      }

      // 3. AI Business Proposal Generation Endpoint
      if (path === '/api/proposals/generate' && method === 'POST') {
        const apiKey = normalizedHeaders['x-api-key']
        const authHeader = normalizedHeaders['authorization']

        if (apiKey) {
          const check = await verifyApiKey(String(apiKey))
          if (!check.valid) {
            return { status: 401, body: { error: check.reason } }
          }
        } else if (!authHeader && !options.allowUnauthenticatedGenerate) {
          return {
            status: 401,
            body: {
              error:
                'Authentication required. Pass x-api-key header (or use pp_live_test_key_0001 for local testing).',
            },
          }
        }

        if (!body.projectTitle) {
          return { status: 400, body: { error: 'projectTitle is required' } }
        }

        const customAiKey = normalizedHeaders['x-ai-key']
          ? String(normalizedHeaders['x-ai-key'])
          : null
        const customProvider = normalizedHeaders['x-ai-provider']
          ? String(normalizedHeaders['x-ai-provider'])
          : null

        const { proposal: generated, engine } = await generateWithLlmOrSynthesizer(
          body,
          customAiKey,
          customProvider
        )

        let savedProposal = null
        if (body.saveToDatabase !== false) {
          const total = calculateTotal(generated.pricing_items)
          const now = new Date().toISOString()
          savedProposal = {
            id: `prop-${Date.now()}`,
            share_token: randomToken(6),
            title: body.projectTitle,
            business_category: body.businessCategory || 'B2B Commercial',
            client_name: body.clientName || 'Client Stakeholder',
            client_company: body.clientCompany || '',
            client_email: body.clientEmail || '',
            sender_name: body.senderName || 'Alex Morgan',
            sender_company: body.senderCompany || 'Atelier Advisory & Digital',
            status: 'draft',
            tone: body.tone || 'executive',
            currency: body.currency || 'USD',
            total_amount: total,
            view_count: 0,
            ...generated,
            created_at: now,
            updated_at: now,
          }
          store.proposals.unshift(savedProposal)
        }

        return {
          status: 200,
          body: {
            engine,
            proposal: generated,
            savedProposal,
          },
        }
      }

      // 4. Proposals CRUD
      if (path === '/api/proposals' && method === 'GET') {
        if (supabase && process.env.SUPABASE_SERVICE_ROLE_KEY) {
          const { data, error } = await supabase
            .from('proposals')
            .select('*')
            .order('updated_at', { ascending: false })
          if (!error && data) return { status: 200, body: { proposals: data, source: 'supabase' } }
        }
        return { status: 200, body: { proposals: store.proposals, source: 'in-memory' } }
      }

      if (path === '/api/proposals' && method === 'POST') {
        if (!body.title) return { status: 400, body: { error: 'title is required' } }
        const now = new Date().toISOString()
        const created = {
          id: `prop-${Date.now()}`,
          share_token: randomToken(6),
          status: 'draft',
          view_count: 0,
          currency: 'USD',
          total_amount: calculateTotal(body.pricing_items || []),
          ...body,
          created_at: now,
          updated_at: now,
        }
        store.proposals.unshift(created)
        return { status: 201, body: { proposal: created } }
      }

      // 5. Clients CRM
      if (path === '/api/clients' && method === 'GET') {
        if (supabase && process.env.SUPABASE_SERVICE_ROLE_KEY) {
          const { data, error } = await supabase
            .from('clients')
            .select('*')
            .order('updated_at', { ascending: false })
          if (!error && data) return { status: 200, body: { clients: data, source: 'supabase' } }
        }
        return { status: 200, body: { clients: store.clients, source: 'in-memory' } }
      }

      if (path === '/api/clients' && method === 'POST') {
        if (!body.name) return { status: 400, body: { error: 'name is required' } }
        const created = {
          id: `cli-${Date.now()}`,
          name: body.name,
          company: body.company || '',
          email: body.email || '',
          industry: body.industry || '',
          notes: body.notes || '',
          created_at: new Date().toISOString(),
        }
        store.clients.unshift(created)
        return { status: 201, body: { client: created } }
      }

      // 6. Client Portal Public Token Endpoints
      if (path.startsWith('/api/portal/') && path.endsWith('/respond') && method === 'POST') {
        const token = path.replace('/api/portal/', '').replace('/respond', '')
        const found = store.proposals.find((p) => p.share_token === token)
        if (!found) return { status: 404, body: { error: 'Shared proposal not found' } }
        if (!['accepted', 'declined'].includes(body.status)) {
          return { status: 400, body: { error: 'status must be accepted or declined' } }
        }
        found.status = body.status
        found.accepted_by_name = body.signerName || found.client_name
        found.accepted_signature = body.signature || found.accepted_by_name
        found.client_note = body.clientNote || ''
        if (body.status === 'accepted') found.accepted_at = new Date().toISOString()
        found.updated_at = new Date().toISOString()
        return { status: 200, body: { proposal: found } }
      }

      if (path.startsWith('/api/portal/') && method === 'GET') {
        const token = path.replace('/api/portal/', '')
        if (supabase) {
          const { data, error } = await supabase.rpc('get_shared_proposal', {
            p_share_token: token,
          })
          if (!error && data) return { status: 200, body: { proposal: data, source: 'supabase' } }
        }
        const found = store.proposals.find((p) => p.share_token === token)
        if (!found) return { status: 404, body: { error: 'Shared proposal not found' } }
        found.view_count = Number(found.view_count || 0) + 1
        return { status: 200, body: { proposal: found, source: 'in-memory' } }
      }

      return { status: 404, body: { error: `Route not found: ${method} ${path}` } }
    } catch (err) {
      return {
        status: 500,
        body: { error: err instanceof Error ? err.message : 'Unexpected backend error' },
      }
    }
  }

  return { handleRequest }
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-key, x-ai-key, x-ai-provider',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  })
  res.end(JSON.stringify(data, null, 2))
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks).toString('utf8')
  if (!raw.trim()) return {}
  return JSON.parse(raw)
}

export function createBackendServer(options = {}) {
  const router = createApiRouter(options)
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost')
      const body = req.method === 'GET' || req.method === 'OPTIONS' ? {} : await readBody(req)
      const result = await router.handleRequest({
        method: req.method || 'GET',
        path: url.pathname,
        headers: req.headers,
        body,
      })
      sendJson(res, result.status, result.body)
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Unexpected backend error',
      })
    }
  })
}

if (process.argv[1] && process.argv[1].endsWith('server.mjs')) {
  const port = Number(process.env.PORT || 8787)
  const server = createBackendServer()
  server.listen(port, '127.0.0.1', () => {
    console.log(`ProposalPro Backend API running at http://127.0.0.1:${port}`)
  })
}
