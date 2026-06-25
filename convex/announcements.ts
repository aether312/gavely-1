import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireRole } from "./auth"

export const create = mutation({
  args: {
    token: v.string(),
    title: v.string(),
    content: v.string(),
    target: v.union(
      v.literal("all"),
      v.literal("committee"),
      v.literal("chairs"),
    ),
    committeeId: v.optional(v.id("committees")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
    ])

    return await ctx.db.insert("announcements", {
      title: args.title,
      content: args.content,
      createdById: user._id,
      target: args.target,
      committeeId: args.committeeId,
      createdAt: Date.now(),
    })
  },
})

export const update = mutation({
  args: {
    token: v.string(),
    announcementId: v.id("announcements"),
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    target: v.optional(
      v.union(
        v.literal("all"),
        v.literal("committee"),
        v.literal("chairs"),
      ),
    ),
    committeeId: v.optional(v.id("committees")),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const { token: _, announcementId, ...fields } = args
    await ctx.db.patch(announcementId, fields)
  },
})

export const remove = mutation({
  args: {
    token: v.string(),
    announcementId: v.id("announcements"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    await ctx.db.delete(args.announcementId)
  },
})

export const list = query({
  args: {
    token: v.string(),
    committeeId: v.optional(v.id("committees")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "chair",
      "vice_chair",
      "delegate",
      "head_oc",
      "organizing_committee",
    ])

    const announcements = await ctx.db
      .query("announcements")
      .withIndex("by_created")
      .order("desc")
      .collect()

    return announcements.filter((a: any) => {
      if (a.target === "all") return true
      if (a.target === "chairs" && (user.role === "chair" || user.role === "vice_chair")) return true
      if (a.target === "chairs" && (user.role === "super_admin" || user.role === "secretariat")) return true
      if (a.target === "committee" && a.committeeId) {
        if (user.role === "delegate" && user.committeeId?.toString() === a.committeeId.toString()) return true
        if (user.committeeId?.toString() === a.committeeId.toString()) return true
      }
      return false
    }).map((a: any) => ({
      _id: a._id,
      title: a.title,
      content: a.content,
      target: a.target,
      createdAt: a.createdAt,
      committeeId: a.committeeId,
    }))
  },
})
