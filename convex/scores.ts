import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { requireCommitteeAccess, requireRole } from "./auth"

// ─── Default scheme (used when committee has no custom scheme) ─

export const DEFAULT_CATEGORIES = [
  { key: "research", label: "Research", icon: "ri-book-line", maxMarks: 100 },
  { key: "diplomacy", label: "Diplomacy", icon: "ri-handshake-line", maxMarks: 100 },
  { key: "speaking", label: "Speaking", icon: "ri-question-answer-line", maxMarks: 100 },
  { key: "participation", label: "Participation", icon: "ri-group-line", maxMarks: 100 },
  { key: "negotiation", label: "Negotiation", icon: "ri-scales-line", maxMarks: 100 },
]

// ─── Scoring Scheme Management ─────────────────────────────────

export const getScheme = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const scheme = await ctx.db
      .query("scoringSchemes")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()

    return scheme?.categories ?? DEFAULT_CATEGORIES
  },
})

export const saveScheme = mutation({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
    categories: v.array(
      v.object({
        key: v.string(),
        label: v.string(),
        icon: v.optional(v.string()),
        maxMarks: v.optional(v.number()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    // Allow chairs and vice chairs to edit their committee's scheme
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    if (args.categories.length === 0) {
      throw new Error("At least one category is required")
    }
    for (const cat of args.categories) {
      if (cat.key.length < 1 || cat.label.length < 1) {
        throw new Error("Category key and label are required")
      }
    }

    const existing = await ctx.db
      .query("scoringSchemes")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()

    if (existing) {
      await ctx.db.patch(existing._id, { categories: args.categories })
      return { status: "updated" }
    }

    await ctx.db.insert("scoringSchemes", {
      committeeId: args.committeeId,
      categories: args.categories,
    })
    return { status: "created" }
  },
})

// ─── Score Mutations ──────────────────────────────────────────

export const setScore = mutation({
  args: {
    token: v.string(),
    delegateId: v.id("delegates"),
    committeeId: v.id("committees"),
    category: v.string(),
    score: v.number(),
  },
  handler: async (ctx, args) => {
    const { user } = await requireCommitteeAccess(ctx, args.token, args.committeeId)

    // Look up scheme to get dynamic maxMarks for this category
    const scheme = await ctx.db
      .query("scoringSchemes")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()
    const categories = scheme?.categories ?? DEFAULT_CATEGORIES
    const catDef = categories.find((c: any) => c.key === args.category)
    const maxMarks = catDef?.maxMarks ?? 100

    if (args.score < 0 || args.score > maxMarks) {
      throw new Error(`Score must be between 0 and ${maxMarks}`)
    }

    const existing = await ctx.db
      .query("scores")
      .withIndex("by_delegate_category", (q) =>
        q.eq("delegateId", args.delegateId).eq("category", args.category),
      )
      .first()

    const now = Date.now()

    if (existing) {
      await ctx.db.patch(existing._id, {
        score: args.score,
        scoredById: user._id,
        updatedAt: now,
      })
      return { status: "updated", id: existing._id }
    }

    const id = await ctx.db.insert("scores", {
      delegateId: args.delegateId,
      committeeId: args.committeeId,
      category: args.category,
      score: args.score,
      scoredById: user._id,
      createdAt: now,
      updatedAt: now,
    })

    return { status: "created", id }
  },
})

// ─── Queries (use dynamic scheme) ─────────────────────────────

export const getSchemeOrDefault = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const scheme = await ctx.db
      .query("scoringSchemes")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .first()

    return scheme?.categories ?? DEFAULT_CATEGORIES
  },
})

export const getByCommittee = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const [scores, scheme] = await Promise.all([
      ctx.db
        .query("scores")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .collect(),
      ctx.db
        .query("scoringSchemes")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .first(),
    ])

    const delegates = await ctx.db
      .query("delegates")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .collect()

    const categories = scheme?.categories ?? DEFAULT_CATEGORIES

    return delegates.map((d) => {
      const delegateScores = scores.filter(
        (s) => s.delegateId.toString() === d._id.toString(),
      )

      const scoreMap: Record<string, number> = {}
      let total = 0
      let totalPossible = 0
      for (const cat of categories) {
        const s = delegateScores.find((s) => s.category === cat.key)
        scoreMap[cat.key] = s?.score ?? 0
        total += s?.score ?? 0
        totalPossible += cat.maxMarks ?? 100
      }

      return {
        delegateId: d._id,
        name: d.name,
        country: d.country,
        countryCode: d.countryCode,
        ...scoreMap,
        total,
        totalPossible,
        average: categories.length > 0 ? Math.round(total / categories.length) : 0,
        scores: delegateScores,
      }
    })
  },
})

export const getRanking = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    await requireCommitteeAccess(ctx, args.token, args.committeeId)

    const [scores, scheme] = await Promise.all([
      ctx.db
        .query("scores")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .collect(),
      ctx.db
        .query("scoringSchemes")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .first(),
    ])

    const delegates = await ctx.db
      .query("delegates")
      .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
      .collect()

    const categories = scheme?.categories ?? DEFAULT_CATEGORIES

    const data = delegates.map((d: any) => {
      const delegateScores = scores.filter(
        (s: any) => s.delegateId.toString() === d._id.toString(),
      )

      const scoreMap: Record<string, number> = {}
      let total = 0
      let totalPossible = 0
      for (const cat of categories) {
        const s = delegateScores.find((s: any) => s.category === cat.key)
        scoreMap[cat.key] = s?.score ?? 0
        total += s?.score ?? 0
        totalPossible += cat.maxMarks ?? 100
      }

      return {
        delegateId: d._id,
        name: d.name,
        country: d.country,
        countryCode: d.countryCode,
        ...scoreMap,
        total,
        totalPossible,
        average: categories.length > 0 ? Math.round(total / categories.length) : 0,
        scores: delegateScores,
      }
    })

    return data
      .sort((a: any, b: any) => b.total - a.total)
      .map((d: any, i: number) => ({ ...d, rank: i + 1 }))
  },
})
