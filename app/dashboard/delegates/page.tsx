"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
import { Card, CardContent } from "@/components/ui/card"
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
import { useSearchParams } from "next/navigation"

export default function DelegatesPage() {
  const token = useToken()
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const isAdmin = user?.role === "super_admin" || user?.role === "secretariat"
  const committeeFilter = isAdmin ? (searchParams.get("committeeId") || undefined) : undefined
  const delegates = useQuery(api.delegates.list, token ? { token, committeeId: committeeFilter as any } : "skip")
  const committees = useQuery(api.committees.list, token ? { token } : "skip")
  const createDelegate = useMutation(api.delegates.create)

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: "",
    country: "",
    countryCode: "",
    committeeId: "",
    uniqueId: "",
    password: "delegate123",
  })
  const [saving, setSaving] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    if (!form.name || !form.country || !form.countryCode || !form.committeeId || !form.uniqueId) {
      toast.error("All fields are required")
      return
    }
    setSaving(true)
    try {
      await createDelegate({
        token,
        ...form,
        committeeId: form.committeeId as any,
      })
      toast.success("Delegate created")
      setOpen(false)
      setForm({ name: "", country: "", countryCode: "", committeeId: "", uniqueId: "", password: "delegate123" })
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Delegates</h1>
          <p className="text-sm text-muted-foreground">
            Manage all delegates across committees
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>
              <i className="ri-add-line mr-1" />
              Add Delegate
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Delegate</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>Delegate Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Aarav Sharma" />
              </div>
              <div className="space-y-2">
                <Label>Country</Label>
                <Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="e.g. India" />
              </div>
              <div className="space-y-2">
                <Label>Country Code (ISO 3166-1 alpha-2)</Label>
                <Input value={form.countryCode} onChange={(e) => setForm({ ...form, countryCode: e.target.value })} placeholder="e.g. in" />
              </div>
              <div className="space-y-2">
                <Label>Committee</Label>
                <Select value={form.committeeId} onValueChange={(v) => setForm({ ...form, committeeId: v ?? "" })}>
                  <SelectTrigger>
                    <SelectValue>
                      {form.committeeId && committees
                        ? (() => { const c = committees.find((c: any) => c._id === form.committeeId); return c ? c.shortName : null })()
                        : null}
                      {!form.committeeId && <span className="text-muted-foreground">Select committee</span>}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {committees?.map((c) => (
                      <SelectItem key={c._id} value={c._id}>{c.shortName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Unique ID (for login)</Label>
                <Input value={form.uniqueId} onChange={(e) => setForm({ ...form, uniqueId: e.target.value })} placeholder="e.g. india-aarav" />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Creating..." : "Create Delegate"}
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
                  <th className="px-4 py-3 font-medium">Delegate</th>
                  <th className="px-4 py-3 font-medium">Country</th>
                  <th className="px-4 py-3 font-medium">Committee</th>
                  <th className="px-4 py-3 font-medium">Username</th>
                </tr>
              </thead>
              <tbody>
                {delegates?.map((d) => (
                  <tr key={d._id} className="border-b text-sm last:border-0 hover:bg-muted/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className={`fi fi-${d.countryCode} h-5 w-7 rounded-sm`} />
                        <span className="font-medium">{d.country}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{d.country}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{d.committeeName}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <code className="rounded bg-muted px-2 py-0.5 text-xs">{d.uniqueId}</code>
                    </td>
                  </tr>
                ))}
                {(!delegates || delegates.length === 0) && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                      No delegates yet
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
