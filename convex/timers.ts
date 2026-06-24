import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireCommitteeAccess } from "./auth"

export const getState = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const timer = await ctx.db
      .query("committeeTimers")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()

    return timer ?? null
  },
})

export const init = mutation({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    speechType: v.union(
      v.literal("gsl"),
      v.literal("moderated_caucus"),
      v.literal("custom"),
    ),
    duration: v.number(),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    // Remove existing timer
    const existing = await ctx.db
      .query("committeeTimers")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()

    if (existing) {
      await ctx.db.delete(existing._id)
    }

    return await ctx.db.insert("committeeTimers", {
      committeeId: args.committeeId,
      isRunning: false,
      speechType: args.speechType,
      duration: args.duration,
      elapsed: 0,
      updatedAt: Date.now(),
    })
  },
})

export const start = mutation({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    speakerId: v.optional(v.id("delegates")),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const timer = await ctx.db
      .query("committeeTimers")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()

    if (!timer) throw new Error("No timer configured")

    await ctx.db.patch(timer._id, {
      isRunning: true,
      startedAt: Date.now(),
      pausedAt: undefined,
      speakerId: args.speakerId,
      updatedAt: Date.now(),
    })
  },
})

export const adjustDuration = mutation({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    duration: v.number(),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const timer = await ctx.db
      .query("committeeTimers")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()

    if (!timer) throw new Error("No timer configured")

    await ctx.db.patch(timer._id, {
      duration: args.duration,
      updatedAt: Date.now(),
    })
  },
})

export const pause = mutation({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    elapsed: v.number(),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const timer = await ctx.db
      .query("committeeTimers")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()

    if (!timer) throw new Error("No timer configured")

    await ctx.db.patch(timer._id, {
      isRunning: false,
      elapsed: args.elapsed,
      pausedAt: Date.now(),
      updatedAt: Date.now(),
    })
  },
})

export const reset = mutation({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const timer = await ctx.db
      .query("committeeTimers")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()

    if (!timer) throw new Error("No timer configured")

    await ctx.db.patch(timer._id, {
      isRunning: false,
      elapsed: 0,
      startedAt: undefined,
      pausedAt: undefined,
      speakerId: undefined,
      updatedAt: Date.now(),
    })
  },
})
