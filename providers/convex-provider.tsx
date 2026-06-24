"use client"

import { ConvexProvider as ConvexReactProvider } from "convex/react"
import { ReactNode } from "react"
import { convexClient } from "@/lib/convex"

export function ConvexProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexReactProvider client={convexClient}>
      {children}
    </ConvexReactProvider>
  )
}
