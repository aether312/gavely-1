import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireCommitteeAccess, requireRole } from "./auth"

export const upsert = mutation({
  args: {
    token: v.string(),
    delegateId: v.id("delegates"),
    committeeId: v.id("committees"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const existing = await ctx.db
      .query("chairNotes")
      .withIndex("by_delegate", (q) => q.eq("delegateId", args.delegateId))
      .first()

    const now = Date.now()

    if (existing) {
      await ctx.db.patch(existing._id, {
        content: args.content,
        updatedAt: now,
      })
      return { status: "updated", id: existing._id }
    }

    const id = await ctx.db.insert("chairNotes", {
      delegateId: args.delegateId,
      committeeId: args.committeeId,
      content: args.content,
      createdById: user._id,
      createdAt: now,
      updatedAt: now,
    })

    return { status: "created", id }
  },
})

export const getByCommittee = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    // Chairs, vice chairs, secretariat, and super admin can see notes
    const { user } = await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "chair",
      "vice_chair",
    ])

    const notes = await ctx.db
      .query("chairNotes")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .collect()

    const delegates = await ctx.db
      .query("delegates")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .collect()

    return delegates.map((d) => {
      const note = notes.find((n) => n.delegateId.toString() === d._id.toString())
      return {
        delegateId: d._id,
        name: d.name,
        country: d.country,
        countryCode: d.countryCode,
        content: note?.content ?? "",
        updatedAt: note?.updatedAt ?? null,
      }
    })
  },
})
