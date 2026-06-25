"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
import { useCrisisBuzzer } from "@/hooks/use-crisis-buzzer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function ChairDashboard() {
  useEffect(() => {
    document.title = "Chair Dashboard | MISMUN"
  }, [])

  const token = useToken()
  const { user } = useAuth()

  const committeeId = user?.committee?._id
  const attendanceSummary = useQuery(
    api.attendance.getCommitteeAttendanceSummary,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const timer = useQuery(
    api.timers.getState,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const committeeAnalytics = useQuery(
    api.analytics.getCommitteeAnalytics,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const delegates = useQuery(
    api.delegates.list,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )

  const { buzzers, acknowledge, isEnabled } = useCrisisBuzzer()

  if (!user?.committee) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Chair Dashboard</h1>
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            You are not assigned to any committee yet.
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {user.committee.shortName}
          </h1>
          <p className="text-sm text-muted-foreground">{user.committee.name}</p>
        </div>
        <div className="flex items-center gap-2">
          {user.committee.isCrisis && (
            <Badge variant="outline" className="text-amber-600">
              <i className="ri-flashlight-line mr-1" />
              Crisis Committee
            </Badge>
          )}
        </div>
      </div>

      {/* Crisis Buzzer Alerts */}
      {isEnabled && buzzers.length > 0 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-destructive">
              <i className="ri-flashlight-fill animate-pulse" />
              Crisis Alerts ({buzzers.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {buzzers.map((b: any) => (
              <div
                key={b._id}
                className="flex items-start justify-between gap-3 rounded-lg border border-destructive/20 bg-background p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="whitespace-nowrap text-xs">
                      {b.type.replace(/_/g, " ")}
                    </Badge>
                    <p className="truncate text-sm font-medium">{b.title}</p>
                  </div>
                  {b.message && (
                    <p className="mt-1 truncate text-xs text-muted-foreground">{b.message}</p>
                  )}
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {new Date(b.triggeredAt).toLocaleTimeString()}
                  </p>
                </div>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => acknowledge(b._id)}
                  className="shrink-0 text-muted-foreground"
                >
                  <i className="ri-check-line" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Delegates</CardTitle>
            <i className="ri-team-line text-lg text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{delegates?.length ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Speeches</CardTitle>
            <i className="ri-question-answer-line text-lg text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{committeeAnalytics?.totalSpeeches ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Motions</CardTitle>
            <i className="ri-scales-line text-lg text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{committeeAnalytics?.totalMotions ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Speaking Time</CardTitle>
            <i className="ri-timer-line text-lg text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {committeeAnalytics
                ? `${Math.round(committeeAnalytics.totalSpeakingTime / 60)}m`
                : "0m"}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Attendance Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Attendance Overview</CardTitle>
          </CardHeader>
          <CardContent>
            {attendanceSummary && attendanceSummary.length > 0 ? (
              <div className="space-y-2">
                {attendanceSummary.slice(0, 5).map((d) => (
                  <div
                    key={d.delegateId}
                    className="flex items-center justify-between rounded-lg border p-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`fi fi-${d.countryCode} h-4 w-6 rounded-sm`} />
                      <span className="text-sm font-medium">{d.country}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">
                        {d.present}/{d.total}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          d.percentage >= 80
                            ? "text-emerald-600"
                            : d.percentage >= 60
                              ? "text-amber-600"
                              : "text-red-600"
                        }`}
                      >
                        {d.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No attendance data yet
              </p>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Committee Tools</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/attendance" />}>
                  <i className="ri-checkbox-circle-line mr-2" />
                  Mark Attendance
              </Button>
              <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/timer" />}>
                  <i className="ri-timer-line mr-2" />
                  Committee Timer
              </Button>
              <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/speeches" />}>
                  <i className="ri-question-answer-line mr-2" />
                  Track Speeches
              </Button>
              <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/motions" />}>
                  <i className="ri-scales-line mr-2" />
                  Track Motions
              </Button>
              <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/scoring" />}>
                  <i className="ri-star-line mr-2" />
                  Scoring & Rankings
              </Button>
              <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/notes" />}>
                  <i className="ri-file-edit-line mr-2" />
                  Chair Notes
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timer Status */}
      {timer && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Active Timer</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-3 w-3 rounded-full ${timer.isRunning ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground"}`}
                />
                <div>
                  <p className="font-medium capitalize">{timer.speechType}</p>
                  <p className="text-sm text-muted-foreground">
                    {timer.duration}s total · {timer.elapsed}s elapsed
                  </p>
                </div>
              </div>
              <Button size="sm" render={<Link href="/dashboard/timer" />}>
                  {timer.isRunning ? "View Timer" : "Configure"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
