import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireCommitteeAccess, requireRole } from "./auth"

// ─── Crisis Committee ──────────────────────────────────────────

export const getCrisisCommittee = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    const committee = await ctx.db.get(args.committeeId)
    if (!committee?.isCrisis) return null

    return await ctx.db
      .query("crisisCommittees")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()
  },
})

// ─── Directives ────────────────────────────────────────────────

export const submitDirective = mutation({
  args: {
    token: v.string(),
    crisisCommitteeId: v.id("crisisCommittees"),
    title: v.string(),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, ["delegate"])
    if (!user.delegateId) throw new Error("No delegate profile")

    const directiveId = await ctx.db.insert("crisisDirectives", {
      crisisCommitteeId: args.crisisCommitteeId,
      title: args.title,
      content: args.content,
      submittedById: user.delegateId,
      status: "pending",
      createdAt: Date.now(),
    })

    // Auto-trigger buzzer for EB members
    const crisis: any = await ctx.db.get(args.crisisCommitteeId)
    if (crisis) {
      await ctx.db.insert("crisisBuzzers", {
        crisisCommitteeId: args.crisisCommitteeId,
        committeeId: crisis.committeeId,
        type: "directive_submitted",
        title: `Directive: ${args.title}`,
        message: `${user.name} has submitted a directive for review`,
        triggeredAt: Date.now(),
        acknowledged: false,
      })
    }

    return directiveId
  },
})

export const reviewDirective = mutation({
  args: {
    token: v.string(),
    directiveId: v.id("crisisDirectives"),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
  },
  handler: async (ctx, args) => {
    const directive = await ctx.db.get(args.directiveId)
    if (!directive) throw new Error("Directive not found")

    const crisis = await ctx.db.get(directive.crisisCommitteeId)
    if (!crisis) throw new Error("Crisis committee not found")

    await requireCommitteeAccess(ctx, args.token, crisis.committeeId)

    await ctx.db.patch(args.directiveId, {
      status: args.status,
      reviewedAt: Date.now(),
    })

    // Auto-trigger buzzer when approved/rejected
    const delegate: any = await ctx.db.get(directive.submittedById)
    const label = args.status === "approved" ? "Approved" : "Rejected"
    await ctx.db.insert("crisisBuzzers", {
      crisisCommitteeId: directive.crisisCommitteeId,
      committeeId: crisis.committeeId,
      type: `directive_${args.status}`,
      title: `Directive ${label}: ${directive.title}`,
      message: `${delegate?.name ?? "A delegate"}'s directive was ${label}`,
      triggeredAt: Date.now(),
      acknowledged: false,
    })
  },
})

export const getDirectives = query({
  args: {
    token: v.string(),
    crisisCommitteeId: v.id("crisisCommittees"),
    status: v.optional(
      v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
    ),
  },
  handler: async (ctx, args) => {
    const crisis = await ctx.db.get(args.crisisCommitteeId)
    if (!crisis) throw new Error("Crisis committee not found")
    await requireCommitteeAccess(ctx, args.token, crisis.committeeId)

    const directives = await ctx.db
      .query("crisisDirectives")
      .withIndex("by_crisis_committee", (q) =>
        q.eq("crisisCommitteeId", args.crisisCommitteeId),
      )
      .order("desc")
      .collect()

    const filtered = args.status
      ? directives.filter((d) => d.status === args.status)
      : directives

    return Promise.all(
      filtered.map(async (d) => {
        const delegate = await ctx.db.get(d.submittedById)
        return {
          ...d,
          submittedByName: delegate?.name,
          submittedByCountry: delegate?.country,
        }
      }),
    )
  },
})

// ─── Crisis Updates ────────────────────────────────────────────

export const publishUpdate = mutation({
  args: {
    token: v.string(),
    crisisCommitteeId: v.id("crisisCommittees"),
    title: v.string(),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const crisis = await ctx.db.get(args.crisisCommitteeId)
    if (!crisis) throw new Error("Crisis committee not found")
    const { user } = await requireCommitteeAccess(ctx, args.token, crisis.committeeId)

    const updateId = await ctx.db.insert("crisisUpdates", {
      crisisCommitteeId: args.crisisCommitteeId,
      title: args.title,
      content: args.content,
      publishedById: user._id,
      createdAt: Date.now(),
    })

    // Auto-trigger buzzer for EB members
    if (crisis) {
      await ctx.db.insert("crisisBuzzers", {
        crisisCommitteeId: args.crisisCommitteeId,
        committeeId: crisis.committeeId,
        type: "crisis_update",
        title: `Crisis Update: ${args.title}`,
        message: args.content,
        triggeredAt: Date.now(),
        acknowledged: false,
      })
    }

    return updateId
  },
})

export const getUpdates = query({
  args: {
    token: v.string(),
    crisisCommitteeId: v.id("crisisCommittees"),
  },
  handler: async (ctx, args) => {
    const crisis = await ctx.db.get(args.crisisCommitteeId)
    if (!crisis) throw new Error("Crisis committee not found")
    await requireCommitteeAccess(ctx, args.token, crisis.committeeId)

    return await ctx.db
      .query("crisisUpdates")
      .withIndex("by_crisis_committee", (q) =>
        q.eq("crisisCommitteeId", args.crisisCommitteeId),
      )
      .order("desc")
      .collect()
  },
})

