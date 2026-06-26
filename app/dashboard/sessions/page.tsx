"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { MultiSelect } from "@/components/ui/multi-select"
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
import { toast } from "sonner"

export default function SessionsPage() {
  const token = useToken()
  const sessions = useQuery(
    api.conferenceSessions.list,
    token ? { token } : "skip",
  )
  const committees = useQuery(
    api.committees.list,
    token ? { token } : "skip",
  )
  const createSession = useMutation(api.conferenceSessions.create)
  const updateSession = useMutation(api.conferenceSessions.update)

  const committeeOptions = committees?.map((c: any) => ({
    _id: c._id,
    label: c.shortName,
    secondary: c.name,
  }))

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    name: "",
    date: "",
    startTime: "",
    endTime: "",
  })
  const [formCommitteeIds, setFormCommitteeIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({
    name: "",
    date: "",
    startTime: "",
    endTime: "",
  })
  const [editCommitteeIds, setEditCommitteeIds] = useState<string[]>([])
  const [editSaving, setEditSaving] = useState(false)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    if (!form.name || !form.date || !form.startTime) {
      toast.error("Name, date, and start time are required")
      return
    }
    setSaving(true)
    try {
      await createSession({
        token,
        name: form.name,
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime || undefined,
        committeeIds: formCommitteeIds.length > 0 ? (formCommitteeIds as any) : undefined,
      })
      toast.success("Session created")
      setOpen(false)
      setForm({ name: "", date: "", startTime: "", endTime: "" })
      setFormCommitteeIds([])
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleEditSession(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !editingId) return
    if (!editForm.name || !editForm.date || !editForm.startTime) {
      toast.error("Name, date, and start time are required")
      return
    }
    setEditSaving(true)
    try {
      await updateSession({
        token,
        sessionId: editingId as any,
        name: editForm.name,
        date: editForm.date,
        startTime: editForm.startTime,
        endTime: editForm.endTime || undefined,
        committeeIds: editCommitteeIds.length > 0 ? (editCommitteeIds as any) : [],
      })
      toast.success("Session updated")
      setEditOpen(false)
      setEditingId(null)
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setEditSaving(false)
    }
  }

  async function toggleActive(sessionId: string, current: boolean) {
    if (!token) return
    try {
      await updateSession({
        token,
        sessionId: sessionId as any,
        isActive: !current,
      })
      toast.success(current ? "Session deactivated" : "Session activated")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Conference Sessions</h1>
          <p className="text-sm text-muted-foreground">
            Manage conference time slots and assign them to committees
          </p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(v) => {
            setOpen(v)
            if (!v) setFormCommitteeIds([])
          }}
        >
          <DialogTrigger render={<Button size="sm" />}>
              <i className="ri-add-line mr-1" />
              Add Session
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Session</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>Session Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Day 1 — Morning"
                />
              </div>
              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>End Time (optional)</Label>
                <Input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Assign to Committees</Label>
                <MultiSelect
                  options={committeeOptions}
                  selected={formCommitteeIds}
                  onChange={setFormCommitteeIds}
                  placeholder="Select committees..."
                  emptyText="No committees available"
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Creating..." : "Create Session"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {sessions?.map((s: any) => (
          <Card key={s._id}>
            <CardContent className="flex items-center justify-between py-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">{s.name}</h3>
                  <Badge variant={s.isActive ? "default" : "secondary"}>
                    {s.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {s.date} · {s.startTime}{s.endTime ? ` - ${s.endTime}` : ""}
                </p>
                {s.committees && s.committees.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {s.committees.map((c: any) => (
                      <Badge key={c._id} variant="outline" className="text-xs">
                        {c.shortName}
                      </Badge>
                    ))}
                  </div>
                )}
                {(!s.committees || s.committees.length === 0) && (
                  <p className="mt-1 text-xs text-muted-foreground italic">
                    Not assigned to any committee
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingId(s._id)
                    setEditForm({
                      name: s.name,
                      date: s.date,
                      startTime: s.startTime,
                      endTime: s.endTime ?? "",
                    })
                    setEditCommitteeIds(
                      s.committees?.map((c: any) => c._id) ?? [],
                    )
                    setEditOpen(true)
                  }}
                >
                  <i className="ri-pencil-line mr-1" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleActive(s._id, s.isActive)}
                >
                  {s.isActive ? "Deactivate" : "Activate"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {(!sessions || sessions.length === 0) && (
          <div className="py-10 text-center text-muted-foreground">
            No sessions yet
          </div>
        )}
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Session</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditSession} className="space-y-4">
            <div className="space-y-2">
              <Label>Session Name</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                placeholder="e.g. Day 1 — Morning"
              />
            </div>
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={editForm.date}
                onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Start Time</Label>
              <Input
                type="time"
                value={editForm.startTime}
                onChange={(e) => setEditForm({ ...editForm, startTime: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>End Time (optional)</Label>
              <Input
                type="time"
                value={editForm.endTime}
                onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Assign to Committees</Label>
              <MultiSelect
                options={committeeOptions}
                selected={editCommitteeIds}
                onChange={setEditCommitteeIds}
                placeholder="Select committees..."
                emptyText="No committees available"
              />
            </div>
            <Button type="submit" className="w-full" disabled={editSaving}>
              {editSaving ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
