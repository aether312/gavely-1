"use client"

import { useAuth } from "@/hooks/use-auth"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

const ROLE_ROUTES: Record<string, string> = {
  super_admin: "/dashboard/super-admin",
  secretariat: "/dashboard/secretariat",
  chair: "/dashboard/chair",
  vice_chair: "/dashboard/chair",
  delegate: "/dashboard/delegate",
}

export default function DashboardRedirect() {
  const { user, isLoading, isAuthenticated } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) {
      router.replace("/login")
      return
    }
    if (user) {
      const route = ROLE_ROUTES[user.role]
      if (route) router.replace(route)
    }
  }, [user, isLoading, isAuthenticated, router])

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex items-center gap-2 text-muted-foreground">
        <i className="ri-loader-2-line animate-spin text-lg" />
        <span>Redirecting...</span>
      </div>
    </div>
  )
}
