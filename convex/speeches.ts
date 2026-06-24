import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireRole, requireCommitteeAccess } from "./auth"

export const record = mutation({
  args: {
    token: v.string(),
    delegateId: v.id("delegates"),
    committeeId: v.id("committees"),
    sessionId: v.id("conferenceSessions"),
    speechType: v.union(
      v.literal("gsl"),
      v.literal("moderated_caucus"),
      v.literal("agenda_setting"),
      v.literal("explanation_of_vote"),
      v.literal("other"),
    ),
    duration: v.number(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireCommitteeAccess(ctx, args.token, args.committeeId)

    return await ctx.db.insert("speeches", {
      delegateId: args.delegateId,
      committeeId: args.committeeId,
      sessionId: args.sessionId,
      speechType: args.speechType,
      duration: args.duration,
      timestamp: Date.now(),
      recordedById: user._id,
    })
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

    let speeches
    if (args.sessionId) {
      speeches = await ctx.db
        .query("speeches")
        .withIndex("by_committee_session", (q) =>
          q.eq("committeeId", args.committeeId).eq("sessionId", args.sessionId!),
        )
        .order("desc")
        .collect()
    } else {
      speeches = await ctx.db
        .query("speeches")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .order("desc")
        .collect()
    }

    return Promise.all(
      speeches.map(async (s) => {
        const delegate = await ctx.db.get(s.delegateId)
        const session = await ctx.db.get(s.sessionId)
        return {
          ...s,
          delegateName: delegate?.name,
          country: delegate?.country,
          countryCode: delegate?.countryCode,
          sessionName: session?.name,
        }
      }),
    )
  },
})

export const getMySpeeches = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, ["delegate"])
    if (!user.delegateId) return []

    const speeches = await ctx.db
      .query("speeches")
      .withIndex("by_delegate", (q) => q.eq("delegateId", user.delegateId!))
      .order("desc")
      .collect()

    return Promise.all(
      speeches.map(async (s) => {
        const committee = await ctx.db.get(s.committeeId)
        const session = await ctx.db.get(s.sessionId)
        return {
          ...s,
          committeeName: committee?.shortName,
          sessionName: session?.name,
        }
      }),
    )
  },
})

export const getDelegateStats = query({
  args: {
    token: v.string(),
    delegateId: v.id("delegates"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "chair",
      "vice_chair",
      "delegate",
    ])

    // Delegates can only see their own
    if (user.role === "delegate") {
      const delegate = await ctx.db.get(args.delegateId)
      if (!delegate || delegate.userId?.toString() !== user._id.toString()) {
        throw new Error("Access denied")
      }
    }

    const speeches = await ctx.db
      .query("speeches")
      .withIndex("by_delegate", (q) => q.eq("delegateId", args.delegateId))
      .collect()

    const gslSpeeches = speeches.filter((s) => s.speechType === "gsl").length
    const modSpeeches = speeches.filter((s) => s.speechType === "moderated_caucus").length
    const totalTime = speeches.reduce((sum, s) => sum + s.duration, 0)

    return {
      totalSpeeches: speeches.length,
      gslSpeeches,
      moderatedCaucusSpeeches: modSpeeches,
      totalSpeakingTime: totalTime,
      averageSpeakingTime: speeches.length > 0 ? Math.round(totalTime / speeches.length) : 0,
    }
  },
})
