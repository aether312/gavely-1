"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

export default function UsersPage() {
  const token = useToken()
  const users = useQuery(api.users.list, token ? { token } : "skip")
  const committees = useQuery(api.committees.list, token ? { token } : "skip")
  const createUser = useMutation(api.users.create)
  const resetPwd = useMutation(api.users.resetPassword)

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: "",
    username: "",
    role: "delegate" as string,
    password: "changeme123",
    committeeId: "",
  })
  const [saving, setSaving] = useState(false)
  const [resetTarget, setResetTarget] = useState<string | null>(null)
  const [resetPassword, setResetPassword] = useState("")
  const [resetting, setResetting] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    if (!form.name || !form.username) {
      toast.error("Name and username are required")
      return
    }
    setSaving(true)
    try {
      await createUser({
        token,
        name: form.name,
        username: form.username,
        role: form.role as any,
        password: form.password,
        committeeId: form.committeeId ? (form.committeeId as any) : undefined,
      })
      toast.success("User created")
      setOpen(false)
      setForm({ name: "", username: "", role: "delegate", password: "changeme123", committeeId: "" })
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleResetPassword(userId: string) {
    if (!token || !resetPassword) return
    setResetting(true)
    try {
      await resetPwd({ token, userId: userId as any, newPassword: resetPassword })
      toast.success("Password reset")
      setResetTarget(null)
      setResetPassword("")
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setResetting(false)
    }
  }

  const roleColors: Record<string, string> = {
    super_admin: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    secretariat: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    head_oc: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    organizing_committee: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    chair: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    vice_chair: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    delegate: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Manage all platform users
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>
              <i className="ri-add-line mr-1" />
              Add User
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create User</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={form.role}
                  onValueChange={(v) => setForm({ ...form, role: v ?? "delegate" })}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {{"super_admin": "Super Admin", "secretariat": "Secretariat", "chair": "Chair", "vice_chair": "Vice Chair", "delegate": "Delegate"}[form.role] ?? <span className="text-muted-foreground">Role</span>}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="super_admin">Super Admin</SelectItem>
                    <SelectItem value="secretariat">Secretariat</SelectItem>
                    <SelectItem value="chair">Chair</SelectItem>
                    <SelectItem value="vice_chair">Vice Chair</SelectItem>
                    <SelectItem value="delegate">Delegate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="committee">Committee (optional)</Label>
                <Select
                  value={form.committeeId}
                  onValueChange={(v) => setForm({ ...form, committeeId: v ?? "" })}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {form.committeeId && committees
                        ? (() => { const c = committees.find((c: any) => c._id === form.committeeId); return c ? c.shortName : null })()
                        : null}
                      {!form.committeeId && <span className="text-muted-foreground">No committee</span>}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {committees?.map((c) => (
                      <SelectItem key={c._id} value={c._id}>
                        {c.shortName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Creating..." : "Create User"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-sm text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Username</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users?.map((u) => (
                  <tr key={u._id} className="border-b text-sm last:border-0 hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">{u.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{u.username}</td>
                    <td className="px-4 py-3">
                      <Badge className={roleColors[u.role]}>
                        {u.role.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.isActive ? "default" : "secondary"}>
                        {u.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {resetTarget === u._id ? (
                        <div className="flex items-center gap-2">
                          <Input
                            type="password"
                            placeholder="New password"
                            value={resetPassword}
                            onChange={(e) => setResetPassword(e.target.value)}
                            className="h-7 w-32 text-xs"
                          />
                          <Button
                            size="xs"
                            onClick={() => handleResetPassword(u._id)}
                            disabled={resetting || !resetPassword}
                          >
                            {resetting ? "..." : "Save"}
                          </Button>
                          <Button size="xs" variant="ghost" onClick={() => setResetTarget(null)}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => setResetTarget(u._id)}
                        >
                          Reset Password
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {(!users || users.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                      No users found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
