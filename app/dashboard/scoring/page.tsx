"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { useEffect, useState, useMemo } from "react"

export default function ScoringPage() {
  const token = useToken()
  const { user } = useAuth()
  const homeCommitteeId = user?.committee?._id
  const canViewAllCommittees = user?.role === "super_admin" || user?.role === "secretariat" || user?.role === "head_oc" || user?.role === "organizing_committee"
  const isChair = user?.role === "chair" || user?.role === "vice_chair"
  const [selectedCommitteeId, setSelectedCommitteeId] = useState<string>("")
  const committees = useQuery(api.committees.list, token && canViewAllCommittees ? { token } : "skip")
  const committeeId = canViewAllCommittees ? selectedCommitteeId : homeCommitteeId

  useEffect(() => {
    if (canViewAllCommittees && !selectedCommitteeId && committees?.length) {
      setSelectedCommitteeId(committees[0]._id)
    }
  }, [canViewAllCommittees, committees, selectedCommitteeId])

  // Dynamic scheme from backend
  const scheme = useQuery(
    api.scores.getScheme,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )

  const scores = useQuery(
    api.scores.getByCommittee,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const ranking = useQuery(
    api.scores.getRanking,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const setScore = useMutation(api.scores.setScore)
  const saveScheme = useMutation(api.scores.saveScheme)

  // Scheme editor
  const [schemeOpen, setSchemeOpen] = useState(false)
  const [editingCategories, setEditingCategories] = useState<{ key: string; label: string; icon: string; maxMarks: number }[]>([])
  const [savingScheme, setSavingScheme] = useState(false)

  // Icon options for category selection
  const ICON_OPTIONS = [
    { value: "ri-book-line", label: "Book" },
    { value: "ri-handshake-line", label: "Handshake" },
    { value: "ri-question-answer-line", label: "Speech" },
    { value: "ri-group-line", label: "Group" },
    { value: "ri-scales-line", label: "Scales" },
    { value: "ri-star-line", label: "Star" },
    { value: "ri-award-line", label: "Award" },
    { value: "ri-lightbulb-line", label: "Idea" },
    { value: "ri-flag-line", label: "Flag" },
    { value: "ri-globe-line", label: "Globe" },
    { value: "ri-graduation-cap-line", label: "Education" },
    { value: "ri-mic-line", label: "Mic" },
    { value: "ri-team-line", label: "Team" },
    { value: "ri-user-heart-line", label: "Heart" },
    { value: "ri-pencil-line", label: "Pencil" },
    { value: "ri-government-line", label: "Government" },
    { value: "ri-earth-line", label: "Earth" },
    { value: "ri-health-book-line", label: "Health" },
    { value: "ri-shield-line", label: "Shield" },
    { value: "ri-exchange-line", label: "Exchange" },
  ]

  const categories = useMemo(() => {
    if (!scheme) return []
    return scheme.map((cat: any) => ({
      key: cat.key,
      label: cat.label,
      icon: cat.icon ?? "ri-star-line",
      maxMarks: cat.maxMarks ?? 100,
    }))
  }, [scheme])

  function openSchemeEditor() {
    if (scheme) {
      setEditingCategories(
        scheme.map((cat: any) => ({
          key: cat.key,
          label: cat.label,
          icon: cat.icon ?? "ri-star-line",
          maxMarks: cat.maxMarks ?? 100,
        })),
      )
    } else {
      setEditingCategories([
        { key: "research", label: "Research", icon: "ri-book-line", maxMarks: 100 },
        { key: "diplomacy", label: "Diplomacy", icon: "ri-handshake-line", maxMarks: 100 },
        { key: "speaking", label: "Speaking", icon: "ri-question-answer-line", maxMarks: 100 },
        { key: "participation", label: "Participation", icon: "ri-group-line", maxMarks: 100 },
        { key: "negotiation", label: "Negotiation", icon: "ri-scales-line", maxMarks: 100 },
      ])
    }
    setSchemeOpen(true)
  }

  function addCategory() {
    const idx = editingCategories.length + 1
    setEditingCategories([
      ...editingCategories,
      { key: `category_${idx}`, label: "", icon: "ri-star-line", maxMarks: 100 },
    ])
  }

  function removeCategory(index: number) {
    if (editingCategories.length <= 1) {
      toast.error("At least one category is required")
      return
    }
    setEditingCategories(editingCategories.filter((_, i) => i !== index))
  }

  function updateCategory(index: number, field: string, value: string | number) {
    const updated = editingCategories.map((cat, i) => {
      if (i === index) return { ...cat, [field]: value }
      return cat
    })
    setEditingCategories(updated)

    // Auto-set key from label (sanitized)
    if (field === "label") {
      const key = (value as string).toLowerCase().replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "")
      if (key) {
        const keyUpdated = updated.map((cat, i) => {
          if (i === index) return { ...cat, key }
          return cat
        })
        setEditingCategories(keyUpdated)
      }
    }
  }

  async function handleSaveScheme() {
    if (!token || !committeeId) return

    // Validate
    for (const cat of editingCategories) {
      if (!cat.label.trim()) {
        toast.error("All categories must have a label")
        return
      }
      if (!cat.key.trim()) {
        toast.error("All categories must have a key")
        return
      }
      if (cat.maxMarks < 1) {
        toast.error("Each category must have a max of at least 1")
        return
      }
    }

    // Ensure unique keys
    const keys = editingCategories.map((c) => c.key)
    if (new Set(keys).size !== keys.length) {
      toast.error("Each category must have a unique key")
      return
    }

    setSavingScheme(true)
    try {
      await saveScheme({
        token,
        committeeId: committeeId as any,
        categories: editingCategories as any,
      })
      toast.success("Marking scheme saved")
      setSchemeOpen(false)
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSavingScheme(false)
    }
  }

  async function handleScore(
    delegateId: string,
    category: string,
    value: number,
  ) {
    if (!token || !committeeId) return
    const catDef = categories.find((c) => c.key === category)
    const maxMarks = catDef?.maxMarks ?? 100
    try {
      await setScore({
        token,
        delegateId: delegateId as any,
        committeeId: committeeId as any,
        category,
        score: Math.min(maxMarks, Math.max(0, value)),
      })
      toast.success("Score updated")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  // Helper: get label for category key
  function catLabel(key: string): string {
    const cat = categories.find((c) => c.key === key)
    return cat?.label ?? key
  }

  function catIcon(key: string): string {
    const cat = categories.find((c) => c.key === key)
    return cat?.icon ?? "ri-star-line"
  }

  function catMax(key: string): number {
    const cat = categories.find((c) => c.key === key)
    return cat?.maxMarks ?? 100
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Scoring & Rankings</h1>
          <p className="text-sm text-muted-foreground">
            Evaluate delegate performance
          </p>
        </div>
        <div className="flex items-center gap-2">
        {canViewAllCommittees && (
          <Select value={selectedCommitteeId} onValueChange={(value) => setSelectedCommitteeId(value ?? "")}>
            <SelectTrigger className="w-64">
              <SelectValue>
                {selectedCommitteeId && committees
                  ? (() => { const c = committees.find((c: any) => c._id === selectedCommitteeId); return c ? c.shortName : null })()
                  : null}
                {!selectedCommitteeId && <span className="text-muted-foreground">Select committee</span>}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {committees?.map((committee: any) => (
                <SelectItem key={committee._id} value={committee._id}>
                  {committee.shortName} — {committee.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {(isChair || canViewAllCommittees) && committeeId && (
          <Dialog open={schemeOpen} onOpenChange={setSchemeOpen}>
            <DialogTrigger
              render={
                <Button variant="outline" size="sm" onClick={openSchemeEditor} />
              }
            >
              <i className="ri-settings-4-line mr-1.5" />
              Edit Marking Scheme
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Edit Marking Scheme</DialogTitle>
              </DialogHeader>
              <p className="text-sm text-muted-foreground">
                Customize the scoring categories and max marks per category for this committee. Changes are per committee only.
              </p>
              <div className="space-y-3">
                {editingCategories.map((cat, i) => (
                  <div key={cat.key} className="flex items-start gap-2 rounded-lg border p-3">
                    <div className="flex-1 space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <Label className="text-xs">Label</Label>
                          <Input
                            value={cat.label}
                            onChange={(e) => updateCategory(i, "label", e.target.value)}
                            placeholder="Category name"
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Max Marks</Label>
                          <Input
                            type="number"
                            value={cat.maxMarks}
                            onChange={(e) => updateCategory(i, "maxMarks", parseInt(e.target.value) || 1)}
                            placeholder="100"
                            min={1}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Icon</Label>
                          <select
                            value={cat.icon}
                            onChange={(e) => updateCategory(i, "icon", e.target.value)}
                            className="h-8 w-full rounded-lg border bg-background px-2 text-sm"
                          >
                            {ICON_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      {cat.key && (
                        <p className="text-xs text-muted-foreground">
                          Key: <code className="rounded bg-muted px-1">{cat.key}</code>
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeCategory(i)}
                      className="mt-1 shrink-0 text-destructive hover:text-destructive"
                    >
                      <i className="ri-delete-bin-line" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button variant="outline" size="sm" onClick={addCategory} className="w-full">
                <i className="ri-add-line mr-1" />
                Add Category
              </Button>
              <Button onClick={handleSaveScheme} className="w-full" disabled={savingScheme}>
                {savingScheme ? "Saving..." : "Save Marking Scheme"}
              </Button>
            </DialogContent>
          </Dialog>
        )}
        </div>
      </div>

      <Tabs defaultValue="scores">
        <TabsList>
          <TabsTrigger value="scores">Score Sheet</TabsTrigger>
          <TabsTrigger value="rankings">Rankings</TabsTrigger>
        </TabsList>

        <TabsContent value="scores" className="space-y-4 pt-4">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-sm text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Country</th>
                  {categories.map((c) => (
                    <th key={c.key} className="px-3 py-3 font-medium text-center">
                      <div className="flex items-center justify-center gap-1">
                        <i className={c.icon} />
                        <span className="text-xs">{c.label}</span>
                        <span className="text-xs text-muted-foreground">/{c.maxMarks}</span>
                      </div>
                    </th>
                  ))}
                  <th className="px-4 py-3 font-medium text-center">Total</th>
                </tr>
              </thead>
              <tbody>
                {scores?.map((d: any) => (
                  <tr key={d.delegateId} className="border-b text-sm last:border-0 hover:bg-muted/50">
                    <td className="px-4 py-2.5 font-medium">
                      <div className="flex items-center gap-2">
                        <span className={`fi fi-${d.countryCode} h-4 w-6 rounded-sm`} />
                        <span>{d.country}</span>
                      </div>
                    </td>
                    {categories.map((c) => {
                      const val = d[c.key] as number
                      return (
                        <td key={c.key} className="px-3 py-2.5">
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              defaultValue={val}
                              min="0"
                              max={c.maxMarks}
                              className="h-8 w-16 rounded-md border bg-background px-2 text-center text-sm tabular-nums"
                              onBlur={(e) => {
                                const newVal = parseInt(e.target.value)
                                if (!isNaN(newVal) && newVal !== val) {
                                  handleScore(d.delegateId, c.key, newVal)
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  const newVal = parseInt((e.target as HTMLInputElement).value)
                                  if (!isNaN(newVal) && newVal !== val) {
                                    handleScore(d.delegateId, c.key, newVal)
                                  }
                                }
                              }}
                            />
                          </div>
                        </td>
                      )
                    })}
                    <td className="px-4 py-2.5 text-center">
                      <span className="font-bold">{d.total}</span>
                      <span className="text-xs text-muted-foreground"> /{d.totalPossible ?? categories.reduce((sum, c) => sum + c.maxMarks, 0)}</span>
                    </td>
                  </tr>
                ))}
                {(!scores || scores.length === 0) && (
                  <tr>
                    <td colSpan={categories.length + 2} className="px-4 py-10 text-center text-muted-foreground">
                      No delegates in this committee
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {categories.length === 0 && (
            <div className="py-6 text-center text-muted-foreground">
              No scoring categories configured yet.
              {(isChair || canViewAllCommittees) && " Click Edit Marking Scheme above to add categories."}
            </div>
          )}
        </TabsContent>

        <TabsContent value="rankings" className="space-y-4 pt-4">
          {ranking && ranking.length > 0 ? (
            <div className="space-y-2">
              {ranking.map((d: any) => (
                <div
                  key={d.delegateId}
                  className="flex items-center gap-4 rounded-lg border p-4"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                    {d.rank}
                  </span>
                  <span className={`fi fi-${d.countryCode} h-6 w-8 rounded-sm`} />
                  <div className="flex-1">
                    <p className="font-medium">{d.country}</p>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    {categories.map((c) => {
                      const val = d[c.key] as number
                      return (
                        <div key={c.key} className="text-center">
                          <p className="text-xs text-muted-foreground">{c.label}</p>
                          <p className="font-medium">{val}/{c.maxMarks}</p>
                        </div>
                      )
                    })}
                    <div className="border-l pl-4 text-center">
                      <p className="text-xs text-muted-foreground">Total</p>
                      <p className="text-lg font-bold">{d.total}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-muted-foreground">
              No scores recorded yet
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
