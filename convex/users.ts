import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireRole } from "./auth"

export const list = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const users = await ctx.db.query("users").collect()
    return users.map((u) => ({
      _id: u._id,
      name: u.name,
      username: u.username,
      role: u.role,
      isActive: u.isActive,
      committeeId: u.committeeId,
      delegateId: u.delegateId,
    }))
  },
})

export const getById = query({
  args: { token: v.string(), userId: v.id("users") },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    return await ctx.db.get(args.userId)
  },
})

export const create = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    username: v.string(),
    role: v.union(
      v.literal("super_admin"),
      v.literal("secretariat"),
      v.literal("head_oc"),
      v.literal("organizing_committee"),
      v.literal("chair"),
      v.literal("vice_chair"),
      v.literal("delegate"),
    ),
    password: v.string(),
    committeeId: v.optional(v.id("committees")),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])

    const encoder = new TextEncoder()
    const data = encoder.encode(args.password)
    const hashBuffer = await crypto.subtle.digest("SHA-256", data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const passwordHash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")

    const userId = await ctx.db.insert("users", {
      name: args.name,
      username: args.username,
      role: args.role,
      passwordHash,
      committeeId: args.committeeId,
      isActive: true,
      passwordChanged: false,
    })

    return userId
  },
})

// ─── Create OC User (head_oc / organizing_committee) ────────────

export const createOCUser = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    username: v.string(),
    password: v.string(),
    committeeId: v.optional(v.id("committees")),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])

    const encoder = new TextEncoder()
    const data = encoder.encode(args.password)
    const hashBuffer = await crypto.subtle.digest("SHA-256", data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const passwordHash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")

    const userId = await ctx.db.insert("users", {
      name: args.name,
      username: args.username,
      role: "organizing_committee",
      passwordHash,
      committeeId: args.committeeId,
      isActive: true,
      passwordChanged: false,
    })

    return userId
  },
})

// ─── Create Head OC User ───────────────────────────────────────

export const createHeadOC = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    username: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])

    const encoder = new TextEncoder()
    const data = encoder.encode(args.password)
    const hashBuffer = await crypto.subtle.digest("SHA-256", data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const passwordHash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")

    const userId = await ctx.db.insert("users", {
      name: args.name,
      username: args.username,
      role: "head_oc",
      passwordHash,
      isActive: true,
      passwordChanged: false,
    })

    return userId
  },
})

export const update = mutation({
  args: {
    token: v.string(),
    userId: v.id("users"),
    name: v.optional(v.string()),
    username: v.optional(v.string()),
    role: v.optional(
      v.union(
        v.literal("super_admin"),
        v.literal("secretariat"),
        v.literal("head_oc"),
        v.literal("organizing_committee"),
        v.literal("chair"),
        v.literal("vice_chair"),
        v.literal("delegate"),
      ),
    ),
    isActive: v.optional(v.boolean()),
    committeeId: v.optional(v.id("committees")),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const { token: _, userId, ...fields } = args
    await ctx.db.patch(userId, fields)
  },
})

export const remove = mutation({
  args: { token: v.string(), userId: v.id("users") },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin"])
    await ctx.db.delete(args.userId)
  },
})

export const resetPassword = mutation({
  args: {
    token: v.string(),
    userId: v.id("users"),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const encoder = new TextEncoder()
    const data = encoder.encode(args.newPassword)
    const hashBuffer = await crypto.subtle.digest("SHA-256", data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const passwordHash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
    await ctx.db.patch(args.userId, { passwordHash })
  },
})
