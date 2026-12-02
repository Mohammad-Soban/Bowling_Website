'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { apiRequest, getStoredDemoUserId, getStoredToken } from './api-client'

export interface ActiveUser {
  id: string
  phoneNumber: string
  fullName: string
  displayAbbr: string | null
  role: string
  isPlusMember: boolean
}

interface AuthContextValue {
  user: ActiveUser | null
  personas: ActiveUser[]
  selectedCity: string
  setSelectedCity: (city: string) => void
  authModalOpen: boolean
  setAuthModalOpen: (open: boolean) => void
  refreshUser: () => Promise<void>
  switchPersona: (userId: string) => Promise<void>
  loginWithOtp: (payload: {
    phoneNumber: string
    otp: string
    fullName?: string
    displayAbbr?: string
  }) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ActiveUser | null>(null)
  const [personas, setPersonas] = useState<ActiveUser[]>([])
  const [selectedCity, setSelectedCity] = useState<string>('Bengaluru')
  const [authModalOpen, setAuthModalOpen] = useState(false)

  const refreshUser = useCallback(async () => {
    try {
      const [me, demoList] = await Promise.all([
        apiRequest<ActiveUser>('/api/v1/auth/me').catch(() => null),
        apiRequest<ActiveUser[]>('/api/v1/auth/demo-personas', { skipAuth: true }).catch(() => []),
      ])
      setPersonas(demoList)
      if (me) {
        setUser(me)
      } else if (demoList.length > 0) {
        const storedId = getStoredDemoUserId()
        const match = demoList.find((p) => p.id === storedId) ?? demoList[0]
        setUser(match)
      }
    } catch {
      // Backend might be booting; keep graceful state
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const switchPersona = useCallback(
    async (userId: string) => {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('rollcall_token')
        window.localStorage.setItem('rollcall_demo_user_id', userId)
      }
      await refreshUser()
    },
    [refreshUser],
  )

  const loginWithOtp = useCallback(
    async (payload: {
      phoneNumber: string
      otp: string
      fullName?: string
      displayAbbr?: string
    }) => {
      const res = await apiRequest<{ accessToken: string; user: ActiveUser }>(
        '/api/v1/auth/verify-otp',
        {
          method: 'POST',
          body: JSON.stringify(payload),
          skipAuth: true,
        },
      )
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('rollcall_token', res.accessToken)
        window.localStorage.setItem('rollcall_demo_user_id', res.user.id)
      }
      setUser(res.user)
      setAuthModalOpen(false)
      await refreshUser()
    },
    [refreshUser],
  )

  const logout = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('rollcall_token')
      window.localStorage.setItem('rollcall_demo_user_id', 'user-arjun')
    }
    if (getStoredToken() === null) {
      refreshUser()
    }
  }, [refreshUser])

  return (
    <AuthContext.Provider
      value={{
        user,
        personas,
        selectedCity,
        setSelectedCity,
        authModalOpen,
        setAuthModalOpen,
        refreshUser,
        switchPersona,
        loginWithOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
