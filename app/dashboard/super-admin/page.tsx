"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useEffect } from "react"

export default function SuperAdminDashboard() {
  useEffect(() => {
    document.title = "Super Admin Dashboard | MISMUN"
  }, [])

  const token = useToken()
  const overview = useQuery(
    api.analytics.getSecretariatOverview,
    token ? { token } : "skip",
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Super Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Conference-wide control and management
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" render={<Link href="/dashboard/committees" />}>
              <i className="ri-group-line mr-1" />
              Committees
          </Button>
          <Button variant="outline" size="sm" render={<Link href="/dashboard/users" />}>
              <i className="ri-user-settings-line mr-1" />
              Users
          </Button>
        </div>
      </div>

      {!overview ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <i className="ri-loader-2-line animate-spin mr-2" />
          Loading...
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Total Delegates</CardTitle>
                <i className="ri-team-line text-lg text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overview.totalDelegates}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Active Committees</CardTitle>
                <i className="ri-group-line text-lg text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overview.activeCommittees}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Total Speeches</CardTitle>
                <i className="ri-question-answer-line text-lg text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overview.totalSpeeches}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
                <i className="ri-checkbox-circle-line text-lg text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overview.attendanceRate}%</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Committee Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Committees Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {overview.committeeBreakdown.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div>
                        <p className="font-medium">{c.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.delegateCount} delegates
                        </p>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-muted-foreground">
                          {c.speechCount} speeches
                        </span>
                        <span
                          className={
                            c.attendanceRate >= 80
                              ? "text-emerald-600"
                              : c.attendanceRate >= 60
                                ? "text-amber-600"
                                : "text-red-600"
                          }
                        >
                          {c.attendanceRate}% attendance
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Top Delegates */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Most Active Delegates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {overview.topDelegates.slice(0, 5).map((d, i) => (
                    <div
                      key={`${d.countryCode}-${d.committee}`}
                      className="flex items-center gap-3 rounded-lg border p-3"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {i + 1}
                      </span>
                      <span className={`fi fi-${d.countryCode} h-4 w-6 rounded-sm`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{d.country}</p>
                        <p className="text-xs text-muted-foreground">{d.committee}</p>
                      </div>
                      <span className="text-sm font-medium">{d.speeches} speeches</span>
                    </div>
                  ))}
                  {overview.topDelegates.length === 0 && (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      No speeches recorded yet
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
