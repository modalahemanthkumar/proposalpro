import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ApiTestingPage } from './pages/ApiTestingPage'
import { AuthPage } from './pages/AuthPage'
import { ClientPortalPage } from './pages/ClientPortalPage'
import { ClientsPage } from './pages/ClientsPage'
import { DashboardPage } from './pages/DashboardPage'
import { LandingPage } from './pages/LandingPage'
import { ProposalBuilderPage } from './pages/ProposalBuilderPage'
import { SettingsPage } from './pages/SettingsPage'
import { TemplatesPage } from './pages/TemplatesPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { userId, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm text-slate-500">
        Initializing workspace...
      </div>
    )
  }
  if (!userId) {
    return <Navigate to="/auth" replace />
  }
  return <>{children}</>
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/p/:shareToken" element={<ClientPortalPage />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/new"
            element={
              <ProtectedRoute>
                <ProposalBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/proposals/:id"
            element={
              <ProtectedRoute>
                <ProposalBuilderPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/templates"
            element={
              <ProtectedRoute>
                <TemplatesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/clients"
            element={
              <ProtectedRoute>
                <ClientsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/api-testing"
            element={
              <ProtectedRoute>
                <ApiTestingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/app/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
