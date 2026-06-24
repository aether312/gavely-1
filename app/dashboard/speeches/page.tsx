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

const SPEECH_TYPES = [
  { value: "gsl", label: "GSL" },
  { value: "moderated_caucus", label: "Moderated Caucus" },
  { value: "agenda_setting", label: "Agenda Setting" },
  { value: "explanation_of_vote", label: "Explanation of Vote" },
  { value: "other", label: "Other" },
]

export default function SpeechesPage() {
  const token = useToken()
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const isAdmin = user?.role === "super_admin" || user?.role === "secretariat"
  // Allow super_admin/secretariat to override committee via search param
  const committeeId = (isAdmin && searchParams.get("committeeId")) || user?.committee?._id

  const [selectedSession, setSelectedSession] = useState<string>("")
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({
    delegateId: "",
    speechType: "gsl" as string,
    duration: 60,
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
  const speeches = useQuery(
    api.speeches.getByCommittee,
    token && committeeId
      ? {
          token,
          committeeId: committeeId as any,
          sessionId: selectedSession ? (selectedSession as any) : undefined,
        }
      : "skip",
  )
  const recordSpeech = useMutation(api.speeches.record)

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !committeeId || !selectedSession || !form.delegateId) {
      toast.error("Please fill all fields")
      return
    }
    setSaving(true)
    try {
      await recordSpeech({
        token,
        delegateId: form.delegateId as any,
        committeeId: committeeId as any,
        sessionId: selectedSession as any,
        speechType: form.speechType as any,
        duration: form.duration,
      })
      toast.success("Speech recorded")
      setOpen(false)
      setForm({ delegateId: "", speechType: "gsl", duration: 60 })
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
          <h1 className="text-2xl font-bold tracking-tight">Speech Tracking</h1>
          <p className="text-sm text-muted-foreground">
            Record and monitor speeches
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" disabled={!selectedSession} />}>
              <i className="ri-add-line mr-1" />
              Record Speech
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record Speech</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleRecord} className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">Delegate</p>
                <Select
                  value={form.delegateId}
                  onValueChange={(v) => setForm({ ...form, delegateId: v ?? "" })}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {form.delegateId && delegates
                        ? (() => { const d = delegates.find((d: any) => d._id === form.delegateId); return d ? d.country : null })()
                        : null}
                      {!form.delegateId && <span className="text-muted-foreground">Select delegate...</span>}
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
                <p className="text-sm font-medium">Speech Type</p>
                <Select
                  value={form.speechType}
                  onValueChange={(v) => setForm({ ...form, speechType: v ?? "gsl" })}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {SPEECH_TYPES.find((t) => t.value === form.speechType)?.label ?? <span className="text-muted-foreground">Type</span>}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {SPEECH_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Duration (seconds)</p>
                <input
                  type="number"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: parseInt(e.target.value) || 0 })}
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm"
                  min="1"
                />
              </div>
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? "Recording..." : "Record Speech"}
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
                  <th className="px-4 py-3 font-medium">Delegate</th>
                  <th className="px-4 py-3 font-medium">Country</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Session</th>
                  <th className="px-4 py-3 font-medium">Time</th>
                </tr>
              </thead>
              <tbody>
                {speeches?.map((s) => (
                  <tr key={s._id} className="border-b text-sm last:border-0 hover:bg-muted/50">
                    <td className="px-4 py-3 font-medium">{s.country}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`fi fi-${s.countryCode} h-4 w-6 rounded-sm`} />
                        <span className="text-muted-foreground">{s.country}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="capitalize">
                        {s.speechType.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm">{s.duration}s</td>
                    <td className="px-4 py-3 text-muted-foreground">{s.sessionName}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(s.timestamp).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
                {(!speeches || speeches.length === 0) && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                      No speeches recorded yet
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
