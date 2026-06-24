"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}m ${secs}s`
}

export default function AnalyticsPage() {
  const token = useToken()
  const overview = useQuery(
    api.analytics.getSecretariatOverview,
    token ? { token } : "skip",
  )


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Conference-wide statistics and insights
        </p>
      </div>

      {!overview ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <i className="ri-loader-2-line animate-spin mr-2" />
          Loading...
        </div>
      ) : (
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="committees">Committees</TabsTrigger>
            <TabsTrigger value="delegates">Top Delegates</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4 pt-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Speeches</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{overview.totalSpeeches}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Speaking Time</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {formatTime(overview.totalSpeakingTime)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{overview.attendanceRate}%</div>
                  <p className="text-xs text-muted-foreground">
                    {overview.presentCount} / {overview.totalAttendanceRecords} marks
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{overview.activeSessions}</div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="committees" className="space-y-4 pt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {overview.committeeBreakdown.map((c) => (
                <Card key={c.id}>
                  <CardHeader>
                    <CardTitle className="text-lg">{c.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold">{c.delegateCount}</p>
                        <p className="text-xs text-muted-foreground">Delegates</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{c.speechCount}</p>
                        <p className="text-xs text-muted-foreground">Speeches</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold">{c.attendanceRate}%</p>
                        <p className="text-xs text-muted-foreground">Attendance</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="delegates" className="space-y-4 pt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Most Active Delegates</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {overview.topDelegates.map((d, i) => (
                    <div
                      key={`${d.countryCode}-${d.committee}`}
                      className="flex items-center gap-3 rounded-lg border p-3"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                        {i + 1}
                      </span>
                      <span className={`fi fi-${d.countryCode} h-5 w-7 rounded-sm`} />
                      <div className="flex-1">
                        <p className="font-medium">{d.country}</p>
                        <p className="text-xs text-muted-foreground">{d.committee}</p>
                      </div>
                      <span className="text-sm font-medium">{d.speeches} speeches</span>
                    </div>
                  ))}
                  {overview.topDelegates.length === 0 && (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      No speeches recorded yet
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
