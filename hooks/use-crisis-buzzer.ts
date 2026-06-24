"use client"

import { useEffect, useRef, useCallback } from "react"
import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useAuth, useToken } from "./use-auth"

/**
 * Hook that monitors crisis buzzers for the user's committee and plays
 * an audible alert when a new buzzer event arrives. Also provides
 * acknowledge functionality.
 */
export function useCrisisBuzzer() {
  const token = useToken()
  const { user } = useAuth()
  const lastBuzzerCount = useRef(0)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const isEB =
    user?.role === "chair" ||
    user?.role === "vice_chair" ||
    user?.role === "secretariat" ||
    user?.role === "super_admin"

  const isCrisisCommittee = user?.committee?.isCrisis === true
  const committeeId = user?.committee?._id

  const buzzers = useQuery(
    api.crisis.getBuzzersForCommittee,
    token && isEB && committeeId && isCrisisCommittee
      ? { token, committeeId: committeeId as any, unacknowledgedOnly: true }
      : "skip",
  )

  const acknowledgeBuzzer = useMutation(api.crisis.acknowledgeBuzzer)

  // Play buzzer sound
  const playBuzzer = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext ||
          (window as any).webkitAudioContext)()
      }
      const ctx = audioCtxRef.current

      // Create oscillator for a buzzer/beep sound
      const oscillator = ctx.createOscillator()
      const gainNode = ctx.createGain()

      oscillator.connect(gainNode)
      gainNode.connect(ctx.destination)

      // Harsh square wave for buzzer feel
      oscillator.type = "square"
      oscillator.frequency.setValueAtTime(880, ctx.currentTime) // A5
      oscillator.frequency.setValueAtTime(660, ctx.currentTime + 0.15) // Eb6
      oscillator.frequency.setValueAtTime(880, ctx.currentTime + 0.3)

      // Rapid pulsing
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime)
      gainNode.gain.setValueAtTime(0, ctx.currentTime + 0.1)
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime + 0.15)
      gainNode.gain.setValueAtTime(0, ctx.currentTime + 0.25)
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime + 0.3)
      gainNode.gain.setValueAtTime(0, ctx.currentTime + 0.45)

      oscillator.start(ctx.currentTime)
      oscillator.stop(ctx.currentTime + 0.5)
    } catch {
      // Audio not available — silently skip
    }
  }, [])

  // Detect new buzzers and play sound
  useEffect(() => {
    if (!buzzers) return

    if (buzzers.length > lastBuzzerCount.current) {
      playBuzzer()
    }
    lastBuzzerCount.current = buzzers.length
  }, [buzzers, playBuzzer])

  async function acknowledge(buzzerId: string) {
    if (!token) return
    try {
      await acknowledgeBuzzer({ token, buzzerId: buzzerId as any })
    } catch {
      // silently fail
    }
  }

  return {
    buzzers: buzzers ?? [],
    acknowledge,
    isEnabled: isEB && isCrisisCommittee,
  }
}
