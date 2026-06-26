import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireRole } from "./auth"

export const list = query({
  args: {
    token: v.string(),
    activeOnly: v.optional(v.boolean()),
    committeeId: v.optional(v.id("committees")),
  },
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

    let sessions

    if (args.committeeId) {
      // Get sessions assigned to this committee
      const assignments = await ctx.db
        .query("committeeSessions")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId!))
        .collect()
      const sessionIds = assignments.map((a) => a.sessionId)
      const allSessions = await Promise.all(
        sessionIds.map((id) => ctx.db.get(id)),
      )
      sessions = allSessions
        .filter((s): s is NonNullable<typeof s> => s !== null)
        .sort((a, b) => b._creationTime - a._creationTime)
    } else if (args.activeOnly) {
      sessions = await ctx.db
        .query("conferenceSessions")
        .withIndex("by_active", (q) => q.eq("isActive", true))
        .order("desc")
        .collect()
    } else {
      sessions = await ctx.db
        .query("conferenceSessions")
        .order("desc")
        .collect()
    }

    // Enrich with assigned committees
    return await Promise.all(
      sessions.map(async (s) => {
        const assignments = await ctx.db
          .query("committeeSessions")
          .withIndex("by_session", (q) => q.eq("sessionId", s._id))
          .collect()
        const comms = await Promise.all(
          assignments.map((a) => ctx.db.get(a.committeeId)),
        )
        return {
          ...s,
          committees: comms
            .filter((c): c is NonNullable<typeof c> => c !== null)
            .map((c) => ({
              _id: c._id,
              shortName: c.shortName,
              name: c.name,
            })),
        }
      }),
    )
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
    committeeIds: v.optional(v.array(v.id("committees"))),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const { token: _, committeeIds, ...fields } = args
    const sessionId = await ctx.db.insert("conferenceSessions", {
      ...fields,
      isActive: true,
    })

    if (committeeIds && committeeIds.length > 0) {
      await Promise.all(
        committeeIds.map((committeeId) =>
          ctx.db.insert("committeeSessions", { committeeId, sessionId }),
        ),
      )
    }

    return sessionId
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
    committeeIds: v.optional(v.array(v.id("committees"))),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const { token: _, sessionId, committeeIds, ...fields } = args
    await ctx.db.patch(sessionId, fields)

    if (committeeIds !== undefined) {
      // Remove existing assignments
      const existing = await ctx.db
        .query("committeeSessions")
        .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
        .collect()
      await Promise.all(existing.map((a) => ctx.db.delete(a._id)))

      // Insert new assignments
      await Promise.all(
        committeeIds.map((committeeId) =>
          ctx.db.insert("committeeSessions", { committeeId, sessionId }),
        ),
      )
    }
  },
})

export const getCommitteeIds = query({
  args: { token: v.string(), sessionId: v.id("conferenceSessions") },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const assignments = await ctx.db
      .query("committeeSessions")
      .withIndex("by_session", (q) => q.eq("sessionId", args.sessionId))
      .collect()
    return assignments.map((a) => a.committeeId)
  },
})
