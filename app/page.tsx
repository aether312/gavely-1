import type { Metadata } from "next"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: "MISMUN Conference Portal",
  description: "Access the Meru International School Model United Nations conference management portal.",
}

export default function Home() {
  redirect("/login")
}
