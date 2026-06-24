"use client"

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import type { AuthUser } from "@/lib/types"

interface AuthContextType {
  user: AuthUser | null
  token: string | null
  isLoading: boolean
  isAuthenticated: boolean
  mustChangePassword: boolean
  signIn: (username: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  clearMustChangePassword: () => void
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  mustChangePassword: false,
  signIn: async () => {},
  signOut: async () => {},
  clearMustChangePassword: () => {},
})

const TOKEN_KEY = "mismun_auth_token"
const MUST_CHANGE_KEY = "mismun_must_change"

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [mustChangePassword, setMustChangePassword] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const signInMutation = useMutation(api.auth.signIn)
  const signOutMutation = useMutation(api.auth.signOut)

  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY)
    if (stored) {
      setToken(stored)
    }
    if (localStorage.getItem(MUST_CHANGE_KEY) === "true") {
      setMustChangePassword(true)
    }
    setInitialLoading(false)
  }, [])

  const currentUser = useQuery(
    api.auth.getCurrentUser,
    token ? { token } : "skip",
  )

  const signIn = useCallback(
    async (username: string, password: string) => {
      const result = await signInMutation({ username, password })
      localStorage.setItem(TOKEN_KEY, result.token)
      setToken(result.token)
      if (result.mustChangePassword) {
        localStorage.setItem(MUST_CHANGE_KEY, "true")
        setMustChangePassword(true)
      }
    },
    [signInMutation],
  )

  const signOut = useCallback(async () => {
    if (token) {
      try {
        await signOutMutation({ token })
      } catch {
        // ignore
      }
    }
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(MUST_CHANGE_KEY)
    setToken(null)
    setMustChangePassword(false)
  }, [token, signOutMutation])

  const clearMustChangePassword = useCallback(() => {
    localStorage.removeItem(MUST_CHANGE_KEY)
    setMustChangePassword(false)
  }, [])

  const value: AuthContextType = {
    user: currentUser ?? null,
    token,
    isLoading: initialLoading || (token !== null && currentUser === undefined),
    isAuthenticated: !!currentUser,
    mustChangePassword,
    signIn,
    signOut,
    clearMustChangePassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

export function useToken() {
  const { token } = useAuth()
  return token
}

export function useUser() {
  const { user } = useAuth()
  return user
}
