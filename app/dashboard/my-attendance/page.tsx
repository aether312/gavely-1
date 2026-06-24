"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default function MyAttendancePage() {
  const token = useToken()
  const myAttendance = useQuery(
    api.attendance.getMyAttendance,
    token ? { token } : "skip",
  )

  if (!myAttendance) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">My Attendance</h1>
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Loading...
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Attendance</h1>
        <p className="text-sm text-muted-foreground">
          View your session attendance record
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-600">{myAttendance.present}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{myAttendance.absent}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{myAttendance.percentage}%</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Session Records</CardTitle>
        </CardHeader>
        <CardContent>
          {myAttendance.records.length > 0 ? (
            <div className="space-y-2">
              {myAttendance.records
                .slice()
                .reverse()
                .map((r, i) => (
                  <div
                    key={`${r.sessionName}-${r.sessionDate}-${r.timestamp}`}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div>
                      <p className="font-medium">{r.sessionName}</p>
                      <p className="text-sm text-muted-foreground">{r.sessionDate}</p>
                    </div>
                    <div className="flex items-center gap-3">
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
                      <span className="text-xs capitalize text-muted-foreground">
                        via {r.method.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <p className="py-6 text-center text-muted-foreground">
              No attendance records yet
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
