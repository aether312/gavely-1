"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default function MySpeechesPage() {
  const token = useToken()
  const mySpeeches = useQuery(
    api.speeches.getMySpeeches,
    token ? { token } : "skip",
  )

  const stats = mySpeeches
    ? {
        total: mySpeeches.length,
        gsl: mySpeeches.filter((s) => s.speechType === "gsl").length,
        mod: mySpeeches.filter((s) => s.speechType === "moderated_caucus").length,
        agenda: mySpeeches.filter((s) => s.speechType === "agenda_setting").length,
        eov: mySpeeches.filter((s) => s.speechType === "explanation_of_vote").length,
        other: mySpeeches.filter((s) => s.speechType === "other").length,
        totalTime: mySpeeches.reduce((sum, s) => sum + s.duration, 0),
      }
    : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Speeches</h1>
        <p className="text-sm text-muted-foreground">
          View your speech history and statistics
        </p>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Speeches</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">GSL</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.gsl}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Moderated Caucus</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.mod}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Time</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {Math.round(stats.totalTime / 60)}m {stats.totalTime % 60}s
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Speech History</CardTitle>
        </CardHeader>
        <CardContent>
          {mySpeeches && mySpeeches.length > 0 ? (
            <div className="space-y-2">
              {mySpeeches.map((s) => (
                <div
                  key={s._id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="capitalize">
                      {s.speechType.replace("_", " ")}
                    </Badge>
                    <div>
                      <p className="text-sm font-medium">{s.committeeName}</p>
                      <p className="text-xs text-muted-foreground">{s.sessionName}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm">{s.duration}s</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(s.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-muted-foreground">
              No speeches recorded yet
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
