import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireRole } from "./auth"

export const list = query({
  args: { token: v.string(), activeOnly: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "head_oc",
      "organizing_committee",
      "chair",
      "vice_chair",
      "delegate",
    ])

    if (args.activeOnly) {
      return await ctx.db
        .query("conferenceSessions")
        .withIndex("by_active", (q) => q.eq("isActive", true))
        .order("desc")
        .collect()
    }

    return await ctx.db
      .query("conferenceSessions")
      .order("desc")
      .collect()
  },
})

export const getById = query({
  args: { token: v.string(), sessionId: v.id("conferenceSessions") },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "head_oc",
      "organizing_committee",
      "chair",
      "vice_chair",
      "delegate",
    ])
    return await ctx.db.get(args.sessionId)
  },
})

export const create = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    date: v.string(),
    startTime: v.string(),
    endTime: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const { token: _, ...fields } = args
    return await ctx.db.insert("conferenceSessions", {
      ...fields,
      isActive: true,
    })
  },
})

export const update = mutation({
  args: {
    token: v.string(),
    sessionId: v.id("conferenceSessions"),
    name: v.optional(v.string()),
    date: v.optional(v.string()),
    startTime: v.optional(v.string()),
    endTime: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const { token: _, sessionId, ...fields } = args
    await ctx.db.patch(sessionId, fields)
  },
})
