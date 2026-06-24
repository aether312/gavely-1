"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
import type { Id } from "@/convex/_generated/dataModel"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"

export default function AttendancePage() {
  const token = useToken()
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const isAdmin = user?.role === "super_admin" || user?.role === "secretariat"
  // Allow super_admin/secretariat to override committee via search param
  const committeeId = (isAdmin && searchParams.get("committeeId")) || user?.committee?._id

  const [selectedSession, setSelectedSession] = useState<string>("")
  const [selectedStatus, setSelectedStatus] = useState<string>("present")

  const sessionsData = useQuery(
    api.conferenceSessions.list,
    token ? { token, activeOnly: true } : "skip",
  )
  const delegates = useQuery(
    api.delegates.list,
    token && committeeId
      ? { token, committeeId: committeeId as Id<"committees"> }
      : "skip",
  )
  const markAttendance = useMutation(api.attendance.markAttendance)
  const markAttendanceByQr = useMutation(api.attendance.markAttendanceByQr)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const lastScanRef = useRef<string>("")
  const scannerRunningRef = useRef(false)
  const [scannerActive, setScannerActive] = useState(false)

  // Get attendance records for the selected session
  const sessionAttendance = useQuery(
    api.attendance.getAttendanceBySession,
    token && selectedSession
      ? {
          token,
          sessionId: selectedSession as Id<"conferenceSessions">,
          committeeId: committeeId as Id<"committees"> | undefined,
        }
      : "skip",
  )

  async function handleMark(delegateId: string) {
    if (!token || !selectedSession) {
      toast.error("Please select a session first")
      return
    }
    try {
      await markAttendance({
        token,
        delegateId: delegateId as Id<"delegates">,
        sessionId: selectedSession as Id<"conferenceSessions">,
        status: selectedStatus as "present" | "present_and_voting" | "absent",
        method: "manual",
      })
      toast.success("Attendance marked")
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to mark attendance")
    }
  }

  const handleQrScan = useCallback(async (qrData: string) => {
    if (!token || !selectedSession) {
      toast.error("Please select a session before scanning")
      return
    }

    const normalized = qrData.trim()
    if (!normalized || lastScanRef.current === normalized) return
    lastScanRef.current = normalized

    try {
      const result = await markAttendanceByQr({
        token,
        qrData: normalized,
        sessionId: selectedSession as Id<"conferenceSessions">,
        status: selectedStatus as "present" | "present_and_voting" | "absent",
      })
      toast.success(
        `${result.delegateCountry} — ${result.delegateName} marked ${selectedStatus.replaceAll("_", " ")}`,
      )
      // Reset the scan guard after a short cooldown so the same QR can be scanned
      // for a different delegate or a new attempt
      setTimeout(() => {
        if (lastScanRef.current === normalized) lastScanRef.current = ""
      }, 2500)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to mark attendance")
      setTimeout(() => {
        if (lastScanRef.current === normalized) lastScanRef.current = ""
      }, 1500)
    }
  }, [markAttendanceByQr, selectedSession, selectedStatus, token])

  // ─── Live QR Scanner ────────────────────────────────────────
  useEffect(() => {
    if (!scannerActive) {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      scannerRunningRef.current = false
      return
    }

    let cancelled = false
    let animationFrame = 0

    async function startScanner() {
      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (options: { formats: string[] }) => {
            detect: (source: HTMLVideoElement) => Promise<
              Array<{ rawValue?: string }>
            >
          }
        }
      ).BarcodeDetector

      if (!BarcodeDetectorCtor) {
        toast.error(
          "QR scanning is not supported in this browser. Please use a Chromium-based browser.",
        )
        setScannerActive(false)
        return
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }

        const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] })
        scannerRunningRef.current = true

        const scan = async () => {
          if (cancelled || !videoRef.current || !scannerRunningRef.current) return
          try {
            const codes = await detector.detect(videoRef.current)
            const rawValue = codes?.[0]?.rawValue
            if (rawValue) await handleQrScan(rawValue)
          } catch {
            // keep scanner running; detection can fail between frames
          }
          animationFrame = window.requestAnimationFrame(scan)
        }
        scan()
      } catch (err: unknown) {
        toast.error(
          err instanceof Error
            ? err.message
            : "Unable to access camera. Grant camera permission and try again.",
        )
        setScannerActive(false)
      }
    }

    startScanner()

    return () => {
      cancelled = true
      scannerRunningRef.current = false
      if (animationFrame) window.cancelAnimationFrame(animationFrame)
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [handleQrScan, scannerActive])

  async function handleMarkAll(status: "present" | "absent") {
    if (!token || !selectedSession || !delegates) return
    for (const d of delegates) {
      try {
        await markAttendance({
          token,
          delegateId: d._id,
          sessionId: selectedSession as Id<"conferenceSessions">,
          status,
          method: "roll_call",
        })
      } catch {
        // skip individual errors
      }
    }
    toast.success(`All delegates marked as ${status}`)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Attendance</h1>
        <p className="text-sm text-muted-foreground">
          Mark and track delegate attendance via live QR scanning or roll call
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <p className="text-sm font-medium">Session</p>
          <Select value={selectedSession} onValueChange={(v) => setSelectedSession(v ?? "")}>
            <SelectTrigger className="w-60">
              <SelectValue>
                {selectedSession && sessionsData
                  ? (() => {
                      const s = sessionsData.find((s) => s._id === selectedSession)
                      return s ? `${s.name} (${s.date})` : null
                    })()
                  : null}
                {!selectedSession && (
                  <span className="text-muted-foreground">Select session...</span>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {sessionsData?.map((s) => (
                <SelectItem key={s._id} value={s._id}>
                  {s.name} ({s.date})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">Status</p>
          <Select value={selectedStatus} onValueChange={(v) => setSelectedStatus(v ?? "present")}>
            <SelectTrigger className="w-40">
              <SelectValue>
                {{
                  present: "Present",
                  present_and_voting: "Present & Voting",
                  absent: "Absent",
                }[selectedStatus] ?? (
                  <span className="text-muted-foreground">Status</span>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="present">Present</SelectItem>
              <SelectItem value="present_and_voting">Present & Voting</SelectItem>
              <SelectItem value="absent">Absent</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedSession && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => handleMarkAll("present")}>
            Mark All Present
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleMarkAll("absent")}>
            Mark All Absent
          </Button>
          <Button
            size="sm"
            variant={scannerActive ? "default" : "outline"}
            onClick={() => setScannerActive((active) => !active)}
          >
            <i className={`mr-1.5 ${scannerActive ? "ri-camera-off-line" : "ri-camera-line"}`} />
            {scannerActive ? "Stop Scanner" : "Scan QR with Camera"}
          </Button>
        </div>
      )}

      {scannerActive && selectedSession && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <i className="ri-qr-scan-line" />
              Live QR Scanner
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <video
                ref={videoRef}
                className="aspect-video w-full max-w-md rounded-lg bg-black object-cover shadow-lg"
                muted
                playsInline
              />
              <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-3 text-sm">
                <i className="ri-information-line text-muted-foreground" />
                <span className="text-muted-foreground">
                  Point the camera at a delegate&apos;s pass QR code to mark them as{" "}
                  <strong className="text-foreground">
                    {selectedStatus.replaceAll("_", " ")}
                  </strong>{" "}
                  for the selected session.
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {selectedSession && delegates && (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-left text-sm text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Delegate</th>
                    <th className="px-4 py-3 font-medium">Country</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {delegates.map((d) => {
                    const record = sessionAttendance?.find(
                      (a) => a.delegateId === d._id,
                    )
                    return (
                      <tr
                        key={d._id}
                        className="border-b text-sm last:border-0 hover:bg-muted/50"
                      >
                        <td className="px-4 py-3 font-medium">{d.country}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`fi fi-${d.countryCode} h-4 w-6 rounded-sm`}
                            />
                            <span className="text-muted-foreground">{d.country}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {record ? (
                            <Badge
                              variant={
                                record.status === "present" ||
                                record.status === "present_and_voting"
                                  ? "default"
                                  : "destructive"
                              }
                            >
                              {record.status === "present_and_voting"
                                ? "Present & Voting"
                                : record.status.charAt(0).toUpperCase() +
                                  record.status.slice(1)}
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Not marked</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => handleMark(d._id)}
                          >
                            Mark
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {!selectedSession && (
        <div className="py-10 text-center text-muted-foreground">
          <i className="ri-calendar-line mb-2 block text-3xl opacity-30" />
          Select a session to manage attendance
        </div>
      )}
    </div>
  )
}
