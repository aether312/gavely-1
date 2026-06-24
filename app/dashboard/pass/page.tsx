"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useEffect, useState } from "react"
import QRCode from "qrcode"

export default function DigitalPassPage() {
  const token = useToken()
  const myDelegate = useQuery(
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
  const qrData = myDelegate
    ? `MISMUN:ATTENDANCE:${myDelegate.uniqueId}:${myDelegate._id}`
    : ""
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("")

  useEffect(() => {
    if (!qrData) return

    let cancelled = false

    QRCode.toDataURL(qrData, {
      errorCorrectionLevel: "M",
      margin: 2,
      scale: 8,
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
    }).then((url) => {
      if (!cancelled) setQrCodeUrl(url)
    })

    return () => {
      cancelled = true
    }
  }, [qrData])

  if (!myDelegate) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Digital Pass</h1>
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Loading your delegate pass...
          </CardContent>
        </Card>
      </div>
    )
  }

  const speechStats = mySpeeches
    ? {
        total: mySpeeches.length,
        gsl: mySpeeches.filter((s) => s.speechType === "gsl").length,
        mod: mySpeeches.filter((s) => s.speechType === "moderated_caucus").length,
        totalTime: mySpeeches.reduce((sum, s) => sum + s.duration, 0),
      }
    : null


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Digital Delegate Pass</h1>
        <p className="text-sm text-muted-foreground">
          Your official conference identification
        </p>
      </div>

      {/* Pass Card */}
      <div className="mx-auto max-w-md">
        <Card className="overflow-hidden border-2">
          {/* Header stripe */}
          <div className="bg-primary px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-primary-foreground/70">
                  MISMUN 2026
                </p>
                <p className="text-lg font-bold text-primary-foreground">
                  Delegate Pass
                </p>
              </div>
              <Badge variant="secondary" className="bg-white/20 text-primary-foreground">
                {myDelegate.committeeName}
              </Badge>
            </div>
          </div>

          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              {/* Country Flag */}
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-muted">
                <span className={`fi fi-${myDelegate.countryCode} h-12 w-16 rounded-lg`} />
              </div>

              {/* Info */}
              <div className="flex-1">
                <h2 className="text-xl font-bold">{myDelegate.name}</h2>
                <p className="text-lg text-muted-foreground">{myDelegate.country}</p>
                <div className="mt-3 space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <i className="ri-group-line text-xs" />
                    {myDelegate.committeeName || myDelegate.committee}
                  </div>
                  <div className="flex items-center gap-2">
                    <i className="ri-passport-line text-xs" />
                    ID: {myDelegate.uniqueId}
                  </div>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="my-6 border-t border-dashed" />

            {/* QR Code Section */}
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-[168px] w-[168px] items-center justify-center rounded-xl bg-white p-3">
                {qrCodeUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrCodeUrl}
                    alt={`Attendance QR code for ${myDelegate.name}`}
                    className="h-36 w-36"
                  />
                ) : (
                  <div className="text-xs text-muted-foreground">Generating QR…</div>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Present this QR code for check-in
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{myAttendance?.percentage ?? 0}%</div>
            <p className="text-xs text-muted-foreground">
              {myAttendance?.present ?? 0} / {myAttendance?.total ?? 0} sessions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">GSL Speeches</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{speechStats?.gsl ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">MOD Speeches</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{speechStats?.mod ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Speaking Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {speechStats ? `${Math.round(speechStats.totalTime / 60)}m` : "0m"}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
