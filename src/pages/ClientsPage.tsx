import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2,
  Mail,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useAuth } from '../contexts/AuthContext'
import { proposalService } from '../services/proposalService'
import type { Client, Proposal } from '../types/proposal'
import { formatCurrency } from '../utils/format'

export function ClientsPage() {
  const { userId } = useAuth()
  const navigate = useNavigate()
  const [clients, setClients] = useState<Client[]>([])
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [email, setEmail] = useState('')
  const [industry, setIndustry] = useState('')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!userId) return
    Promise.all([
      proposalService.listClients(userId),
      proposalService.listProposals(userId),
    ]).then(([cliData, propData]) => {
      setClients(cliData)
      setProposals(propData)
      setLoading(false)
    })
  }, [userId])

  const resetForm = () => {
    setEditingId(null)
    setName('')
    setCompany('')
    setEmail('')
    setIndustry('')
    setNotes('')
    setShowForm(false)
  }

  const startEdit = (client: Client) => {
    setEditingId(client.id)
    setName(client.name)
    setCompany(client.company)
    setEmail(client.email)
    setIndustry(client.industry)
    setNotes(client.notes)
    setShowForm(true)
  }

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId) return
    setSaving(true)
    try {
      if (editingId) {
        const updated = await proposalService.updateClient(userId, editingId, {
          name,
          company,
          email,
          industry,
          notes,
        })
        setClients((prev) => prev.map((c) => (c.id === editingId ? updated : c)))
      } else {
        const created = await proposalService.createClient(userId, {
          name,
          company,
          email,
          industry,
          notes,
        })
        setClients((prev) => [created, ...prev])
      }
      resetForm()
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (clientId: string) => {
    if (!userId) return
    await proposalService.deleteClient(userId, clientId)
    setClients((prev) => prev.filter((c) => c.id !== clientId))
  }

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return clients
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.industry.toLowerCase().includes(q)
    )
  }, [clients, search])

  const getClientStats = (client: Client) => {
    const matching = proposals.filter(
      (p) =>
        p.client_id === client.id ||
        (client.email && p.client_email.toLowerCase() === client.email.toLowerCase()) ||
        p.client_name.toLowerCase() === client.name.toLowerCase()
    )
    const totalValue = matching.reduce((sum, p) => sum + Number(p.total_amount || 0), 0)
    return { count: matching.length, totalValue }
  }

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-slate-900">Clients Directory</h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage buyer contacts, company context, and launch tailored business proposals.
            </p>
          </div>
          <button
            onClick={() => {
              if (showForm) resetForm()
              else setShowForm(true)
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? 'Cancel' : 'Add Client'}
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter clients by name, company, or industry..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        {showForm && (
          <form
            onSubmit={handleSaveClient}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <h2 className="text-sm font-semibold text-slate-900">
              {editingId ? 'Edit Client Record' : 'New Client Record'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="Contact Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                placeholder="Company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                placeholder="Industry (e.g. Fintech)"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Account notes & priorities..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : editingId ? 'Update Client' : 'Save Client'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading clients...</div>
        ) : filteredClients.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white border border-slate-200 text-center text-sm text-slate-500">
            No clients found. Add your first client contact above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {filteredClients.map((client) => {
              const stats = getClientStats(client)
              return (
                <div
                  key={client.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                          <UserCheck className="h-4 w-4 text-indigo-600 shrink-0" />
                          <span>{client.name}</span>
                        </h3>
                        {client.company && (
                          <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                            <Building2 className="h-3.5 w-3.5 shrink-0" />
                            {client.company}
                          </p>
                        )}
                      </div>
                      {client.industry && (
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                          {client.industry}
                        </span>
                      )}
                    </div>

                    {client.email && (
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{client.email}</span>
                      </p>
                    )}

                    {client.notes && (
                      <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
                        {client.notes}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-800">{stats.count}</span>{' '}
                      {stats.count === 1 ? 'proposal' : 'proposals'} ·{' '}
                      <span className="font-semibold text-slate-800 tabular-nums">
                        {formatCurrency(stats.totalValue)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => navigate(`/app/new?clientId=${client.id}`)}
                        title="Create AI proposal for client"
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Propose
                      </button>
                      <button
                        onClick={() => startEdit(client)}
                        title="Edit client"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(client.id)}
                        title="Delete client"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </AppShell>
  )
}
