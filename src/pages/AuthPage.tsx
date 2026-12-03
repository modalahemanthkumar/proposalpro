import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { BrandLogo } from '../components/BrandLogo'
import { useAuth } from '../contexts/AuthContext'

export function AuthPage() {
  const { signIn, signInWithMagicLink, signUp, enterDemoMode, isSupabaseReady } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<'signin' | 'signup' | 'magic'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fullName, setFullName] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setLoading(true)
    try {
      if (mode === 'signin') {
        await signIn(email, password)
        navigate('/app')
      } else if (mode === 'magic') {
        await signInWithMagicLink(email)
        setInfo(
          isSupabaseReady
            ? 'Magic link sent! Check your inbox to sign straight into your workspace.'
            : 'Workspace activated!'
        )
        if (!isSupabaseReady) navigate('/app')
      } else {
        const msg = await signUp(email, password, fullName, companyName)
        if (msg) {
          setInfo(msg)
        } else {
          navigate('/app')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  const handleDemo = () => {
    enterDemoMode()
    navigate('/app')
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] grid grid-cols-1 lg:grid-cols-12">
      {/* Left: Auth Form */}
      <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-12 py-8">
        <div className="flex items-center justify-between max-w-md w-full mx-auto">
          <Link to="/">
            <BrandLogo />
          </Link>
          <Link to="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">
            ← Back to site
          </Link>
        </div>

        <main className="max-w-md w-full mx-auto my-10">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xl shadow-slate-900/5 p-8">
            <div className="mb-6">
              <h1 className="font-serif text-3xl text-slate-900">
                {mode === 'signin'
                  ? 'Welcome back'
                  : mode === 'magic'
                  ? 'Passwordless sign-in'
                  : 'Create your workspace'}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {mode === 'signin'
                  ? 'Sign in to access your business proposals and client telemetry.'
                  : mode === 'magic'
                  ? 'We will email a one-click login link to your inbox.'
                  : 'Launch your commercial proposal pipeline in seconds.'}
              </p>
            </div>

            {/* Auth Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 mb-5 text-xs font-medium">
              {(
                [
                  ['signin', 'Sign In'],
                  ['signup', 'Sign Up'],
                  ['magic', 'Magic Link'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setMode(key)
                    setError(null)
                    setInfo(null)
                  }}
                  className={`py-2 rounded-lg transition-colors cursor-pointer ${
                    mode === key ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {error}
              </div>
            )}
            {info && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {info}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Firm / Company
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Atelier Advisory"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {mode !== 'magic' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {mode === 'magic' ? <Mail className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                {loading
                  ? 'Connecting...'
                  : mode === 'signin'
                  ? 'Sign In'
                  : mode === 'magic'
                  ? 'Send Magic Link'
                  : 'Create Workspace'}
              </button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2.5 text-slate-400 font-mono">or</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDemo}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Enter Instant Interactive Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </main>

        <footer className="max-w-md w-full mx-auto text-center text-xs text-slate-400">
          ProposalPro AI · Enterprise Business Proposal Platform
        </footer>
      </div>

      {/* Right: Visual Showcase */}
      <div className="hidden lg:flex lg:col-span-6 bg-slate-950 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-mono text-indigo-200">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Executive Deal Room
          </span>
          <h2 className="font-serif text-4xl mt-6 leading-tight max-w-lg">
            Every business brief becomes a branded, signable commercial proposal.
          </h2>
        </div>

        <div className="relative space-y-4 my-8 max-w-lg">
          <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400">LIVE DEAL NOTIFICATION</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Accepted &amp; Signed
              </span>
            </div>
            <div>
              <h3 className="font-serif text-2xl text-white">
                Enterprise Commercial &amp; Billing Rollout
              </h3>
              <p className="text-xs text-slate-400 mt-1">Veloce Cloud · Elena Vance</p>
            </div>
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono uppercase text-slate-500">Signed Value</p>
                <p className="text-xl font-semibold text-white tabular-nums">$32,000</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-mono uppercase text-slate-500">Signature</p>
                <p className="font-signature text-2xl text-indigo-300">Elena Vance</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <p className="text-xs font-mono text-indigo-300">Quantified ROI</p>
              <p className="text-xs text-slate-400 mt-1">
                Every proposal highlights payback period, annual impact, and efficiency gains.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <p className="text-xs font-mono text-emerald-300">REST API &amp; Testing</p>
              <p className="text-xs text-slate-400 mt-1">
                Automate proposal generation from your CRM and test endpoints live.
              </p>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-500 font-mono">
          ProposalPro AI · Business Proposals &amp; API Suite
        </p>
      </div>
    </div>
  )
}
