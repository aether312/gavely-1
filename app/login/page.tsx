import type { Metadata } from "next"
import LoginClient from "./login-client"

export const metadata: Metadata = {
  title: "Sign in | MISMUN",
  description: "Sign in to the Meru International School Model United Nations conference portal.",
}

export default function LoginPage() {
  return <LoginClient />
}
