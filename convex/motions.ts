import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireCommitteeAccess, requireRole } from "./auth"

export const record = mutation({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    sessionId: v.id("conferenceSessions"),
    motionType: v.string(),
    proposedById: v.id("delegates"),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireCommitteeAccess(ctx, args.token, args.committeeId)

    return await ctx.db.insert("motions", {
      committeeId: args.committeeId,
      sessionId: args.sessionId,
      motionType: args.motionType,
      proposedById: args.proposedById,
      result: "pending",
      timestamp: Date.now(),
      notes: args.notes,
    })
  },
})

export const updateResult = mutation({
  args: {
    token: v.string(),
    motionId: v.id("motions"),
    result: v.union(v.literal("pending"), v.literal("passed"), v.literal("failed")),
  },
  handler: async (ctx, args) => {
    const motion = await ctx.db.get(args.motionId)
    if (!motion) throw new Error("Motion not found")
    await requireCommitteeAccess(ctx, args.token, motion.committeeId)
    await ctx.db.patch(args.motionId, { result: args.result })
  },
})

export const getByCommittee = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    sessionId: v.optional(v.id("conferenceSessions")),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    let motions
    if (args.sessionId) {
      motions = await ctx.db
        .query("motions")
        .withIndex("by_committee_session", (q) =>
          q.eq("committeeId", args.committeeId).eq("sessionId", args.sessionId!),
        )
        .order("desc")
        .collect()
    } else {
      motions = await ctx.db
        .query("motions")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .order("desc")
        .collect()
    }

    return Promise.all(
      motions.map(async (m) => {
        const delegate = await ctx.db.get(m.proposedById)
        const session = await ctx.db.get(m.sessionId)
        return {
          ...m,
          proposedByName: delegate?.name,
          proposedByCountry: delegate?.country,
          proposedByCountryCode: delegate?.countryCode,
          sessionName: session?.name,
        }
      }),
    )
  },
})
