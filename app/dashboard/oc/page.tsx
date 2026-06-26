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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { useEffect, useState } from "react"

export default function OCPage() {
  const token = useToken()
  const { user } = useAuth()

  const canManageOC = user?.role === "head_oc" || user?.role === "super_admin" || user?.role === "secretariat"
  const isOC = user?.role === "organizing_committee" || canManageOC

  useEffect(() => {
    document.title = canManageOC
      ? "OC Management | MISMUN"
      : "OC Dashboard | MISMUN"
  }, [canManageOC])

  // OC Members (head_oc view)
  const ocMembers = useQuery(
    api.oc.getOCMembers,
    token && canManageOC ? { token } : "skip",
  )

  // My OC committee (oc member view)
  const myCommittee = useQuery(
    api.oc.getMyOCCommittee,
    token && user?.role === "organizing_committee" ? { token } : "skip",
  )

  const committees = useQuery(
    api.committees.list,
    token ? { token } : "skip",
  )

  const delegates = useQuery(
    api.delegates.list,
    token && myCommittee?.committeeId
      ? { token, committeeId: myCommittee.committeeId as any }
      : token && committees && isOC
        ? { token }
        : "skip",
  )

  const createDelegate = useMutation(api.delegates.create)
  const assignOC = useMutation(api.oc.assignOC)
  const removeOCAssignment = useMutation(api.oc.removeOCAssignment)

  const [selectedUser, setSelectedUser] = useState("")
  const [selectedCommittee, setSelectedCommittee] = useState("")
  const [showDelegateForm, setShowDelegateForm] = useState(false)
  const [delegateForm, setDelegateForm] = useState({
    name: "", country: "", countryCode: "",
    committeeId: "", uniqueId: "", password: "delegate123",
  })
  const [saving, setSaving] = useState(false)

  // Get all users that could be OC members
  const allUsers = useQuery(
    api.users.list,
    token && canManageOC ? { token } : "skip",
  )

  async function handleAssign() {
    if (!token || !selectedUser || !selectedCommittee) {
      toast.error("Please select both a user and a committee.")
      return
    }
    try {
      await assignOC({
        token,
        userId: selectedUser as any,
        committeeId: selectedCommittee as any,
      })
      toast.success("OC member assigned to committee.")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function handleRemoveAssignment(userId: string) {
    if (!token) return
    try {
      await removeOCAssignment({ token, userId: userId as any })
      toast.success("Assignment removed.")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  // All OC-compatible users for head_oc assignment
  const ocCandidateUsers = allUsers?.filter(
    (u: any) =>
      u.role === "organizing_committee" || u.role === "head_oc",
  )

  async function handleCreateDelegate(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    const form = delegateForm
    if (!form.name || !form.country || !form.countryCode || !form.uniqueId) {
      toast.error("All fields are required.")
      return
    }
    const targetCommittee = form.committeeId || myCommittee?.committeeId
    if (!targetCommittee) {
      toast.error("No committee selected.")
      return
    }
    setSaving(true)
    try {
      await createDelegate({
        token,
        ...form,
        committeeId: targetCommittee as any,
      })
      toast.success("Delegate registered.")
      setShowDelegateForm(false)
      setDelegateForm({ name: "", country: "", countryCode: "", committeeId: "", uniqueId: "", password: "delegate123" })
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  // ─── OC Management View (head_oc, super_admin, secretariat) ──
  if (canManageOC) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">OC Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage Organizing Committee members and their committee assignments
          </p>
        </div>

        {/* Assign OC to committee */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Assign OC Member to Committee</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-2">
                <Label>OC Member</Label>
                <Select value={selectedUser} onValueChange={(v) => setSelectedUser(v ?? "")}>
                  <SelectTrigger className="w-56">
                    <SelectValue>
                      {selectedUser && ocCandidateUsers
                        ? (() => { const u = ocCandidateUsers.find((u: any) => u._id === selectedUser); return u ? `${u.name} (${u.username})` : null })()
                        : null}
                      {!selectedUser && <span className="text-muted-foreground">Select OC member...</span>}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ocCandidateUsers?.map((u: any) => (
                      <SelectItem key={u._id} value={u._id}>
                        {u.name} ({u.username})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Committee</Label>
                <Select value={selectedCommittee} onValueChange={(v) => setSelectedCommittee(v ?? "")}>
                  <SelectTrigger className="w-48">
                    <SelectValue>
                      {selectedCommittee && committees
                        ? (() => { const c = committees.find((c: any) => c._id === selectedCommittee); return c ? c.shortName : null })()
                        : null}
                      {!selectedCommittee && <span className="text-muted-foreground">Select committee...</span>}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {committees?.map((c: any) => (
                      <SelectItem key={c._id} value={c._id}>{c.shortName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleAssign}>Assign</Button>
            </div>
          </CardContent>
        </Card>

        {/* OC Members List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">OC Members & Assignments</CardTitle>
          </CardHeader>
          <CardContent>
            {ocMembers && ocMembers.length > 0 ? (
              <div className="space-y-3">
                {ocMembers.map((m: any) => (
                  <div key={m._id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <p className="font-medium">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{m.username}</p>
                      {m.assignedCommittee ? (
                        <Badge variant="secondary" className="mt-1">
                          {m.assignedCommittee.shortName}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="mt-1 text-muted-foreground">
                          Not assigned
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Select
                        value={m.assignedCommittee?._id ?? ""}
                        onValueChange={(v) => {
                          if (!v) {
                            handleRemoveAssignment(m._id)
                          } else {
                            assignOC({
                              token: token!,
                              userId: m._id as any,
                              committeeId: v as any,
                            }).then(() => toast.success("Assignment updated."))
                          }
                        }}
                      >
                        <SelectTrigger className="w-36">
                          <SelectValue>
                            {m.assignedCommittee?._id && committees
                              ? (() => { const c = committees.find((c: any) => c._id === m.assignedCommittee._id); return c ? c.shortName : null })()
                              : null}
                            {!m.assignedCommittee?._id && <span className="text-muted-foreground">Committee...</span>}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">Unassign</SelectItem>
                          {committees?.map((c: any) => (
                            <SelectItem key={c._id} value={c._id}>{c.shortName}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-muted-foreground">No OC members found.</p>
            )}
          </CardContent>
        </Card>

        {/* Delegate Registration */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Register Delegate</CardTitle>
          </CardHeader>
          <CardContent>
            <Dialog open={showDelegateForm} onOpenChange={setShowDelegateForm}>
              <DialogTrigger render={<Button />}>
                <i className="ri-user-add-line mr-1.5" />
                Register New Delegate
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Register Delegate</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateDelegate} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={delegateForm.name} onChange={(e) => setDelegateForm({ ...delegateForm, name: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Country</Label>
                    <Input value={delegateForm.country} onChange={(e) => setDelegateForm({ ...delegateForm, country: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Country Code</Label>
                    <Input value={delegateForm.countryCode} onChange={(e) => setDelegateForm({ ...delegateForm, countryCode: e.target.value })} placeholder="e.g. in" />
                  </div>
                  <div className="space-y-2">
                    <Label>Unique ID</Label>
                    <Input value={delegateForm.uniqueId} onChange={(e) => setDelegateForm({ ...delegateForm, uniqueId: e.target.value })} placeholder="e.g. india-aarav" />
                  </div>
                  <div className="space-y-2">
                    <Label>Committee</Label>
                    <Select value={delegateForm.committeeId} onValueChange={(v) => setDelegateForm({ ...delegateForm, committeeId: v ?? "" })}>
                      <SelectTrigger>
                        <SelectValue>
                          {delegateForm.committeeId && committees
                            ? (() => { const c = committees.find((c: any) => c._id === delegateForm.committeeId); return c ? c.shortName : null })()
                            : null}
                          {!delegateForm.committeeId && <span className="text-muted-foreground">Select committee...</span>}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {committees?.map((c: any) => (
                          <SelectItem key={c._id} value={c._id}>{c.shortName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input value={delegateForm.password} onChange={(e) => setDelegateForm({ ...delegateForm, password: e.target.value })} />
                  </div>
                  <Button type="submit" className="w-full" disabled={saving}>
                    {saving ? "Registering..." : "Register Delegate"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ─── Regular OC Member View ───────────────────────────────────
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">OC Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Manage delegates for your assigned committee
        </p>
      </div>

      {myCommittee ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <i className="ri-group-line" />
                {myCommittee.committeeFullName}
                <Badge variant="secondary">{myCommittee.committeeName}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                You are the OC member for this committee. You can register and manage delegates below.
              </p>
            </CardContent>
          </Card>

          {/* Delegate Registration */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Register Delegate</CardTitle>
            </CardHeader>
            <CardContent>
              <Dialog open={showDelegateForm} onOpenChange={setShowDelegateForm}>
                <DialogTrigger render={<Button />}>
                  <i className="ri-user-add-line mr-1.5" />
                  Register New Delegate
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Register Delegate</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateDelegate} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Name</Label>
                      <Input value={delegateForm.name} onChange={(e) => setDelegateForm({ ...delegateForm, name: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Country</Label>
                      <Input value={delegateForm.country} onChange={(e) => setDelegateForm({ ...delegateForm, country: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Country Code</Label>
                      <Input value={delegateForm.countryCode} onChange={(e) => setDelegateForm({ ...delegateForm, countryCode: e.target.value })} placeholder="e.g. in" />
                    </div>
                    <div className="space-y-2">
                      <Label>Unique ID</Label>
                      <Input value={delegateForm.uniqueId} onChange={(e) => setDelegateForm({ ...delegateForm, uniqueId: e.target.value })} placeholder="e.g. india-aarav" />
                    </div>
                    <div className="space-y-2">
                      <Label>Password</Label>
                      <Input value={delegateForm.password} onChange={(e) => setDelegateForm({ ...delegateForm, password: e.target.value })} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Delegate will be registered for <strong>{myCommittee.committeeFullName}</strong>
                    </p>
                    <Button type="submit" className="w-full" disabled={saving}>
                      {saving ? "Registering..." : "Register Delegate"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          {/* Delegates list */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Delegates</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-left text-sm text-muted-foreground">
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Country</th>
                      <th className="px-4 py-3 font-medium">Username</th>
                    </tr>
                  </thead>
                  <tbody>
                    {delegates?.map((d: any) => (
                      <tr key={d._id} className="border-b text-sm last:border-0 hover:bg-muted/50">
                        <td className="px-4 py-3 font-medium">{d.country}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className={`fi fi-${d.countryCode} h-4 w-6 rounded-sm`} />
                            {d.country}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <code className="rounded bg-muted px-2 py-0.5 text-xs">{d.uniqueId}</code>
                        </td>
                      </tr>
                    ))}
                    {(!delegates || delegates.length === 0) && (
                      <tr>
                        <td colSpan={3} className="px-4 py-10 text-center text-muted-foreground">
                          No delegates yet. Register one above.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            <i className="ri-group-2-line mb-2 block text-3xl opacity-30" />
            You haven&apos;t been assigned to a committee yet.
            <br />
            Contact the Head of OC or Secretariat.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
