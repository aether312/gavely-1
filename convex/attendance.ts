import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import type { Doc } from "./_generated/dataModel"
import { requireRole, requireCommitteeAccess } from "./auth"

export const markAttendance = mutation({
  args: {
    token: v.string(),
    delegateId: v.id("delegates"),
    sessionId: v.id("conferenceSessions"),
    status: v.union(
      v.literal("present"),
      v.literal("present_and_voting"),
      v.literal("absent"),
    ),
    method: v.union(v.literal("qr"), v.literal("roll_call"), v.literal("manual")),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "head_oc",
      "organizing_committee",
      "chair",
      "vice_chair",
    ])

    if ((user.role === "chair" || user.role === "vice_chair") && user.committeeId) {
      const delegate = await ctx.db.get(args.delegateId)
      if (!delegate || delegate.committeeId.toString() !== user.committeeId.toString()) {
        throw new Error("You can only mark attendance for delegates in your committee.")
      }
    }

    // Check if already marked for this session
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_delegate_session", (q) =>
        q.eq("delegateId", args.delegateId).eq("sessionId", args.sessionId),
      )
      .first()

    if (existing) {
      // Update
      await ctx.db.patch(existing._id, {
        status: args.status,
        markedById: user._id,
        timestamp: Date.now(),
        method: args.method,
      })
      return { status: "updated", id: existing._id }
    }

    const id = await ctx.db.insert("attendance", {
      delegateId: args.delegateId,
      sessionId: args.sessionId,
      status: args.status,
      markedById: user._id,
      timestamp: Date.now(),
      method: args.method,
    })

    return { status: "created", id }
  },
})

export const markAttendanceByQr = mutation({
  args: {
    token: v.string(),
    qrData: v.string(),
    sessionId: v.id("conferenceSessions"),
    status: v.optional(
      v.union(
        v.literal("present"),
        v.literal("present_and_voting"),
        v.literal("absent"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "head_oc",
      "organizing_committee",
      "chair",
      "vice_chair",
    ])

    const parts = args.qrData.trim().split(":")
    if (parts.length !== 4 || parts[0] !== "MISMUN" || parts[1] !== "ATTENDANCE") {
      throw new Error("This is not a valid MISMUN attendance QR code.")
    }

    const [, , uniqueId, delegateId] = parts
    const delegate = await ctx.db
      .query("delegates")
      .withIndex("by_uniqueId", (q) => q.eq("uniqueId", uniqueId.toLowerCase().trim()))
      .first()

    if (!delegate || delegate._id.toString() !== delegateId) {
      throw new Error("This QR code does not match an active delegate.")
    }

    if ((user.role === "chair" || user.role === "vice_chair") && user.committeeId?.toString() !== delegate.committeeId.toString()) {
      throw new Error("You can only scan delegates in your committee.")
    }

    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_delegate_session", (q) =>
        q.eq("delegateId", delegate._id).eq("sessionId", args.sessionId),
      )
      .first()

    const status = args.status ?? "present"
    if (existing) {
      await ctx.db.patch(existing._id, {
        status,
        markedById: user._id,
        timestamp: Date.now(),
        method: "qr",
      })
      return { status: "updated", delegateName: delegate.name, delegateCountry: delegate.country, id: existing._id }
    }

    const id = await ctx.db.insert("attendance", {
      delegateId: delegate._id,
      sessionId: args.sessionId,
      status,
      markedById: user._id,
      timestamp: Date.now(),
      method: "qr",
    })

    return { status: "created", delegateName: delegate.name, delegateCountry: delegate.country, id }
  },
})

export const getAttendanceBySession = query({
  args: {
    token: v.string(),
    sessionId: v.id("conferenceSessions"),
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
    ])

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_session", (q) => q.eq("sessionId", args.sessionId))
      .collect()

    // Enrich with delegate info
    const enriched = await Promise.all(
      records.map(async (r) => {
        const delegate = await ctx.db.get(r.delegateId)
        return {
          ...r,
          delegateName: delegate?.name,
          country: delegate?.country,
          countryCode: delegate?.countryCode,
          delegateCommitteeId: delegate?.committeeId,
        }
      }),
    )

    if (args.committeeId) {
      const cId = args.committeeId
      return enriched.filter((r) => r.delegateCommitteeId?.toString() === cId.toString())
    }

    return enriched
  },
})

export const getAttendanceByDelegate = query({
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
        throw new Error("You can only view your own attendance")
      }
    }

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_delegate", (q) => q.eq("delegateId", args.delegateId))
      .collect()

    return Promise.all(
      records.map(async (r) => {
        const session = await ctx.db.get(r.sessionId)
        return { ...r, sessionName: session?.name, sessionDate: session?.date }
      }),
    )
  },
})

export const getCommitteeAttendanceSummary = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    sessionId: v.optional(v.id("conferenceSessions")),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const delegates = await ctx.db
      .query("delegates")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .collect()

    let allAttendance: Doc<"attendance">[]
    if (args.sessionId) {
      const sId = args.sessionId
      allAttendance = await ctx.db
        .query("attendance")
        .withIndex("by_session", (q) => q.eq("sessionId", sId))
        .collect()
    } else {
      allAttendance = await ctx.db.query("attendance").collect()
    }

    const totalSessions = await ctx.db
      .query("conferenceSessions")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect()

    const activeSessions = totalSessions.filter((s) => s.isActive)

    return delegates.map((d) => {
      const delegateAttendance = allAttendance.filter(
        (a) => a.delegateId.toString() === d._id.toString(),
      )

      const present = delegateAttendance.filter(
        (a) => a.status === "present" || a.status === "present_and_voting",
      ).length

      return {
        delegateId: d._id,
        name: d.name,
        country: d.country,
        countryCode: d.countryCode,
        present,
        absent: delegateAttendance.filter((a) => a.status === "absent").length,
        total: activeSessions.length,
        percentage: activeSessions.length > 0
          ? Math.round((present / activeSessions.length) * 100)
          : 0,
        records: delegateAttendance.map((a) => ({
          sessionId: a.sessionId,
          status: a.status,
          method: a.method,
          timestamp: a.timestamp,
        })),
      }
    })
  },
})

export const getMyAttendance = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, ["delegate"])
    if (!user.delegateId) return null

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_delegate", (q) => q.eq("delegateId", user.delegateId!))
      .collect()

    const enriched = await Promise.all(
      records.map(async (r) => {
        const session = await ctx.db.get(r.sessionId)
        return {
          sessionName: session?.name,
          sessionDate: session?.date,
          status: r.status,
          method: r.method,
          timestamp: r.timestamp,
        }
      }),
    )

    const present = enriched.filter(
      (r) => r.status === "present" || r.status === "present_and_voting",
    ).length

    const totalSessions = await ctx.db
      .query("conferenceSessions")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect()

    return {
      records: enriched,
      present,
      absent: enriched.filter((r) => r.status === "absent").length,
      total: totalSessions.length,
      percentage: totalSessions.length > 0
        ? Math.round((present / totalSessions.length) * 100)
        : 0,
    }
  },
})
