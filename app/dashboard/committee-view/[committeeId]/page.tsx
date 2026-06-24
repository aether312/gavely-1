"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { useParams } from "next/navigation"

export default function CommitteeDashboardPage() {
  const token = useToken()
  const params = useParams()
  const committeeId = params.committeeId as string

  const committee = useQuery(
    api.committees.getById,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const delegates = useQuery(
    api.delegates.list,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const committeeAnalytics = useQuery(
    api.analytics.getCommitteeAnalytics,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const attendanceSummary = useQuery(
    api.attendance.getCommitteeAttendanceSummary,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )

  if (!committee) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <i className="ri-loader-2-line animate-spin mr-2" />
          Loading committee...
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/committees"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <i className="ri-arrow-left-line mr-1" />
              Committees
            </Link>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            {committee.shortName}
          </h1>
          <p className="text-sm text-muted-foreground">{committee.name}</p>
        </div>
        <div className="flex items-center gap-2">
          {committee.isCrisis && (
            <Badge variant="outline" className="text-amber-600">
              <i className="ri-flashlight-line mr-1" />
              Crisis Committee
            </Badge>
          )}
          {committee.isActive ? (
            <Badge variant="default">Active</Badge>
          ) : (
            <Badge variant="secondary">Inactive</Badge>
          )}
        </div>
      </div>

      {/* Chair & Room Info */}
      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        {committee.chair && (
          <div className="flex items-center gap-1.5">
            <i className="ri-user-line" />
            Chair: {committee.chair.name}
          </div>
        )}
        {committee.viceChair && (
          <div className="flex items-center gap-1.5">
            <i className="ri-user-line" />
            Vice Chair: {committee.viceChair.name}
          </div>
        )}
        {committee.room && (
          <div className="flex items-center gap-1.5">
            <i className="ri-map-pin-line" />
            {committee.room}
          </div>
        )}
      </div>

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
                {attendanceSummary.slice(0, 5).map((d: any) => (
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

        {/* Committee Tools */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Committee Tools</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Link href={`/dashboard/scoring?committeeId=${committeeId}`}>
                <Button variant="outline" className="w-full justify-start">
                  <i className="ri-star-line mr-2" />
                  Scoring & Rankings
                </Button>
              </Link>
              <Link href={`/dashboard/notes?committeeId=${committeeId}`}>
                <Button variant="outline" className="w-full justify-start">
                  <i className="ri-file-edit-line mr-2" />
                  Chair Notes
                </Button>
              </Link>
              <Link href={`/dashboard/attendance?committeeId=${committeeId}`}>
                <Button variant="outline" className="w-full justify-start">
                  <i className="ri-checkbox-circle-line mr-2" />
                  Attendance
                </Button>
              </Link>
              <Link href={`/dashboard/speeches?committeeId=${committeeId}`}>
                <Button variant="outline" className="w-full justify-start">
                  <i className="ri-question-answer-line mr-2" />
                  Speeches
                </Button>
              </Link>
              <Link href={`/dashboard/motions?committeeId=${committeeId}`}>
                <Button variant="outline" className="w-full justify-start">
                  <i className="ri-scales-line mr-2" />
                  Motions
                </Button>
              </Link>
              <Link href={`/dashboard/timer?committeeId=${committeeId}`}>
                <Button variant="outline" className="w-full justify-start">
                  <i className="ri-timer-line mr-2" />
                  Timer
                </Button>
              </Link>
              <Link href={`/dashboard/delegates?committeeId=${committeeId}`}>
                <Button variant="outline" className="w-full justify-start">
                  <i className="ri-team-line mr-2" />
                  View Delegates
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delegate Activity */}
      {committeeAnalytics && committeeAnalytics.delegateActivity.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Delegate Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-left text-sm text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Country</th>
                    <th className="px-4 py-3 font-medium text-center">Speeches</th>
                    <th className="px-4 py-3 font-medium text-center">Speaking Time</th>
                  </tr>
                </thead>
                <tbody>
                  {committeeAnalytics.delegateActivity.slice(0, 10).map((d: any) => (
                    <tr key={d.countryCode} className="border-b text-sm last:border-0 hover:bg-muted/50">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <span className={`fi fi-${d.countryCode} h-4 w-6 rounded-sm`} />
                          <span className="font-medium">{d.country}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-center">{d.speeches}</td>
                      <td className="px-4 py-2.5 text-center font-mono text-sm">{d.totalTime}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
