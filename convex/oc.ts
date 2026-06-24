import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireRole } from "./auth"

// ─── OC Assignment (head_oc managing oc members) ──────────────

export const assignOC = mutation({
  args: {
    token: v.string(),
    userId: v.id("users"),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat", "head_oc"])

    // Check if already assigned
    const existing = await ctx.db
      .query("ocAssignments")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first()

    if (existing) {
      await ctx.db.patch(existing._id, { committeeId: args.committeeId })
      return { status: "updated" }
    }

    await ctx.db.insert("ocAssignments", {
      userId: args.userId,
      committeeId: args.committeeId,
    })
    return { status: "created" }
  },
})

export const removeOCAssignment = mutation({
  args: {
    token: v.string(),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat", "head_oc"])

    const existing = await ctx.db
      .query("ocAssignments")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first()

    if (existing) {
      await ctx.db.delete(existing._id)
    }
  },
})

export const getOCAssignments = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin", "secretariat", "head_oc",
      "organizing_committee", "chair", "vice_chair",
    ])

    const assignments = await ctx.db.query("ocAssignments").collect()

    return Promise.all(
      assignments.map(async (a: any) => {
        const user: any = await ctx.db.get(a.userId)
        const committee: any = await ctx.db.get(a.committeeId)
        return {
          _id: a._id,
          userId: a.userId,
          committeeId: a.committeeId,
          userName: user?.name,
          username: user?.username,
          committeeName: committee?.shortName,
          committeeFullName: committee?.name,
        }
      }),
    )
  },
})

export const getMyOCCommittee = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, [
      "organizing_committee",
    ])

    const assignment = await ctx.db
      .query("ocAssignments")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first()

    if (!assignment) return null

    const committee: any = await ctx.db.get(assignment.committeeId)
    return {
      assignmentId: assignment._id,
      committeeId: assignment.committeeId,
      committeeName: committee?.shortName,
      committeeFullName: committee?.name,
    }
  },
})

export const getOCMembers = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin", "secretariat", "head_oc",
    ])

    // Get all organizing_committee users
    const ocUsers = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "organizing_committee"))
      .collect()

    const assignments = await ctx.db.query("ocAssignments").collect()

    return Promise.all(
      ocUsers.map(async (u: any) => {
        const assignment = assignments.find(
          (a: any) => a.userId.toString() === u._id.toString(),
        )
        let committee = null
        if (assignment) {
          committee = await ctx.db.get(assignment.committeeId) as any
        }
        return {
          _id: u._id,
          name: u.name,
          username: u.username,
          isActive: u.isActive,
          assignedCommittee: committee
            ? { _id: (committee as any)._id, shortName: (committee as any).shortName, name: (committee as any).name }
            : null,
          assignmentId: assignment?._id,
        }
      }),
    )
  },
})

// ─── OC Calls (delegate requests OC) ─────────────────────────

export const callOC = mutation({
  args: {
    token: v.string(),
    message: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, ["delegate"])
    if (!user.delegateId) throw new Error("No delegate profile")
    if (!user.committeeId) throw new Error("No committee assigned")

    // Check for existing pending call
    const existing = await ctx.db
      .query("ocCalls")
      .withIndex("by_delegate", (q) => q.eq("delegateId", user.delegateId!))
      .collect()

    const pending = existing.find((c: any) => c.status === "pending")
    if (pending) {
      throw new Error("You already have a pending request. Please wait for an OC member.")
    }

    return await ctx.db.insert("ocCalls", {
      delegateId: user.delegateId,
      committeeId: user.committeeId,
      status: "pending",
      message: args.message,
      createdAt: Date.now(),
    })
  },
})

export const acknowledgeCall = mutation({
  args: {
    token: v.string(),
    callId: v.id("ocCalls"),
  },
  handler: async (ctx, args) => {
    const call = await ctx.db.get(args.callId)
    if (!call) throw new Error("Call not found")

    await requireRole(ctx, args.token, [
      "super_admin", "secretariat", "head_oc", "organizing_committee",
    ])

    await ctx.db.patch(args.callId, {
      status: "acknowledged",
      resolvedById: undefined,
      resolvedAt: undefined,
    })
  },
})

export const resolveCall = mutation({
  args: {
    token: v.string(),
    callId: v.id("ocCalls"),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, [
      "super_admin", "secretariat", "head_oc", "organizing_committee",
    ])

    await ctx.db.patch(args.callId, {
      status: "resolved",
      resolvedById: user._id,
      resolvedAt: Date.now(),
    })
  },
})

export const getCallsByCommittee = query({
  args: {
    token: v.string(),
    committeeId: v.optional(v.id("committees")),
    status: v.optional(
      v.union(v.literal("pending"), v.literal("acknowledged"), v.literal("resolved")),
    ),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin", "secretariat", "head_oc", "organizing_committee",
      "chair", "vice_chair",
    ])

    let calls
    if (args.committeeId) {
      calls = await ctx.db
        .query("ocCalls")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId!))
        .order("desc")
        .collect()
    } else {
      calls = await ctx.db.query("ocCalls").order("desc").collect()
    }

    if (args.status) {
      calls = calls.filter((c: any) => c.status === args.status)
    }

    return Promise.all(
      calls.map(async (c: any) => {
        const delegate: any = await ctx.db.get(c.delegateId)
        const committee: any = await ctx.db.get(c.committeeId)
        return {
          _id: c._id,
          delegateId: c.delegateId,
          delegateName: delegate?.name,
          delegateCountry: delegate?.country,
          delegateCountryCode: delegate?.countryCode,
          committeeId: c.committeeId,
          committeeName: committee?.shortName,
          status: c.status,
          message: c.message,
          createdAt: c.createdAt,
          resolvedAt: c.resolvedAt,
        }
      }),
    )
  },
})

export const getMyCalls = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, ["delegate"])
    if (!user.delegateId) return []

    const calls = await ctx.db
      .query("ocCalls")
      .withIndex("by_delegate", (q) => q.eq("delegateId", user.delegateId!))
      .order("desc")
      .collect()

    return calls.map((c: any) => ({
      _id: c._id,
      status: c.status,
      message: c.message,
      createdAt: c.createdAt,
      resolvedAt: c.resolvedAt,
    }))
  },
})
