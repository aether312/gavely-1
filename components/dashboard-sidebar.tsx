"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import type { UserRole } from "@/lib/types"

interface NavItem {
  label: string
  href: string
  icon: string
  roles: UserRole[]
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "ri-dashboard-line",
    roles: ["super_admin", "secretariat", "chair", "vice_chair", "delegate"],
  },
  // Super Admin & Secretariat
  {
    label: "Committees",
    href: "/dashboard/committees",
    icon: "ri-group-line",
    roles: ["super_admin", "secretariat"],
  },
  {
    label: "Users",
    href: "/dashboard/users",
    icon: "ri-user-settings-line",
    roles: ["super_admin", "secretariat"],
  },
  {
    label: "Delegates",
    href: "/dashboard/delegates",
    icon: "ri-team-line",
    roles: ["super_admin", "secretariat"],
  },
  {
    label: "Sessions",
    href: "/dashboard/sessions",
    icon: "ri-calendar-line",
    roles: ["super_admin", "secretariat"],
  },
  {
    label: "Announcements",
    href: "/dashboard/announcements",
    icon: "ri-megaphone-line",
    roles: ["super_admin", "secretariat"],
  },
  {
    label: "OC Management",
    href: "/dashboard/oc",
    icon: "ri-group-2-line",
    roles: ["super_admin", "secretariat", "head_oc"],
  },
  {
    label: "OC Dashboard",
    href: "/dashboard/oc",
    icon: "ri-group-2-line",
    roles: ["organizing_committee"],
  },
  {
    label: "OC Calls",
    href: "/dashboard/oc-calls",
    icon: "ri-phone-line",
    roles: ["super_admin", "secretariat", "head_oc", "organizing_committee", "chair", "vice_chair"],
  },
  {
    label: "Analytics",
    href: "/dashboard/analytics",
    icon: "ri-bar-chart-line",
    roles: ["super_admin", "secretariat"],
  },
  // Chair & Vice Chair
  {
    label: "Attendance",
    href: "/dashboard/attendance",
    icon: "ri-checkbox-circle-line",
    roles: ["chair", "vice_chair"],
  },
  {
    label: "Timer",
    href: "/dashboard/timer",
    icon: "ri-timer-line",
    roles: ["chair", "vice_chair"],
  },
  {
    label: "Speeches",
    href: "/dashboard/speeches",
    icon: "ri-question-answer-line",
    roles: ["chair", "vice_chair"],
  },
  {
    label: "Motions",
    href: "/dashboard/motions",
    icon: "ri-scales-line",
    roles: ["chair", "vice_chair"],
  },
  {
    label: "Scoring",
    href: "/dashboard/scoring",
    icon: "ri-star-line",
    roles: ["chair", "vice_chair"],
  },
  {
    label: "Notes",
    href: "/dashboard/notes",
    icon: "ri-file-edit-line",
    roles: ["chair", "vice_chair"],
  },
  // Delegate
  {
    label: "My Pass",
    href: "/dashboard/pass",
    icon: "ri-pass-valid-line",
    roles: ["delegate"],
  },
  {
    label: "My Attendance",
    href: "/dashboard/my-attendance",
    icon: "ri-checkbox-circle-line",
    roles: ["delegate"],
  },
  {
    label: "My Speeches",
    href: "/dashboard/my-speeches",
    icon: "ri-question-answer-line",
    roles: ["delegate"],
  },
]

export function DashboardSidebar() {
  const pathname = usePathname()
  const { user, signOut } = useAuth()

  if (!user) return null

  const filteredItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role))
  const roleColor =
    user.role === "super_admin"
      ? "text-red-500"
      : user.role === "secretariat"
        ? "text-blue-500"
        : user.role === "head_oc"
          ? "text-orange-500"
          : user.role === "organizing_committee"
            ? "text-amber-500"
            : user.role === "chair" || user.role === "vice_chair"
              ? "text-emerald-500"
              : "text-purple-500"

  return (
    <div className="flex h-full flex-col border-r bg-background">
      {/* Header */}
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <div className="flex h-8 w-8 items-center justify-center">
            <img
              src="/min-mun-logo.png"
              alt="MISMUN"
              className="h-7 w-7 object-contain"
            />
          </div>
          <span className="text-sm font-semibold">MISMUN</span>
        </Link>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-2">
        <nav className="space-y-1">
          {filteredItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/")
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <i className={cn(item.icon, "text-lg")} />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </ScrollArea>

      {/* User info & sign out */}
      <div className="border-t p-3">
        <div className="mb-2 flex items-center gap-3 rounded-lg px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-medium">
            {user.name.charAt(0)}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className={cn("truncate text-xs capitalize", roleColor)}>
              {user.role.replace("_", " ")}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-muted-foreground"
          onClick={() => signOut()}
        >
          <i className="ri-logout-box-line text-lg" />
          Sign Out
        </Button>
      </div>
    </div>
  )
}
