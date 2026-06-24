"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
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

export default function AnnouncementsPage() {
  const token = useToken()
  const announcements = useQuery(
    api.announcements.list,
    token ? { token } : "skip",
  )
  const committees = useQuery(api.committees.list, token ? { token } : "skip")
  const createAnnouncement = useMutation(api.announcements.create)
  const updateAnnouncement = useMutation(api.announcements.update)
  const removeAnnouncement = useMutation(api.announcements.remove)

  const [open, setOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState({
    title: "",
    content: "",
    target: "all" as string,
    committeeId: "",
  })
  const [saving, setSaving] = useState(false)

  function resetForm() {
    setForm({ title: "", content: "", target: "all", committeeId: "" })
    setEditId(null)
  }

  function openEdit(a: any) {
    setForm({
      title: a.title,
      content: a.content,
      target: a.target,
      committeeId: a.committeeId ?? "",
    })
    setEditId(a._id)
    setOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    if (!form.title || !form.content) {
      toast.error("Title and content are required.")
      return
    }
    setSaving(true)
    try {
      if (editId) {
        await updateAnnouncement({
          token,
          announcementId: editId as any,
          title: form.title,
          content: form.content,
          target: form.target as any,
          committeeId: form.committeeId ? (form.committeeId as any) : undefined,
        })
        toast.success("Announcement updated.")
      } else {
        await createAnnouncement({
          token,
          title: form.title,
          content: form.content,
          target: form.target as any,
          committeeId: form.committeeId ? (form.committeeId as any) : undefined,
        })
        toast.success("Announcement sent!")
      }
      setOpen(false)
      resetForm()
    } catch (err: any) {
      toast.error(err.message || "Failed to save announcement.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!token) return
    if (!confirm("Delete this announcement?")) return
    try {
      await removeAnnouncement({ token, announcementId: id as any })
      toast.success("Announcement deleted.")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  const userRole = (() => {
    // Simplified – if they can access this page, they're super_admin or secretariat
    return "secretariat"
  })()

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Announcements</h1>
          <p className="text-sm text-muted-foreground">
            Send broadcast notices to delegates and chairs
          </p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm() }}>
          <DialogTrigger render={<Button size="default" />}>
            <i className="ri-megaphone-line mr-1.5" />
            New Announcement
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editId ? "Edit Announcement" : "New Announcement"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Lunch Break"
                />
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <textarea
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="min-h-[100px] w-full rounded-xl border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring/30"
                  placeholder="Announcement details..."
                />
              </div>
              <div className="space-y-2">
                <Label>Target</Label>
                <Select
                  value={form.target}
                  onValueChange={(v) => setForm({ ...form, target: v ?? "all" })}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {{"all": "All Delegates", "committee": "Specific Committee", "chairs": "Chairs Only"}[form.target] ?? <span className="text-muted-foreground">Target</span>}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Delegates</SelectItem>
                    <SelectItem value="committee">Specific Committee</SelectItem>
                    <SelectItem value="chairs">Chairs Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.target === "committee" && (
                <div className="space-y-2">
                  <Label>Committee</Label>
                  <Select
                    value={form.committeeId}
                    onValueChange={(v) => setForm({ ...form, committeeId: v ?? "" })}
                  >
                    <SelectTrigger>
                      <SelectValue>
                        {form.committeeId && committees
                          ? (() => { const c = committees.find((c: any) => c._id === form.committeeId); return c ? c.shortName : null })()
                          : null}
                        {!form.committeeId && <span className="text-muted-foreground">Select committee</span>}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {committees?.map((c: any) => (
                        <SelectItem key={c._id} value={c._id}>{c.shortName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Saving..." : editId ? "Update Announcement" : "Send Announcement"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-3">
        {announcements?.map((a: any) => (
          <Card key={a._id}>
            <CardContent className="py-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-medium">{a.title}</h3>
                    <Badge variant="outline" className="text-xs">
                      {a.target === "all"
                        ? "Everyone"
                        : a.target === "chairs"
                          ? "Chairs"
                          : "Committee"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">{a.content}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(a.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => openEdit(a)}
                    title="Edit"
                  >
                    <i className="ri-pencil-line" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleDelete(a._id)}
                    title="Delete"
                    className="text-destructive hover:text-destructive"
                  >
                    <i className="ri-delete-bin-line" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {(!announcements || announcements.length === 0) && (
          <div className="py-16 text-center text-muted-foreground">
            <i className="ri-megaphone-line mb-2 block text-3xl opacity-30" />
            No announcements yet
          </div>
        )}
      </div>
    </div>
  )
}
