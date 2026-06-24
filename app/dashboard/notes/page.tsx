"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { useState } from "react"
import { useSearchParams } from "next/navigation"

export default function NotesPage() {
  const token = useToken()
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const isAdmin = user?.role === "super_admin" || user?.role === "secretariat"
  // Allow super_admin/secretariat to override committee via search param
  const committeeId = (isAdmin && searchParams.get("committeeId")) || user?.committee?._id

  const notes = useQuery(
    api.notes.getByCommittee,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const upsertNote = useMutation(api.notes.upsert)

  const [editingDelegate, setEditingDelegate] = useState<string | null>(null)
  const [noteContent, setNoteContent] = useState("")
  const [saving, setSaving] = useState(false)

  async function handleSave(delegateId: string) {
    if (!token || !committeeId) return
    setSaving(true)
    try {
      await upsertNote({
        token,
        delegateId: delegateId as any,
        committeeId: committeeId as any,
        content: noteContent,
      })
      toast.success("Note saved")
      setEditingDelegate(null)
      setNoteContent("")
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Chair Notes</h1>
          <p className="text-sm text-muted-foreground">
            Private notes visible only to Chairs and Secretariat
          </p>
        </div>
        {isAdmin && committeeId && (
          <div className="text-sm text-muted-foreground">
            <Badge variant="outline">
              <i className="ri-group-line mr-1" />
              Viewing committee notes
            </Badge>
          </div>
        )}
      </div>

      {notes && notes.length > 0 ? (
        <div className="space-y-3">
          {notes.map((n) => (
            <Card key={n.delegateId}>
              <CardContent className="py-4">
                <div className="flex items-start gap-4">
                  <span className={`fi fi-${n.countryCode} mt-1 h-5 w-7 shrink-0 rounded-sm`} />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{n.country}</p>
                      </div>
                      {editingDelegate === n.delegateId ? (
                        <div className="flex gap-2">
                          <Button
                            size="xs"
                            onClick={() => handleSave(n.delegateId)}
                            disabled={saving}
                          >
                            {saving ? "Saving..." : "Save"}
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              setEditingDelegate(null)
                              setNoteContent("")
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => {
                            setEditingDelegate(n.delegateId)
                            setNoteContent(n.content)
                          }}
                        >
                          {n.content ? "Edit Note" : "Add Note"}
                        </Button>
                      )}
                    </div>
                    {editingDelegate === n.delegateId ? (
                      <textarea
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        className="mt-2 min-h-[80px] w-full rounded-lg border bg-background p-3 text-sm"
                        placeholder="Enter private notes about this delegate..."
                      />
                    ) : n.content ? (
                      <p className="mt-2 text-sm text-muted-foreground">{n.content}</p>
                    ) : (
                      <p className="mt-2 text-sm italic text-muted-foreground/60">
                        No notes yet
                      </p>
                    )}
                    {n.updatedAt && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Last updated: {new Date(n.updatedAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="py-10 text-center text-muted-foreground">
          No delegates in this committee
        </div>
      )}
    </div>
  )
}
