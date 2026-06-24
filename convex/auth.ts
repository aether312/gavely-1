import { v } from "convex/values"
import { mutation, query } from "./_generated/server"

// ─── Helpers ────────────────────────────────────────────────────

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest("SHA-256", data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
}

async function generateToken(): Promise<string> {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("")
}

export function isTokenExpiring(expiresAt: number): boolean {
  return Date.now() > expiresAt
}

// ─── Sign In ────────────────────────────────────────────────────

export const signIn = mutation({
  args: {
    username: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const username = args.username.toLowerCase().trim()

    let user = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", username))
      .first()

    if (!user) {
      throw new Error(
        "We couldn't find an account with that username. Please check your credentials and try again.",
      )
    }

    if (!user.isActive) {
      throw new Error(
        "This account has been deactivated. Please contact the Secretariat for assistance.",
      )
    }

    const passwordHash = await hashPassword(args.password)
    if (passwordHash !== user.passwordHash) {
      throw new Error(
        "Incorrect password. Please try again or contact the Secretariat to reset your password.",
      )
    }

    const token = await generateToken()
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000

    await ctx.db.insert("authSessions", {
      userId: user._id,
      token,
      expiresAt,
    })

    return {
      token,
      userId: user._id,
      role: user.role,
      name: user.name,
      committeeId: user.committeeId,
      mustChangePassword: !user.passwordChanged,
    }
  },
})

// ─── Sign Out ───────────────────────────────────────────────────

export const signOut = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("authSessions")
      .withIndex("by_token", (q: any) => q.eq("token", args.token))
      .first()

    if (session) {
      await ctx.db.delete(session._id)
    }
  },
})

// ─── Get Current User ──────────────────────────────────────────

export const getCurrentUser = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("authSessions")
      .withIndex("by_token", (q: any) => q.eq("token", args.token))
      .first()

    if (!session || isTokenExpiring(session.expiresAt)) {
      return null
    }

    const user = await ctx.db.get(session.userId)
    if (!user || !user.isActive) {
      return null
    }

    let delegate = null
    if (user.delegateId) {
      delegate = await ctx.db.get(user.delegateId)
    }

    let committee = null
    if (user.committeeId) {
      committee = await ctx.db.get(user.committeeId)
    }

    return {
      _id: user._id,
      name: user.name,
      username: user.username,
      role: user.role,
      passwordChanged: user.passwordChanged,
      delegate,
      committee,
    }
  },
})

// ─── Verify Permission ─────────────────────────────────────────

export async function requireRole(
  ctx: { db: any },
  token: string,
  allowedRoles: string[],
): Promise<{ user: any; session: any }> {
  const session = await ctx.db
    .query("authSessions")
    .withIndex("by_token", (q: any) => q.eq("token", token))
    .first()

  if (!session || isTokenExpiring(session.expiresAt)) {
    throw new Error("Your session has expired. Please sign in again.")
  }

  const user = await ctx.db.get(session.userId)
  if (!user || !user.isActive) {
    throw new Error("Your account is no longer active. Please contact the Secretariat.")
  }

  if (!allowedRoles.includes(user.role)) {
    throw new Error("You don't have permission to perform this action.")
  }

  return { user, session }
}

export async function requireCommitteeAccess(
  ctx: { db: any },
  token: string,
  committeeId: string,
): Promise<{ user: any }> {
  const { user } = await requireRole(ctx, token, [
    "super_admin",
    "secretariat",
    "head_oc",
    "organizing_committee",
    "chair",
    "vice_chair",
  ])

  if (
    (user.role === "chair" || user.role === "vice_chair") &&
    user.committeeId?.toString() !== committeeId
  ) {
    throw new Error("You are only authorized to access your assigned committee.")
  }

  return { user }
}

// ─── Change Password ───────────────────────────────────────────

export const changePassword = mutation({
  args: {
    token: v.string(),
    currentPassword: v.string(),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "chair",
      "vice_chair",
      "head_oc",
      "organizing_committee",
      "delegate",
    ])

    const currentHash = await hashPassword(args.currentPassword)
    if (currentHash !== user.passwordHash) {
      throw new Error("Current password is incorrect.")
    }

    if (args.newPassword.length < 6) {
      throw new Error("New password must be at least 6 characters long.")
    }

    if (args.newPassword === args.currentPassword) {
      throw new Error("New password must be different from your current password.")
    }

    const newHash = await hashPassword(args.newPassword)
    await ctx.db.patch(user._id, { passwordHash: newHash, passwordChanged: true })
  },
})
