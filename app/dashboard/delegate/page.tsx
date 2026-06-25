"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { useEffect, useState } from "react"

export default function DelegateDashboard() {
  useEffect(() => {
    document.title = "Delegate Portal | MISMUN"
  }, [])
  const token = useToken()
  const { user } = useAuth()

  const myDelegate: any = useQuery(
    api.delegates.getMyDelegate,
    token ? { token } : "skip",
  )
  const myAttendance = useQuery(
    api.attendance.getMyAttendance,
    token ? { token } : "skip",
  )
  const mySpeeches = useQuery(
    api.speeches.getMySpeeches,
    token ? { token } : "skip",
  )
  const announcements = useQuery(
    api.announcements.list,
    token ? { token } : "skip",
  )

  const speechStats = mySpeeches
    ? {
        total: mySpeeches.length,
        gsl: mySpeeches.filter((s) => s.speechType === "gsl").length,
        mod: mySpeeches.filter((s) => s.speechType === "moderated_caucus").length,
        totalTime: mySpeeches.reduce((sum, s) => sum + s.duration, 0),
      }
    : null

  const recentAnnouncements = announcements?.slice(0, 3) ?? []

  const callOC = useMutation(api.oc.callOC)
  const myCalls = useQuery(api.oc.getMyCalls, token ? { token } : "skip")

  const [callMessage, setCallMessage] = useState("")
  const [callDialogOpen, setCallDialogOpen] = useState(false)
  const [calling, setCalling] = useState(false)

  const pendingCall = myCalls?.find((c: any) => c.status === "pending")

  async function handleCallOC() {
    if (!token) return
    setCalling(true)
    try {
      await callOC({ token, message: callMessage || undefined })
      toast.success("OC member has been notified. Please wait nearby.")
      setCallDialogOpen(false)
      setCallMessage("")
    } catch (err: any) {
      toast.error(err.message || "Failed to call OC.")
    } finally {
      setCalling(false)
    }
  }

  if (!myDelegate) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Delegate Portal</h1>
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Loading your profile...
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Delegate Portal</h1>
          <p className="text-sm text-muted-foreground">
            Welcome, {myDelegate.name}
          </p>
        </div>
        <Button variant="outline" size="sm" render={<Link href="/dashboard/pass" />}>
            <i className="ri-pass-valid-line mr-1" />
            View Digital Pass
        </Button>
      </div>

      {/* Profile Card */}
      <Card>
        <CardContent className="flex items-center gap-4 py-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-2xl">
            <span className={`fi fi-${myDelegate.countryCode} h-8 w-12 rounded-md`} />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold">{myDelegate.name}</h2>
            <p className="text-sm text-muted-foreground">{myDelegate.country}</p>
            <Badge variant="secondary" className="mt-1">
              {myDelegate.committeeName}
            </Badge>
          </div>
          <div className="text-right text-sm">
            <p className="text-muted-foreground">Delegate ID</p>
            <p className="font-mono text-xs">{myDelegate.uniqueId}</p>
          </div>
        </CardContent>
      </Card>

      {/* Call OC Button */}
      <Dialog open={callDialogOpen} onOpenChange={setCallDialogOpen}>
        <DialogTrigger render={
          <Button
            variant={pendingCall ? "secondary" : "default"}
            className="w-full sm:w-auto"
            disabled={!!pendingCall}
          />
        }>
            <i className="ri-phone-line mr-1.5" />
            {pendingCall ? "OC has been notified" : "Call OC Member"}
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Call an OC Member</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            An Organizing Committee member will be notified to come to your committee.
          </p>
          <div className="space-y-2">
            <Label>Message (optional)</Label>
            <Input
              value={callMessage}
              onChange={(e) => setCallMessage(e.target.value)}
              placeholder="e.g. Need help with login credentials"
            />
          </div>
          <Button onClick={handleCallOC} disabled={calling} className="w-full">
            {calling ? "Calling..." : "Send Request"}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Recent Call Status */}
      {myCalls && myCalls.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <i className="ri-phone-line" />
              Your OC Requests
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {myCalls.slice(0, 3).map((c: any) => (
              <div key={c._id} className="flex items-center justify-between rounded-lg border p-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      c.status === "pending"
                        ? "destructive"
                        : c.status === "acknowledged"
                          ? "default"
                          : "secondary"
                    }
                    className="text-xs"
                  >
                    {c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                  </Badge>
                  {c.message && (
                    <span className="text-muted-foreground text-xs truncate max-w-[150px]">{c.message}</span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(c.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Attendance</CardTitle>
            <i className="ri-checkbox-circle-line text-lg text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {myAttendance?.percentage ?? 0}%
            </div>
            <p className="text-xs text-muted-foreground">
              {myAttendance?.present ?? 0} / {myAttendance?.total ?? 0} sessions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Speeches</CardTitle>
            <i className="ri-question-answer-line text-lg text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{speechStats?.total ?? 0}</div>
            <p className="text-xs text-muted-foreground">
              {speechStats?.gsl ?? 0} GSL · {speechStats?.mod ?? 0} MOD
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Speaking Time</CardTitle>
            <i className="ri-timer-line text-lg text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {speechStats ? `${Math.round(speechStats.totalTime / 60)}m` : "0m"}
            </div>
            <p className="text-xs text-muted-foreground">
              {speechStats?.totalTime ?? 0} seconds total
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent Attendance */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            {myAttendance && myAttendance.records.length > 0 ? (
              <div className="space-y-2">
                {myAttendance.records.slice(-5).reverse().map((r, i) => (
                  <div
                    key={`${r.sessionName}-${r.sessionDate}-${r.timestamp}`}
                    className="flex items-center justify-between rounded-lg border p-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium">{r.sessionName}</p>
                      <p className="text-xs text-muted-foreground">{r.sessionDate}</p>
                    </div>
                    <Badge
                      variant={
                        r.status === "present" || r.status === "present_and_voting"
                          ? "default"
                          : "destructive"
                      }
                    >
                      {r.status === "present_and_voting"
                        ? "Present & Voting"
                        : r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No attendance records yet
              </p>
            )}
          </CardContent>
        </Card>

        {/* Announcements */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Announcements</CardTitle>
          </CardHeader>
          <CardContent>
            {recentAnnouncements.length > 0 ? (
              <div className="space-y-3">
                {recentAnnouncements.map((a) => (
                  <div key={a._id} className="rounded-lg border p-3">
                    <p className="text-sm font-medium">{a.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{a.content}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No announcements yet
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
