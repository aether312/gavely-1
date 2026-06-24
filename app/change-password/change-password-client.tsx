"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

export default function ChangePasswordClient() {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { token, user, signOut, mustChangePassword, clearMustChangePassword } = useAuth()
  const router = useRouter()
  const changePassword = useMutation(api.auth.changePassword)

  const roleRoute =
    user?.role === "super_admin"
      ? "/dashboard/super-admin"
      : user?.role === "secretariat"
        ? "/dashboard/secretariat"
        : user?.role === "head_oc" || user?.role === "organizing_committee"
          ? "/dashboard/oc"
          : user?.role === "chair" || user?.role === "vice_chair"
            ? "/dashboard/chair"
            : "/dashboard/delegate"

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all fields.")
      return
    }

    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.")
      return
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords don't match.")
      return
    }

    if (newPassword === currentPassword) {
      toast.error("New password must be different from your current password.")
      return
    }

    setIsLoading(true)
    try {
      await changePassword({ token, currentPassword, newPassword })
      clearMustChangePassword()
      toast.success("Password changed successfully!")
      router.replace(roleRoute)
    } catch (err: any) {
      toast.error(err.message || "Failed to change password.")
    } finally {
      setIsLoading(false)
    }
  }

  if (!mustChangePassword) {
    return null
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/30">
            <i className="ri-lock-line text-xl text-amber-600" />
          </div>
          <CardTitle className="text-xl">Change Your Password</CardTitle>
          <CardDescription>
            You need to set a new password before accessing the platform.
            {user?.role === "delegate" && " Please use the credentials provided by the Secretariat."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="At least 6 characters"
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                disabled={isLoading}
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <i className="ri-loader-2-line animate-spin" />
                  Changing password...
                </span>
              ) : (
                "Change Password"
              )}
            </Button>
          </form>
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={signOut}
              className="text-xs text-muted-foreground underline hover:text-foreground"
            >
              Sign out and try a different account
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
