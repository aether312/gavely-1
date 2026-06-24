"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { useState } from "react"
import { useSearchParams } from "next/navigation"

const MOTION_TYPES = [
  "Open GSL",
  "Close GSL",
  "Enter Voting Procedure",
  "Extend Debate",
  "Introduce Draft Resolution",
  "Adjourn Debate",
  "Suspend Debate",
  "Right of Reply",
  "Point of Order",
  "Point of Information",
  "Other",
]

export default function MotionsPage() {
  const token = useToken()
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const isAdmin = user?.role === "super_admin" || user?.role === "secretariat"
  // Allow super_admin/secretariat to override committee via search param
  const committeeId = (isAdmin && searchParams.get("committeeId")) || user?.committee?._id

  const [selectedSession, setSelectedSession] = useState<string>("")
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    motionType: "",
    proposedById: "",
    notes: "",
  })
  const [saving, setSaving] = useState(false)

  const sessions = useQuery(
    api.conferenceSessions.list,
    token ? { token, activeOnly: true } : "skip",
  )
  const delegates = useQuery(
    api.delegates.list,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const motions = useQuery(
    api.motions.getByCommittee,
    token && committeeId
      ? {
          token,
          committeeId: committeeId as any,
          sessionId: selectedSession ? (selectedSession as any) : undefined,
        }
      : "skip",
  )
  const recordMotion = useMutation(api.motions.record)
  const updateResult = useMutation(api.motions.updateResult)

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !committeeId || !selectedSession || !form.motionType || !form.proposedById) {
      toast.error("Please fill all fields")
      return
    }
    setSaving(true)
    try {
      await recordMotion({
        token,
        committeeId: committeeId as any,
        sessionId: selectedSession as any,
        motionType: form.motionType,
        proposedById: form.proposedById as any,
        notes: form.notes || undefined,
      })
      toast.success("Motion recorded")
      setOpen(false)
      setForm({ motionType: "", proposedById: "", notes: "" })
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleResult(motionId: string, result: "passed" | "failed") {
    if (!token) return
    try {
      await updateResult({ token, motionId: motionId as any, result })
      toast.success(`Motion marked as ${result}`)
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Motion Tracking</h1>
          <p className="text-sm text-muted-foreground">
            Track all proposed motions
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" disabled={!selectedSession} />}>
              <i className="ri-add-line mr-1" />
              Record Motion
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record Motion</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleRecord} className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">Motion Type</p>
                <Select
                  value={form.motionType}
                  onValueChange={(v) => setForm({ ...form, motionType: v ?? "" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select motion type..." />
                  </SelectTrigger>
                  <SelectContent>
                    {MOTION_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Proposed By</p>
                <Select
                  value={form.proposedById}
                  onValueChange={(v) => setForm({ ...form, proposedById: v ?? "" })}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {form.proposedById && delegates
                        ? (() => { const d = delegates.find((d: any) => d._id === form.proposedById); return d ? d.country : null })()
                        : null}
                      {!form.proposedById && <span className="text-muted-foreground">Select delegate...</span>}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {delegates?.map((d) => (
                      <SelectItem key={d._id} value={d._id}>
                        {d.country}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Notes (optional)</p>
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                  placeholder="Additional details..."
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Recording..." : "Record Motion"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium">Filter by Session</p>
          <Select value={selectedSession} onValueChange={(v) => setSelectedSession(v ?? "")}>
            <SelectTrigger className="w-60">
              <SelectValue>
                {selectedSession && sessions
                  ? (() => { const s = sessions.find((s: any) => s._id === selectedSession); return s ? s.name : null })()
                  : null}
                {!selectedSession && <span className="text-muted-foreground">All sessions...</span>}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {sessions?.map((s) => (
                <SelectItem key={s._id} value={s._id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-sm text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Motion</th>
                  <th className="px-4 py-3 font-medium">Proposed By</th>
                  <th className="px-4 py-3 font-medium">Result</th>
                  <th className="px-4 py-3 font-medium">Session</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {motions?.map((m) => (
                  <tr key={m._id} className="border-b text-sm last:border-0 hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">{m.motionType}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`fi fi-${m.proposedByCountryCode} h-4 w-6 rounded-sm`} />
                        <span>{m.proposedByName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          m.result === "passed"
                            ? "default"
                            : m.result === "failed"
                              ? "destructive"
                              : "secondary"
                        }
                      >
                        {m.result.charAt(0).toUpperCase() + m.result.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{m.sessionName}</td>
                    <td className="px-4 py-3">
                      {m.result === "pending" ? (
                        <div className="flex gap-1">
                          <Button size="xs" variant="ghost" onClick={() => handleResult(m._id, "passed")}>
                            Pass
                          </Button>
                          <Button size="xs" variant="ghost" onClick={() => handleResult(m._id, "failed")}>
                            Fail
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Closed</span>
                      )}
                    </td>
                  </tr>
                ))}
                {(!motions || motions.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                      No motions recorded yet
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
