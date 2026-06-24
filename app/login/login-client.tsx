"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

export default function LoginClient() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { signIn, isAuthenticated, user, mustChangePassword } = useAuth()
  const router = useRouter()

  // If logged in, redirect
  if (isAuthenticated && user) {
    if (mustChangePassword) {
      router.replace("/change-password")
    } else {
      const route =
        user.role === "super_admin"
          ? "/dashboard/super-admin"
          : user.role === "secretariat"
            ? "/dashboard/secretariat"
            : user.role === "head_oc" || user.role === "organizing_committee"
              ? "/dashboard/oc"
              : user.role === "chair" || user.role === "vice_chair"
                ? "/dashboard/chair"
                : "/dashboard/delegate"
      router.replace(route)
    }
    return null
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!username || !password) {
      toast.error("Please enter both your username and password.")
      return
    }

    setIsLoading(true)
    try {
      await signIn(username, password)
      // The redirect happens via the effect above
    } catch (err: any) {
      toast.error(err.message || "Sign in failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center">
            <img
              src="/min-mun-logo.png"
              alt="MISMUN"
              className="h-14 w-14 object-contain"
            />
          </div>
          <CardTitle className="text-xl">Meru International School MUN</CardTitle>
          <CardDescription>Sign in to MISMUN</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username or Email</Label>
              <Input
                id="username"
                placeholder="e.g. india-aarav or sg@mismun.org"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={isLoading}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <i className="ri-loader-2-line animate-spin" />
                  Signing in...
                </span>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          <div className="mt-6 rounded-lg border bg-muted/50 p-3 text-xs text-muted-foreground">
            <p className="mb-1 font-medium">Demo accounts:</p>
            <p>Secretariat: <code className="rounded bg-background px-1">sg@mismun.org</code> / <code className="rounded bg-background px-1">admin123</code></p>
            <p>Chair: <code className="rounded bg-background px-1">alice@mismun.org</code> / <code className="rounded bg-background px-1">chair123</code></p>
            <p>Delegate: <code className="rounded bg-background px-1">india-aarav</code> / <code className="rounded bg-background px-1">delegate123</code></p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
