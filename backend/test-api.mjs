import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApiRouter } from './server.mjs'

const router = createApiRouter()
let createdApiKey
let generatedShareToken

describe('ProposalPro Business Backend API', () => {
  it('GET /api/health returns healthy status', async () => {
    const res = await router.handleRequest({ method: 'GET', path: '/api/health' })
    assert.equal(res.status, 200)
    assert.equal(res.body.status, 'healthy')
    assert.equal(res.body.service, 'proposalpro-backend')
  })

  it('POST /api/api-keys creates a hashed workspace API key', async () => {
    const res = await router.handleRequest({
      method: 'POST',
      path: '/api/api-keys',
      body: { name: 'Automated Test Suite Key' },
    })
    assert.equal(res.status, 201)
    assert.ok(res.body.plainKey.startsWith('pp_live_'))
    assert.equal(res.body.key.name, 'Automated Test Suite Key')
    createdApiKey = res.body.plainKey
  })

  it('POST /api/proposals/generate rejects invalid x-api-key with 401', async () => {
    const res = await router.handleRequest({
      method: 'POST',
      path: '/api/proposals/generate',
      headers: { 'x-api-key': 'pp_live_invalid_key' },
      body: { projectTitle: 'Unauthorized Test' },
    })
    assert.equal(res.status, 401)
  })

  it('POST /api/proposals/generate generates a business proposal with ROI metrics', async () => {
    const res = await router.handleRequest({
      method: 'POST',
      path: '/api/proposals/generate',
      headers: { 'x-api-key': createdApiKey },
      body: {
        projectTitle: 'Q4 Strategic Enterprise Partnership',
        businessCategory: 'Strategic Partnership',
        clientName: 'Jordan Avery',
        clientCompany: 'Meridian Holdings',
        brief: 'Joint co-selling charter, enterprise pricing schedule, and 90-day rollout.',
        budgetHint: 45000,
        timelineWeeks: 8,
        saveToDatabase: true,
      },
    })
    assert.equal(res.status, 200)
    assert.ok(res.body.proposal.executive_summary.includes('Meridian Holdings'))
    assert.ok(Array.isArray(res.body.proposal.roi_metrics))
    assert.ok(res.body.proposal.roi_metrics.length >= 1)
    assert.ok(res.body.savedProposal.share_token)
    generatedShareToken = res.body.savedProposal.share_token
  })

  it('GET /api/proposals lists the newly generated business proposal', async () => {
    const res = await router.handleRequest({ method: 'GET', path: '/api/proposals' })
    assert.equal(res.status, 200)
    assert.ok(res.body.proposals.some((p) => p.share_token === generatedShareToken))
  })

  it('GET & POST /api/portal/:shareToken opens and e-signs the shared proposal', async () => {
    const viewRes = await router.handleRequest({
      method: 'GET',
      path: `/api/portal/${generatedShareToken}`,
    })
    assert.equal(viewRes.status, 200)
    assert.equal(viewRes.body.proposal.view_count, 1)

    const signRes = await router.handleRequest({
      method: 'POST',
      path: `/api/portal/${generatedShareToken}/respond`,
      body: {
        status: 'accepted',
        signerName: 'Jordan Avery',
        signature: 'Jordan Avery — VP Partnerships',
        clientNote: 'PO-2026-889 approved',
      },
    })
    assert.equal(signRes.status, 200)
    assert.equal(signRes.body.proposal.status, 'accepted')
    assert.equal(signRes.body.proposal.client_note, 'PO-2026-889 approved')
  })

  it('POST & GET /api/clients creates and retrieves CRM client records', async () => {
    const createRes = await router.handleRequest({
      method: 'POST',
      path: '/api/clients',
      body: {
        name: 'Devon Brooks',
        company: 'Apex Global',
        email: 'devon@apexglobal.com',
        industry: 'Financial Services',
      },
    })
    assert.equal(createRes.status, 201)

    const listRes = await router.handleRequest({ method: 'GET', path: '/api/clients' })
    assert.equal(listRes.status, 200)
    assert.ok(listRes.body.clients.some((c) => c.company === 'Apex Global'))
  })
})
