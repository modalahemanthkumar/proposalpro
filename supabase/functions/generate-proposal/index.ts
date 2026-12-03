// Supabase Edge Function: generate-proposal
// Supports BOTH Supabase User JWT Auth AND Workspace API Keys (`x-api-key: pp_live_...`)
// Deploy with: supabase functions deploy generate-proposal
// Set secrets: supabase secrets set GEMINI_API_KEY=your_key OPENAI_API_KEY=your_key

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
}

interface GenerateRequest {
  mode?: 'full' | 'rewrite_section'
  projectTitle: string
  clientName: string
  clientCompany?: string
  senderCompany?: string
  businessCategory?: string
  brief: string
  tone?: 'executive' | 'consultative' | 'bold' | 'technical'
  currency?: string
  budgetHint?: number
  timelineWeeks?: number
  sectionKey?: 'executive_summary' | 'problem_statement' | 'proposed_solution' | 'terms'
  currentText?: string
  saveToDatabase?: boolean
}

function parseJsonSafe(rawText: string) {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
  return JSON.parse(cleaned)
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

    const authHeader = req.headers.get('Authorization')
    const workspaceApiKey = req.headers.get('x-api-key')

    let authenticatedUserId: string | null = null

    if (workspaceApiKey && supabaseServiceKey) {
      const adminClient = createClient(supabaseUrl, supabaseServiceKey)
      const keyHash = await sha256Hex(workspaceApiKey.trim())
      const { data: keyRecord } = await adminClient
        .from('workspace_api_keys')
        .select('id, user_id, revoked_at')
        .eq('key_hash', keyHash)
        .is('revoked_at', null)
        .single()

      if (keyRecord?.user_id) {
        authenticatedUserId = keyRecord.user_id
        await adminClient
          .from('workspace_api_keys')
          .update({ last_used_at: new Date().toISOString() })
          .eq('id', keyRecord.id)
      }
    } else if (authHeader) {
      const supabase = createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
      })
      const {
        data: { user },
      } = await supabase.auth.getUser()
      authenticatedUserId = user?.id ?? null
    }

    if (!authenticatedUserId) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized. Provide a valid Bearer JWT or x-api-key.' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    const body: GenerateRequest = await req.json()
    const {
      mode = 'full',
      projectTitle,
      clientName,
      clientCompany = 'your organization',
      senderCompany = 'our firm',
      businessCategory = 'B2B Commercial',
      brief,
      tone = 'executive',
      currency = 'USD',
      budgetHint = 25000,
      timelineWeeks = 6,
      sectionKey = 'executive_summary',
      currentText = '',
      saveToDatabase = false,
    } = body

    const geminiKey = Deno.env.get('GEMINI_API_KEY')
    const openAiKey = Deno.env.get('OPENAI_API_KEY')

    if (!geminiKey && !openAiKey) {
      return new Response(
        JSON.stringify({
          error:
            'No AI provider key configured in Edge Function secrets (set GEMINI_API_KEY or OPENAI_API_KEY).',
        }),
        { status: 501, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const promptText =
      mode === 'rewrite_section'
        ? `You are ProposalPro AI, an elite B2B business proposal strategist.
Rewrite and elevate the "${sectionKey}" section for "${projectTitle}" (${businessCategory}) prepared for ${clientName} (${clientCompany}) by ${senderCompany}.
Tone: ${tone}.
Business brief: ${brief}
Current draft:
${currentText}

Return strictly valid JSON: { "text": "<improved executive prose>" }`
        : `You are ProposalPro AI, an elite B2B commercial & business proposal strategist.
Return strictly valid JSON with keys:
- executive_summary (string, 2-3 persuasive executive sentences)
- problem_statement (string, 2-3 crisp sentences diagnosing the business challenge & opportunity cost)
- proposed_solution (string, 2-4 sentences outlining the commercial strategy and measurable business impact)
- deliverables (array of 4-6 concise business deliverables)
- roi_metrics (array of 3 objects: { label, value, detail } quantifying expected business ROI, payback period, and efficiency/revenue impact)
- timeline (array of 3-4 objects: { phase, duration, milestone, description })
- pricing_items (array of 3-4 objects: { id, name, description, quantity, unit_price, optional, selected }) matching roughly ${budgetHint} ${currency} total for required items plus 1 optional add-on
- terms (string, clear commercial payment, SLA & IP terms)
Category: ${businessCategory}. Tone: ${tone}. Client: ${clientName} (${clientCompany}). Sender: ${senderCompany}. Timeline target: ${timelineWeeks} weeks.

Proposal Title: ${projectTitle}
Business Brief:
${brief}`

    let generated = null

    if (geminiKey) {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.7,
            },
          }),
        }
      )

      if (resp.ok) {
        const data = await resp.json()
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text
        if (text) generated = parseJsonSafe(text)
      }
    } else if (openAiKey) {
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
        const text = data?.choices?.[0]?.message?.content
        if (text) generated = parseJsonSafe(text)
      }
    }

    if (!generated) {
      return new Response(JSON.stringify({ error: 'AI provider returned an empty response.' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    let savedProposal = null
    if (mode === 'full' && saveToDatabase && supabaseServiceKey) {
      const adminClient = createClient(supabaseUrl, supabaseServiceKey)
      const items = Array.isArray(generated.pricing_items) ? generated.pricing_items : []
      const total = items.reduce((sum: number, item: { optional?: boolean; selected?: boolean; quantity?: number; unit_price?: number }) => {
        if (item.optional && !item.selected) return sum
        return sum + Number(item.quantity || 1) * Number(item.unit_price || 0)
      }, 0)

      const { data: inserted } = await adminClient
        .from('proposals')
        .insert({
          user_id: authenticatedUserId,
          title: projectTitle,
          business_category: businessCategory,
          client_name: clientName,
          client_company: clientCompany,
          sender_company: senderCompany,
          tone,
          currency,
          total_amount: total,
          executive_summary: generated.executive_summary ?? '',
          problem_statement: generated.problem_statement ?? '',
          proposed_solution: generated.proposed_solution ?? '',
          deliverables: generated.deliverables ?? [],
          roi_metrics: generated.roi_metrics ?? [],
          timeline: generated.timeline ?? [],
          pricing_items: items,
          terms: generated.terms ?? '',
          ai_prompt: brief,
        })
        .select('*')
        .single()
      savedProposal = inserted
    }

    return new Response(
      JSON.stringify(
        mode === 'rewrite_section'
          ? { text: generated.text, model: geminiKey ? 'gemini-2.5-flash' : 'gpt-4o-mini' }
          : {
              proposal: generated,
              savedProposal,
              model: geminiKey ? 'gemini-2.5-flash' : 'gpt-4o-mini',
            }
      ),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error'
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
