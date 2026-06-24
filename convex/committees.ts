import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireRole } from "./auth"

export const list = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "chair",
      "vice_chair",
      "delegate",
      "head_oc",
      "organizing_committee",
    ])
    const committees = await ctx.db.query("committees").collect()
    return Promise.all(
      committees.map(async (c) => {
        const delegateCount = await ctx.db
          .query("delegates")
          .withIndex("by_committee", (q) => q.eq("committeeId", c._id))
          .collect()
          .then((d) => d.length)

        let chair = null
        if (c.chairId) {
          const u = await ctx.db.get(c.chairId)
          if (u) chair = { _id: u._id, name: u.name }
        }

        let viceChair = null
        if (c.viceChairId) {
          const u = await ctx.db.get(c.viceChairId)
          if (u) viceChair = { _id: u._id, name: u.name }
        }

        return {
          _id: c._id,
          name: c.name,
          shortName: c.shortName,
          description: c.description,
          room: c.room,
          isCrisis: c.isCrisis,
          isActive: c.isActive,
          chair,
          viceChair,
          delegateCount,
        }
      }),
    )
  },
})

export const getById = query({
  args: { token: v.string(), committeeId: v.id("committees") },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "chair",
      "vice_chair",
      "delegate",
      "head_oc",
      "organizing_committee",
    ])

    const c = await ctx.db.get(args.committeeId)
    if (!c) return null

    const delegateCount = await ctx.db
      .query("delegates")
      .withIndex("by_committee", (q) => q.eq("committeeId", c._id))
      .collect()
      .then((d) => d.length)

    let chair = null
    if (c.chairId) {
      const u = await ctx.db.get(c.chairId)
      if (u) chair = { _id: u._id, name: u.name }
    }

    let viceChair = null
    if (c.viceChairId) {
      const u = await ctx.db.get(c.viceChairId)
      if (u) viceChair = { _id: u._id, name: u.name }
    }

    return {
      _id: c._id,
      name: c.name,
      shortName: c.shortName,
      description: c.description,
      room: c.room,
      isCrisis: c.isCrisis,
      isActive: c.isActive,
      chair,
      viceChair,
      delegateCount,
    }
  },
})

export const create = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    shortName: v.string(),
    description: v.optional(v.string()),
    room: v.optional(v.string()),
    isCrisis: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin"])
    const { token: _, ...fields } = args
    return await ctx.db.insert("committees", { ...fields, isActive: true })
  },
})

export const update = mutation({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    name: v.optional(v.string()),
    shortName: v.optional(v.string()),
    description: v.optional(v.string()),
    room: v.optional(v.string()),
    isCrisis: v.optional(v.boolean()),
    isActive: v.optional(v.boolean()),
    chairId: v.optional(v.id("users")),
    viceChairId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin"])
    const { token: _, committeeId, ...fields } = args
    await ctx.db.patch(committeeId, fields)
  },
})

export const remove = mutation({
  args: { token: v.string(), committeeId: v.id("committees") },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin"])
    await ctx.db.delete(args.committeeId)
  },
})
