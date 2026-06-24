import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireRole } from "./auth"

export const list = query({
  args: { token: v.string(), committeeId: v.optional(v.id("committees")) },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "head_oc",
      "organizing_committee",
      "chair",
      "vice_chair",
    ])

    let delegates
    if (args.committeeId) {
      delegates = await ctx.db
        .query("delegates")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId!))
        .collect()
    } else {
      delegates = await ctx.db.query("delegates").collect()
    }

    return Promise.all(
      delegates.map(async (d) => {
        const user = d.userId ? await ctx.db.get(d.userId) : null
        const committee = await ctx.db.get(d.committeeId)
        return {
          _id: d._id,
          name: d.name,
          country: d.country,
          countryCode: d.countryCode,
          uniqueId: d.uniqueId,
          committeeId: d.committeeId,
          committeeName: committee?.shortName,
          userId: d.userId,
          username: user?.username ?? null,
          photoUrl: d.photoUrl,
        }
      }),
    )
  },
})

export const getById = query({
  args: { token: v.string(), delegateId: v.id("delegates") },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "chair",
      "vice_chair",
      "delegate",
    ])
    const delegate = await ctx.db.get(args.delegateId)
    if (!delegate) return null
    const committee = await ctx.db.get(delegate.committeeId)
    const user = delegate.userId ? await ctx.db.get(delegate.userId) : null
    return {
      ...delegate,
      committeeName: committee?.shortName,
      username: user?.username ?? null,
    }
  },
})

export const create = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    country: v.string(),
    countryCode: v.string(),
    committeeId: v.id("committees"),
    uniqueId: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat", "head_oc", "organizing_committee"])

    const encoder = new TextEncoder()
    const data = encoder.encode(args.password)
    const hashBuffer = await crypto.subtle.digest("SHA-256", data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    const passwordHash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")

    const delegateId = await ctx.db.insert("delegates", {
      name: args.name,
      country: args.country,
      countryCode: args.countryCode,
      committeeId: args.committeeId,
      uniqueId: args.uniqueId,
    })

    const userId = await ctx.db.insert("users", {
      name: args.name,
      username: args.uniqueId,
      role: "delegate",
      passwordHash,
      delegateId,
      committeeId: args.committeeId,
      isActive: true,
      passwordChanged: false,
    })

    await ctx.db.patch(delegateId, { userId })

    return { delegateId, userId }
  },
})

export const update = mutation({
  args: {
    token: v.string(),
    delegateId: v.id("delegates"),
    name: v.optional(v.string()),
    country: v.optional(v.string()),
    countryCode: v.optional(v.string()),
    committeeId: v.optional(v.id("committees")),
    uniqueId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const { token: _, delegateId, ...fields } = args
    await ctx.db.patch(delegateId, fields)
  },
})

export const remove = mutation({
  args: { token: v.string(), delegateId: v.id("delegates") },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat"])
    const delegate = await ctx.db.get(args.delegateId)
    if (delegate?.userId) {
      await ctx.db.delete(delegate.userId)
    }
    await ctx.db.delete(args.delegateId)
  },
})

export const getMyDelegate = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, ["delegate"])
    if (!user.delegateId) return null
    const delegate: any = await ctx.db.get(user.delegateId)
    if (!delegate) return null
    const committee: any = await ctx.db.get(delegate.committeeId)
    return {
      ...delegate,
      committeeName: committee?.shortName,
      committee: committee?.name,
    }
  },
})