// ─── Character Sheets ──────────────────────────────────────────

export const upsertCharacterSheet = mutation({
  args: {
    token: v.string(),
    crisisCommitteeId: v.id("crisisCommittees"),
    characterName: v.string(),
    role: v.string(),
    abilities: v.string(),
    portfolio: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireRole(ctx, args.token, ["delegate"])
    if (!user.delegateId) throw new Error("No delegate profile")

    const existing = await ctx.db
      .query("characterSheets")
      .withIndex("by_delegate", (q) => q.eq("delegateId", user.delegateId!))
      .first()

    if (existing) {
      await ctx.db.patch(existing._id, {
        characterName: args.characterName,
        role: args.role,
        abilities: args.abilities,
        portfolio: args.portfolio,
      })
      return { status: "updated", id: existing._id }
    }

    const id = await ctx.db.insert("characterSheets", {
      delegateId: user.delegateId,
      crisisCommitteeId: args.crisisCommitteeId,
      characterName: args.characterName,
      role: args.role,
      abilities: args.abilities,
      portfolio: args.portfolio,
    })

    return { status: "created", id }
  },
})

export const getCharacterSheets = query({
  args: {
    token: v.string(),
    crisisCommitteeId: v.id("crisisCommittees"),
  },
  handler: async (ctx, args) => {
    const crisis = await ctx.db.get(args.crisisCommitteeId)
    if (!crisis) throw new Error("Crisis committee not found")
    await requireCommitteeAccess(ctx, args.token, crisis.committeeId)

    const sheets = await ctx.db
      .query("characterSheets")
      .withIndex("by_crisis_committee", (q) =>
        q.eq("crisisCommitteeId", args.crisisCommitteeId),
      )
      .collect()

    return Promise.all(
      sheets.map(async (s) => {
        const delegate = await ctx.db.get(s.delegateId)
        return {
          ...s,
          delegateName: delegate?.name,
          country: delegate?.country,
        }
      }),
    )
  },
})

// ─── Crisis Buzzers ────────────────────────────────────────────

async function getCommitteeIdForCrisis(ctx: any, crisisCommitteeId: string) {
  const crisis: any = await ctx.db.get(crisisCommitteeId)
  return crisis?.committeeId
}

export const triggerBuzzer = mutation({
  args: {
    token: v.string(),
    crisisCommitteeId: v.id("crisisCommittees"),
    type: v.string(),
    title: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(
      ctx,
      args.token,
      await getCommitteeIdForCrisis(ctx, args.crisisCommitteeId),
    )

    await ctx.db.insert("crisisBuzzers", {
      crisisCommitteeId: args.crisisCommitteeId,
      committeeId: await getCommitteeIdForCrisis(ctx, args.crisisCommitteeId),
      type: args.type,
      title: args.title,
      message: args.message,
      triggeredAt: Date.now(),
      acknowledged: false,
    })
  },
})

export const acknowledgeBuzzer = mutation({
  args: {
    token: v.string(),
    buzzerId: v.id("crisisBuzzers"),
  },
  handler: async (ctx, args) => {
    const buzzer: any = await ctx.db.get(args.buzzerId)
    if (!buzzer) throw new Error("Buzzer not found")

    await requireCommitteeAccess(ctx, args.token, buzzer.committeeId)

    await ctx.db.patch(args.buzzerId, { acknowledged: true })
  },
})

export const getActiveBuzzers = query({
  args: {
    token: v.string(),
    crisisCommitteeId: v.optional(v.id("crisisCommittees")),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin", "secretariat", "chair", "vice_chair",
    ])

    let buzzers
    if (args.crisisCommitteeId) {
      buzzers = await ctx.db
        .query("crisisBuzzers")
        .withIndex("by_crisis_committee", (q) =>
          q.eq("crisisCommitteeId", args.crisisCommitteeId!),
        )
        .order("desc")
        .collect()
    } else {
      buzzers = await ctx.db
        .query("crisisBuzzers")
        .order("desc")
        .collect()
    }

    return buzzers.filter((b: any) => !b.acknowledged)
  },
})

export const getBuzzersForCommittee = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    unacknowledgedOnly: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const { user } = await requireCommitteeAccess(ctx, args.token, args.committeeId)

    let buzzers
    if (args.unacknowledgedOnly) {
      buzzers = await ctx.db
        .query("crisisBuzzers")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .collect()
      buzzers = buzzers.filter((b: any) => !b.acknowledged)
    } else {
      buzzers = await ctx.db
        .query("crisisBuzzers")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .order("desc")
        .collect()
    }

    return Promise.all(
      buzzers.map(async (b: any) => {
        const crisis: any = await ctx.db.get(b.crisisCommitteeId)
        return {
          _id: b._id,
          crisisCommitteeId: b.crisisCommitteeId,
          crisisName: crisis?.description ?? "",
          type: b.type,
          title: b.title,
          message: b.message,
          triggeredAt: b.triggeredAt,
          acknowledged: b.acknowledged,
        }
      }),
    )
  },
})
