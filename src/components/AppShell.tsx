import React from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  FlaskConical,
  LayoutDashboard,
  Layers,
  LogOut,
  Plus,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { BrandLogo } from './BrandLogo'

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const navItems = [
    { to: '/app', label: 'Pipeline Overview', icon: LayoutDashboard, end: true },
    { to: '/app/new', label: 'AI Proposal Studio', icon: Sparkles, end: false },
    { to: '/app/templates', label: 'Templates', icon: Layers, end: false },
    { to: '/app/clients', label: 'Clients CRM', icon: Users, end: false },
    { to: '/app/api-testing', label: 'API Testing', icon: FlaskConical, end: false },
    { to: '/app/settings', label: 'API Keys & Settings', icon: Settings, end: false },
  ]

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="no-print w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 flex flex-col justify-between shrink-0">
        <div>
          <div className="px-5 h-16 flex items-center justify-between border-b border-slate-100">
            <Link to="/">
              <BrandLogo size="sm" />
            </Link>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4">
            <Link
              to="/app/new"
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4 text-indigo-300" />
              New AI Proposal
            </Link>
          </div>

          <nav className="px-3 pb-4 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* Bottom user info */}
        <div className="hidden lg:block p-4 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {profile?.full_name || 'Workspace Owner'}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {profile?.company_name || profile?.email}
              </p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  )
}
