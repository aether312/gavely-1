"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { toast } from "sonner"

export default function CommitteesPage() {
  const token = useToken()
  const { user } = useAuth()
  const isSuperAdmin = user?.role === "super_admin" || user?.role === "secretariat"
  const committees = useQuery(
    api.committees.list,
    token ? { token } : "skip",
  )
  const createCommittee = useMutation(api.committees.create)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: "",
    shortName: "",
    description: "",
    room: "",
    isCrisis: false,
  })
  const [saving, setSaving] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    if (!form.name || !form.shortName) {
      toast.error("Name and short name are required")
      return
    }
    setSaving(true)
    try {
      await createCommittee({
        token,
        name: form.name,
        shortName: form.shortName,
        description: form.description || undefined,
        room: form.room || undefined,
        isCrisis: form.isCrisis,
      })
      toast.success("Committee created")
      setOpen(false)
      setForm({ name: "", shortName: "", description: "", room: "", isCrisis: false })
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
          <h1 className="text-2xl font-bold tracking-tight">Committees</h1>
          <p className="text-sm text-muted-foreground">
            Manage conference committees
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>
              <i className="ri-add-line mr-1" />
              Add Committee
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Committee</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Committee Name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. United Nations Human Rights Council"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shortName">Short Name</Label>
                <Input
                  id="shortName"
                  value={form.shortName}
                  onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                  placeholder="e.g. UNHRC"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description (optional)</Label>
                <Input
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="room">Room (optional)</Label>
                <Input
                  id="room"
                  value={form.room}
                  onChange={(e) => setForm({ ...form, room: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isCrisis}
                  onChange={(e) => setForm({ ...form, isCrisis: e.target.checked })}
                  className="rounded border-gray-300"
                />
                Crisis Committee
              </label>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Creating..." : "Create Committee"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {committees?.map((c) => (
          <Card key={c._id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-lg">{c.shortName}</CardTitle>
                  <p className="text-xs text-muted-foreground">{c.name}</p>
                </div>
                <div className="flex gap-1">
                  {c.isCrisis && (
                    <Badge variant="outline" className="text-amber-600 text-xs">
                      Crisis
                    </Badge>
                  )}
                  {c.isActive ? (
                    <Badge variant="default" className="text-xs">Active</Badge>
                  ) : (
                    <Badge variant="secondary" className="text-xs">Inactive</Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {c.chair && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <i className="ri-user-line text-xs" />
                  Chair: {c.chair.name}
                </div>
              )}
              {c.viceChair && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <i className="ri-user-line text-xs" />
                  Vice Chair: {c.viceChair.name}
                </div>
              )}
              {c.room && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <i className="ri-map-pin-line text-xs" />
                  {c.room}
                </div>
              )}
              <div className="flex items-center gap-2 text-muted-foreground">
                <i className="ri-team-line text-xs" />
                {c.delegateCount} delegates
              </div>
              {isSuperAdmin && (
                <Link href={`/dashboard/committee-view/${c._id}`} className="block mt-3">
                  <Button variant="outline" size="sm" className="w-full">
                    <i className="ri-dashboard-line mr-1.5" />
                    View Dashboard
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        ))}
        {(!committees || committees.length === 0) && (
          <div className="col-span-full py-10 text-center text-muted-foreground">
            No committees yet
          </div>
        )}
      </div>
    </div>
  )
}
