import type { Metadata } from "next"
import ChangePasswordClient from "./change-password-client"

export const metadata: Metadata = {
  title: "Change password | MISMUN",
  description: "Update your MISMUN account password before entering the conference portal.",
}

export default function ChangePasswordPage() {
  return <ChangePasswordClient />
}
