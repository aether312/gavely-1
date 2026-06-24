"use client"

import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import { useState, useEffect, useRef } from "react"
import { useSearchParams } from "next/navigation"

const formatTime = (s: number) => {
  const mins = Math.floor(Math.abs(s) / 60)
  const secs = Math.abs(s) % 60
  return `${mins}:${secs.toString().padStart(2, "0")}`
}

const PRESETS: Record<string, { label: string; duration: number }[]> = {
  gsl: [
    { label: "60s", duration: 60 },
    { label: "90s", duration: 90 },
    { label: "120s", duration: 120 },
  ],
  moderated_caucus: [
    { label: "30s", duration: 30 },
    { label: "45s", duration: 45 },
    { label: "60s", duration: 60 },
  ],
  custom: [
    { label: "Custom", duration: 60 },
  ],
}

const SPEECH_TYPES_MAP: Record<string, string> = {
  gsl: "gsl",
  moderated_caucus: "moderated_caucus",
  custom: "other",
}

export default function TimerPage() {
  const token = useToken()
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const isAdmin = user?.role === "super_admin" || user?.role === "secretariat"
  // Allow super_admin/secretariat to override committee via search param
  const committeeId = (isAdmin && searchParams.get("committeeId")) || user?.committee?._id

  const [speechType, setSpeechType] = useState<string>("gsl")
  const [customDuration, setCustomDuration] = useState("60")
  const [selectedSpeaker, setSelectedSpeaker] = useState<string>("")

  const timerState = useQuery(
    api.timers.getState,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )
  const sessions = useQuery(
    api.conferenceSessions.list,
    token ? { token, activeOnly: true } : "skip",
  )
  const delegates = useQuery(
    api.delegates.list,
    token && committeeId ? { token, committeeId: committeeId as any } : "skip",
  )

  const initTimer = useMutation(api.timers.init)
  const startTimer = useMutation(api.timers.start)
  const pauseTimer = useMutation(api.timers.pause)
  const resetTimer = useMutation(api.timers.reset)
  const adjustTimer = useMutation(api.timers.adjustDuration)
  const recordSpeech = useMutation(api.speeches.record)

  const [displayElapsed, setDisplayElapsed] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const [selectedSession, setSelectedSession] = useState<string>("")
  const [speechSaved, setSpeechSaved] = useState(false)

  useEffect(() => {
    if (timerState) {
      setDisplayElapsed(timerState.elapsed)
      setSpeechSaved(false)
    }
  }, [timerState?.elapsed, timerState?._id])

  useEffect(() => {
    if (timerState?.isRunning && timerState?.startedAt) {
      const startTime = timerState.startedAt
      intervalRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000) + (timerState?.elapsed || 0)
        setDisplayElapsed(elapsed)
      }, 100)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [timerState?.isRunning, timerState?.startedAt])

  async function handleInit() {
    if (!token || !committeeId) return
    const duration = speechType === "custom" ? parseInt(customDuration) : PRESETS[speechType]?.[0]?.duration ?? 60
    try {
      await initTimer({
        token,
        committeeId: committeeId as any,
        speechType: speechType as "gsl" | "moderated_caucus" | "custom",
        duration,
      })
      toast.success("Timer set")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function handleStart() {
    if (!token || !committeeId) return
    try {
      await startTimer({
        token,
        committeeId: committeeId as any,
        speakerId: selectedSpeaker ? (selectedSpeaker as any) : undefined,
      })
      setSpeechSaved(false)
      toast.success("Timer started")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function handlePause() {
    if (!token || !committeeId) return
    try {
      await pauseTimer({
        token,
        committeeId: committeeId as any,
        elapsed: displayElapsed,
      })
      toast.success("Timer paused")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function handleReset() {
    if (!token || !committeeId) return
    try {
      await resetTimer({ token, committeeId: committeeId as any })
      setDisplayElapsed(0)
      setSpeechSaved(false)
      toast.success("Timer reset")
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function handleAdjust(seconds: number) {
    if (!token || !committeeId || !timerState) return
    const newDuration = Math.max(10, timerState.duration + seconds)
    try {
      await adjustTimer({
        token,
        committeeId: committeeId as any,
        duration: newDuration,
      })
      toast.success(`Time limit ${seconds > 0 ? "+" : ""}${seconds}s`)
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  async function handleEndSpeech() {
    if (!token || !committeeId) {
      toast.error("No committee assigned.")
      return
    }
    if (!timerState || !timerState.speakerId) {
      toast.error("No speaker selected. Please select a speaker first.")
      return
    }
    if (!selectedSession) {
      toast.error("Please select a conference session first.")
      return
    }
    if (speechSaved) {
      toast.error("Speech already recorded. Reset timer for a new speech.")
      return
    }

    try {
      // Determine speech type from timer
      const st = timerState.speechType === "custom" ? "other" : timerState.speechType

      await recordSpeech({
        token,
        delegateId: timerState.speakerId as any,
        committeeId: committeeId as any,
        sessionId: selectedSession as any,
        speechType: st as any,
        duration: displayElapsed,
      })

      setSpeechSaved(true)
      await handlePause()
      toast.success(
        `Speech recorded: ${delegates?.find((d: any) => d._id === timerState.speakerId)?.country ?? "Speaker"} — ${displayElapsed}s`,
      )
    } catch (err: any) {
      toast.error(err.message || "Failed to record speech.")
    }
  }

  const duration = timerState?.duration || 60
  const remaining = Math.max(0, duration - displayElapsed)
  const progress = duration > 0 ? (displayElapsed / duration) * 100 : 0
  const isOvertime = displayElapsed > duration
  const isLimitReached = !timerState?.isRunning && displayElapsed >= duration && displayElapsed > 0


  const currentSpeaker = timerState?.speakerId
    ? delegates?.find((d: any) => d._id === timerState.speakerId)
    : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Committee Timer</h1>
        <p className="text-sm text-muted-foreground">
          Manage speaking time and auto-record speeches
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Timer Display */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Timer</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className="relative mx-auto mb-4 flex h-48 w-48 items-center justify-center sm:h-56 sm:w-56">
              <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke="currentColor"
                  className="text-muted/30"
                  strokeWidth="4"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  fill="none"
                  stroke={isOvertime ? "oklch(0.577 0.245 27.325)" : "currentColor"}
                  className={isOvertime ? "text-destructive" : "text-primary"}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 45}`}
                  strokeDashoffset={`${2 * Math.PI * 45 * (1 - Math.min(progress / 100, 1))}`}
                  style={{ transition: "stroke-dashoffset 0.3s ease" }}
                />
              </svg>
              <div className="text-center">
                <div className={`text-4xl font-bold tabular-nums sm:text-5xl ${isOvertime ? "text-destructive" : ""}`}>
                  {isOvertime ? "+" : ""}{formatTime(isOvertime ? displayElapsed - duration : remaining)}
                </div>
                <div className="mt-1 text-xs text-muted-foreground capitalize sm:text-sm">
                  {timerState?.speechType?.replace("_", " ") ?? "Not set"}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {duration}s limit
                </div>
              </div>
            </div>

            {/* Adjust duration buttons */}
            {timerState && (
              <div className="mb-3 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  size="icon-xs"
                  onClick={() => handleAdjust(-15)}
                  disabled={timerState.duration <= 15}
                  title="Subtract 15s"
                >
                  -15
                </Button>
                <Button
                  variant="outline"
                  size="icon-xs"
                  onClick={() => handleAdjust(-5)}
                  disabled={timerState.duration <= 10}
                  title="Subtract 5s"
                >
                  -5
                </Button>
                <span className="mx-2 text-sm font-medium tabular-nums">
                  {timerState.duration}s
                </span>
                <Button
                  variant="outline"
                  size="icon-xs"
                  onClick={() => handleAdjust(5)}
                  title="Add 5s"
                >
                  +5
                </Button>
                <Button
                  variant="outline"
                  size="icon-xs"
                  onClick={() => handleAdjust(15)}
                  title="Add 15s"
                >
                  +15
                </Button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              {!timerState?.isRunning ? (
                <Button
                  onClick={handleStart}
                  disabled={!timerState || timerState.duration === 0}
                  className="min-w-[100px]"
                >
                  <i className="ri-play-line mr-1.5" />
                  Start
                </Button>
              ) : (
                <Button onClick={handlePause} variant="secondary" className="min-w-[100px]">
                  <i className="ri-pause-line mr-1.5" />
                  Pause
                </Button>
              )}
              <Button onClick={handleReset} variant="outline" disabled={!timerState}>
                <i className="ri-restart-line mr-1.5" />
                Reset
              </Button>
              {displayElapsed > 0 && !timerState?.isRunning && (
                <Button
                  onClick={handleEndSpeech}
                  variant="default"
                  className="min-w-[120px] bg-emerald-600 hover:bg-emerald-700"
                  disabled={!selectedSession || speechSaved}
                >
                  <i className="ri-check-double-line mr-1.5" />
                  {speechSaved ? "Saved ✓" : "End Speech"}
                </Button>
              )}
            </div>

            {/* Overtime indicator */}
            {isOvertime && timerState?.isRunning && (
              <div className="mt-3 animate-pulse text-sm font-medium text-destructive">
                ⚠ Overtime! {formatTime(displayElapsed - duration)} over
              </div>
            )}

            {/* Auto-save hint */}
            {isLimitReached && !speechSaved && (
              <div className="mt-3 text-sm text-amber-600">
                Time limit reached. Click &quot;End Speech&quot; to record this speech.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Controls */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Speech Type */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Speech Type</p>
              <div className="flex gap-2">
                {["gsl", "moderated_caucus", "custom"].map((type) => (
                  <Button
                    key={type}
                    variant={speechType === type ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSpeechType(type)}
                    className="flex-1 capitalize"
                  >
                    {type.replace("_", " ")}
                  </Button>
                ))}
              </div>
            </div>

            {/* Presets */}
            {speechType !== "custom" && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Presets</p>
                <div className="flex gap-2">
                  {PRESETS[speechType]?.map((preset) => (
                    <Button
                      key={preset.duration}
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCustomDuration(preset.duration.toString())
                        handleInit()
                      }}
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {speechType === "custom" && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Custom Duration</p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={customDuration}
                    onChange={(e) => setCustomDuration(e.target.value)}
                    className="h-9 w-24 rounded-xl border bg-background px-3 text-sm"
                    min="1"
                    max="600"
                  />
                  <Button size="sm" onClick={handleInit}>
                    Set
                  </Button>
                </div>
              </div>
            )}

            {/* Session selector for speech recording */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Conference Session *</p>
              <Select value={selectedSession} onValueChange={(v) => setSelectedSession(v ?? "")}>
                <SelectTrigger>
                  <SelectValue>
                    {selectedSession && sessions
                      ? (() => {
                          const s = sessions.find((s: any) => s._id === selectedSession)
                          return s ? `${s.name} (${s.date})` : null
                        })()
                      : null}
                    {!selectedSession && <span className="text-muted-foreground">Select session (required)</span>}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {sessions?.map((s: any) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name} ({s.date})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Speaker */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Speaker</p>
              <Select value={selectedSpeaker} onValueChange={(v) => setSelectedSpeaker(v ?? "")}>
                <SelectTrigger>
                  <SelectValue>
                    {selectedSpeaker && delegates
                      ? (() => {
                          const d = delegates.find((d: any) => d._id === selectedSpeaker)
                          return d ? d.country : null
                        })()
                      : null}
                    {!selectedSpeaker && <span className="text-muted-foreground">Select speaker...</span>}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {delegates?.map((d: any) => (
                    <SelectItem key={d._id} value={d._id}>
                      {d.country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Current Speaker Display */}
            {currentSpeaker && (
              <div className="rounded-xl border bg-muted/50 p-3">
                <p className="text-xs text-muted-foreground">Current Speaker</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className={`fi fi-${currentSpeaker.countryCode} h-4 w-6 rounded-sm`} />
                  <span className="font-medium">{currentSpeaker.country}</span>
                </div>
              </div>
            )}

            {/* Quick Start */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Quick Start</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "GSL 60s", type: "gsl" as const, dur: 60 },
                  { label: "GSL 90s", type: "gsl" as const, dur: 90 },
                  { label: "MOD 30s", type: "moderated_caucus" as const, dur: 30 },
                  { label: "MOD 45s", type: "moderated_caucus" as const, dur: 45 },
                ].map((q) => (
                  <Button
                    key={q.label}
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await initTimer({
                        token: token!,
                        committeeId: committeeId as any,
                        speechType: q.type,
                        duration: q.dur,
                      })
                      await startTimer({
                        token: token!,
                        committeeId: committeeId as any,
                        speakerId: selectedSpeaker ? (selectedSpeaker as any) : undefined,
                      })
                    }}
                  >
                    {q.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
