"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useEffect } from "react"

export default function SecretariatDashboard() {
  useEffect(() => {
    document.title = "Secretariat Dashboard | MISMUN"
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
          <h1 className="text-2xl font-bold tracking-tight">Secretariat Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Monitor all committees and delegates
          </p>
        </div>
        <Button variant="outline" size="sm" render={<Link href="/dashboard/announcements" />}>
            <i className="ri-megaphone-line mr-1" />
            Send Announcement
        </Button>
      </div>

      {!overview ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <i className="ri-loader-2-line animate-spin mr-2" />
          Loading...
        </div>
      ) : (
        <>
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
                <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
                <i className="ri-checkbox-circle-line text-lg text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overview.attendanceRate}%</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                <i className="ri-calendar-line text-lg text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overview.activeSessions}</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Committee Breakdown</CardTitle>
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
                          {c.attendanceRate}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/committees" />}>
                      <i className="ri-group-line mr-2" />
                      View All Committees
                  </Button>
                  <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/delegates" />}>
                      <i className="ri-team-line mr-2" />
                      Manage Delegates
                  </Button>
                  <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/announcements" />}>
                      <i className="ri-megaphone-line mr-2" />
                      Send Announcement
                  </Button>
                  <Button variant="outline" className="w-full justify-start" render={<Link href="/dashboard/analytics" />}>
                      <i className="ri-bar-chart-line mr-2" />
                      View Analytics
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
