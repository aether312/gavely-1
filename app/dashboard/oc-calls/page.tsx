"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { useEffect, useState } from "react"

export default function OCCallsPage() {
  useEffect(() => {
    document.title = "OC Calls | MISMUN"
  }, [])
  const token = useToken()
  const { user } = useAuth()

  const isOC = user?.role === "organizing_committee" || user?.role === "head_oc"
  const myCommittee = useQuery(
    api.oc.getMyOCCommittee,
    token && user?.role === "organizing_committee" ? { token } : "skip",
  )

  const calls = useQuery(
    api.oc.getCallsByCommittee,
    token && myCommittee?.committeeId
      ? { token, committeeId: myCommittee.committeeId as any }
      : token && isOC
        ? { token }
        : token && user?.committee?._id
          ? { token, committeeId: user.committee._id as any }
          : token
            ? { token }
            : "skip",
  )

  const acknowledgeCall = useMutation(api.oc.acknowledgeCall)
  const resolveCall = useMutation(api.oc.resolveCall)
  const markCallAsDone = useMutation(api.oc.markCallAsDone)
  const clearOCCalls = useMutation(api.oc.clearOCCalls)

  const canManage = user?.role === "super_admin" || user?.role === "secretariat" || user?.role === "head_oc"
  const canMarkDone = user?.role === "organizing_committee" || canManage

  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [clearing, setClearing] = useState(false)

  const pendingCalls = calls?.filter((c: any) => c.status === "pending") ?? []
  const acknowledgedCalls = calls?.filter((c: any) => c.status === "acknowledged") ?? []
  const resolvedCalls = calls?.filter((c: any) => c.status === "resolved") ?? []

  async function handleAcknowledge(callId: string) {
    if (!token) return
    try {
      await acknowledgeCall({ token, callId: callId as any })
      toast.success("Call acknowledged")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function handleResolve(callId: string) {
    if (!token) return
    try {
      await resolveCall({ token, callId: callId as any })
      toast.success("Call resolved")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function handleMarkAsDone(callId: string) {
    if (!token) return
    try {
      await markCallAsDone({ token, callId: callId as any })
      toast.success("Marked as done")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function handleClear(status?: "pending" | "acknowledged" | "resolved") {
    if (!token) return
    setClearing(true)
    try {
      const result = await clearOCCalls({
        token,
        status: status as any,
      })
      toast.success(`Cleared ${result.deleted} call(s)`)
      setClearDialogOpen(false)
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setClearing(false)
    }
  }

  function StatusBadge({ status }: { status: string }) {
    const map: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      pending: { variant: "destructive", label: "Pending" },
      acknowledged: { variant: "default", label: "Acknowledged" },
      resolved: { variant: "secondary", label: "Resolved" },
    }
    const s = map[status] ?? { variant: "outline", label: status }
    return <Badge variant={s.variant}>{s.label}</Badge>
  }

  function CallCard({ call }: { call: any }) {
    return (
      <div className="rounded-lg border p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {call.delegateCountryCode && (
              <span className={`fi fi-${call.delegateCountryCode} mt-1 h-5 w-7 shrink-0 rounded-sm`} />
            )}
            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium">{call.delegateCountry ?? "Unknown"}</p>
              </div>
              {call.committeeName && (
                <p className="text-xs text-muted-foreground">{call.committeeName}</p>
              )}
              {call.message && (
                <p className="mt-1 text-sm text-muted-foreground">&ldquo;{call.message}&rdquo;</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(call.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status={call.status} />
            {call.status === "pending" && (
              <>
                <Button size="xs" onClick={() => handleAcknowledge(call._id)}>
                  <i className="ri-check-line mr-1" />
                  Acknowledge
                </Button>
                {canMarkDone && (
                  <Button size="xs" variant="outline" onClick={() => handleMarkAsDone(call._id)}>
                    <i className="ri-check-double-line mr-1" />
                    Mark Done
                  </Button>
                )}
              </>
            )}
            {call.status === "acknowledged" && (
              <>
                <Button size="xs" variant="secondary" onClick={() => handleResolve(call._id)}>
                  <i className="ri-check-double-line mr-1" />
                  Resolve
                </Button>
                {canMarkDone && (
                  <Button size="xs" variant="outline" onClick={() => handleMarkAsDone(call._id)}>
                    <i className="ri-check-line mr-1" />
                    Mark Done
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">OC Calls</h1>
        <p className="text-sm text-muted-foreground">
          {user?.role === "organizing_committee" || user?.role === "head_oc"
            ? "Delegate requests for OC assistance"
            : "Monitor delegate OC requests"}
        </p>
        {myCommittee && (
          <p className="text-xs text-muted-foreground">
            Assigned committee: {myCommittee.committeeName}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Card className="flex-1 min-w-[120px]">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-destructive">{pendingCalls.length}</p>
            <p className="text-xs text-muted-foreground">Pending</p>
          </CardContent>
        </Card>
        <Card className="flex-1 min-w-[120px]">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-primary">{acknowledgedCalls.length}</p>
            <p className="text-xs text-muted-foreground">Acknowledged</p>
          </CardContent>
        </Card>
        <Card className="flex-1 min-w-[120px]">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-muted-foreground">{resolvedCalls.length}</p>
            <p className="text-xs text-muted-foreground">Resolved</p>
          </CardContent>
        </Card>
      </div>

      {/* Clear calls — admin only */}
      {canManage && (
        <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
          <DialogTrigger render={
            <Button variant="outline" size="sm" className="text-destructive">
              <i className="ri-delete-bin-line mr-1" />
              Clear Calls
            </Button>
          } />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Clear OC Calls</DialogTitle>
              <DialogDescription>
                Choose which calls to clear. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={clearing}
                onClick={() => handleClear("resolved")}
              >
                Clear Resolved ({resolvedCalls.length})
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={clearing}
                onClick={() => handleClear("acknowledged")}
              >
                Clear Acknowledged ({acknowledgedCalls.length})
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={clearing}
                onClick={() => handleClear("pending")}
              >
                Clear Pending ({pendingCalls.length})
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={clearing}
                onClick={() => handleClear()}
              >
                {clearing ? "Clearing..." : `Clear All (${calls?.length ?? 0})`}
              </Button>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setClearDialogOpen(false)}>
                Cancel
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            Pending
            {pendingCalls.length > 0 && (
              <Badge variant="destructive" className="ml-1.5 text-xs">{pendingCalls.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="acknowledged">
            Acknowledged
            {acknowledgedCalls.length > 0 && (
              <Badge variant="default" className="ml-1.5 text-xs">{acknowledgedCalls.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="resolved">
            Resolved
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-3 pt-4">
          {pendingCalls.length > 0 ? (
            pendingCalls.map((c: any) => <CallCard key={c._id} call={c} />)
          ) : (
            <div className="py-10 text-center text-muted-foreground">
              No pending calls
            </div>
          )}
        </TabsContent>

        <TabsContent value="acknowledged" className="space-y-3 pt-4">
          {acknowledgedCalls.length > 0 ? (
            acknowledgedCalls.map((c: any) => <CallCard key={c._id} call={c} />)
          ) : (
            <div className="py-10 text-center text-muted-foreground">
              No acknowledged calls
            </div>
          )}
        </TabsContent>

        <TabsContent value="resolved" className="space-y-3 pt-4">
          {resolvedCalls.length > 0 ? (
            resolvedCalls.slice(0, 10).map((c: any) => <CallCard key={c._id} call={c} />)
          ) : (
            <div className="py-10 text-center text-muted-foreground">
              No resolved calls
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
