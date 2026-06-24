"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useToken, useAuth } from "@/hooks/use-auth"
import { toast } from "sonner"
import { useEffect, useRef } from "react"

export function AnnouncementToaster() {
  const token = useToken()
  const { user } = useAuth()
  const announcements = useQuery(
    api.announcements.list,
    token ? { token } : "skip",
  )
  const seenRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (!announcements || !user) return

    // Get the latest announcement we haven't seen
    for (const a of announcements) {
      if (!seenRef.current.has(a._id)) {
        seenRef.current.add(a._id)

        const targetLabel =
          a.target === "all"
            ? "📢 To Everyone"
            : a.target === "chairs"
              ? "📢 To Chairs"
              : "📢 To Committee"

        // Show after a small delay so the page loads first
        setTimeout(() => {
          toast(targetLabel, {
            description: (
              <div>
                <p className="font-medium">{a.title}</p>
                <p className="text-sm text-muted-foreground">{a.content}</p>
              </div>
            ),
            duration: 8000,
          })
        }, 2000)
      }
    }
  }, [announcements, user])

  return null
}
