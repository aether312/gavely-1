import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  // ─── Users (all roles) ────────────────────────────────────────
  users: defineTable({
    name: v.string(),
    username: v.string(),
    role: v.union(
      v.literal("super_admin"),
      v.literal("secretariat"),
      v.literal("head_oc"),
      v.literal("organizing_committee"),
      v.literal("chair"),
      v.literal("vice_chair"),
      v.literal("delegate"),
    ),
    passwordHash: v.string(),
    delegateId: v.optional(v.id("delegates")),
    committeeId: v.optional(v.id("committees")),
    isActive: v.boolean(),
    passwordChanged: v.optional(v.boolean()),
  })
    .index("by_role", ["role"])
    .index("by_username", ["username"])
    .index("by_committee", ["committeeId"]),

  // ─── Auth Sessions (login tokens) ─────────────────────────────
  authSessions: defineTable({
    userId: v.id("users"),
    token: v.string(),
    expiresAt: v.number(),
  })
    .index("by_token", ["token"])
    .index("by_user", ["userId"]),

  // ─── Committees ──────────────────────────────────────────────
  committees: defineTable({
    name: v.string(),
    shortName: v.string(),
    description: v.optional(v.string()),
    chairId: v.optional(v.id("users")),
    viceChairId: v.optional(v.id("users")),
    room: v.optional(v.string()),
    isCrisis: v.boolean(),
    isActive: v.boolean(),
  })
    .index("by_active", ["isActive"]),

  // ─── Delegates ───────────────────────────────────────────────
  delegates: defineTable({
    name: v.string(),
    country: v.string(),
    countryCode: v.string(),
    committeeId: v.id("committees"),
    userId: v.optional(v.id("users")),
    uniqueId: v.string(),
    photoUrl: v.optional(v.string()),
  })
    .index("by_committee", ["committeeId"])
    .index("by_uniqueId", ["uniqueId"]),

  // ─── Conference Sessions (time slots) ────────────────────────
  conferenceSessions: defineTable({
    name: v.string(),
    date: v.string(),
    startTime: v.string(),
    endTime: v.optional(v.string()),
    isActive: v.boolean(),
  })
    .index("by_date", ["date"])
    .index("by_active", ["isActive"]),

  // ─── Attendance (QR check-in / roll call) ────────────────────
  attendance: defineTable({
    delegateId: v.id("delegates"),
    sessionId: v.id("conferenceSessions"),
    status: v.union(
      v.literal("present"),
      v.literal("present_and_voting"),
      v.literal("absent"),
    ),
    markedById: v.id("users"),
    timestamp: v.number(),
    method: v.union(v.literal("qr"), v.literal("roll_call"), v.literal("manual")),
  })
    .index("by_delegate", ["delegateId"])
    .index("by_session", ["sessionId"])
    .index("by_delegate_session", ["delegateId", "sessionId"]),

  // ─── Speeches ────────────────────────────────────────────────
  speeches: defineTable({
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
    timestamp: v.number(),
    recordedById: v.id("users"),
  })
    .index("by_delegate", ["delegateId"])
    .index("by_committee", ["committeeId"])
    .index("by_session", ["sessionId"])
    .index("by_committee_session", ["committeeId", "sessionId"]),

  // ─── Motions ─────────────────────────────────────────────────
  motions: defineTable({
    committeeId: v.id("committees"),
    sessionId: v.id("conferenceSessions"),
    motionType: v.string(),
    proposedById: v.id("delegates"),
    result: v.union(
      v.literal("pending"),
      v.literal("passed"),
      v.literal("failed"),
    ),
    timestamp: v.number(),
    notes: v.optional(v.string()),
  })
    .index("by_committee", ["committeeId"])
    .index("by_session", ["sessionId"])
    .index("by_committee_session", ["committeeId", "sessionId"]),

  // ─── Scoring Schemes (dynamic categories per committee) ─────
  scoringSchemes: defineTable({
    committeeId: v.id("committees"),
    categories: v.array(
      v.object({
        key: v.string(),
        label: v.string(),
        icon: v.optional(v.string()),
        maxMarks: v.optional(v.number()),
      }),
    ),
  })
    .index("by_committee", ["committeeId"]),

  // ─── Scores ──────────────────────────────────────────────────
  scores: defineTable({
    delegateId: v.id("delegates"),
    committeeId: v.id("committees"),
    category: v.string(),
    score: v.number(),
    scoredById: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_delegate", ["delegateId"])
    .index("by_committee", ["committeeId"])
    .index("by_delegate_category", ["delegateId", "category"]),

  // ─── Chair Notes ─────────────────────────────────────────────
  chairNotes: defineTable({
    delegateId: v.id("delegates"),
    committeeId: v.id("committees"),
    content: v.string(),
    createdById: v.id("users"),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_delegate", ["delegateId"])
    .index("by_committee", ["committeeId"]),

  // ─── Announcements ───────────────────────────────────────────
  announcements: defineTable({
    title: v.string(),
    content: v.string(),
    createdById: v.id("users"),
    target: v.union(
      v.literal("all"),
      v.literal("committee"),
      v.literal("chairs"),
    ),
    committeeId: v.optional(v.id("committees")),
    createdAt: v.number(),
  })
    .index("by_target", ["target"])
    .index("by_committee", ["committeeId"])
    .index("by_created", ["createdAt"]),

  // ─── Committee Timers (current state per committee) ──────────
  committeeTimers: defineTable({
    committeeId: v.id("committees"),
    isRunning: v.boolean(),
    speechType: v.union(
      v.literal("gsl"),
      v.literal("moderated_caucus"),
      v.literal("custom"),
    ),
    duration: v.number(),
    elapsed: v.number(),
    speakerId: v.optional(v.id("delegates")),
    startedAt: v.optional(v.number()),
    pausedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_committee", ["committeeId"]),

  // ─── Crisis Committees ───────────────────────────────────────
  crisisCommittees: defineTable({
    committeeId: v.id("committees"),
    isActive: v.boolean(),
    description: v.optional(v.string()),
  })
    .index("by_committee", ["committeeId"]),

  // ─── Crisis Directives ───────────────────────────────────────
  crisisDirectives: defineTable({
    crisisCommitteeId: v.id("crisisCommittees"),
    title: v.string(),
    content: v.string(),
    submittedById: v.id("delegates"),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("rejected"),
    ),
    reviewedById: v.optional(v.id("users")),
    createdAt: v.number(),
    reviewedAt: v.optional(v.number()),
  })
    .index("by_crisis_committee", ["crisisCommitteeId"])
    .index("by_status", ["status"]),

  // ─── Committee Sessions (which committees are assigned to which sessions) ──
  committeeSessions: defineTable({
    committeeId: v.id("committees"),
    sessionId: v.id("conferenceSessions"),
  })
    .index("by_committee", ["committeeId"])
    .index("by_session", ["sessionId"])
    .index("by_committee_session", ["committeeId", "sessionId"]),

  // ─── OC Assignments (which OC member is assigned to which committee) ──
  ocAssignments: defineTable({
    userId: v.id("users"),
    committeeId: v.id("committees"),
  })
    .index("by_user", ["userId"])
    .index("by_committee", ["committeeId"]),

  // ─── OC Calls (delegate requests OC assistance) ────────────
  ocCalls: defineTable({
    delegateId: v.id("delegates"),
    committeeId: v.id("committees"),
    status: v.union(
      v.literal("pending"),
      v.literal("acknowledged"),
      v.literal("resolved"),
    ),
    message: v.optional(v.string()),
    createdAt: v.number(),
    resolvedAt: v.optional(v.number()),
    resolvedById: v.optional(v.id("users")),
  })
    .index("by_committee", ["committeeId"])
    .index("by_status", ["status"])
    .index("by_delegate", ["delegateId"]),

  // ─── Crisis Buzzers (real-time alerts for EB) ────────────────
  crisisBuzzers: defineTable({
    crisisCommitteeId: v.id("crisisCommittees"),
    committeeId: v.id("committees"),
    type: v.string(),
    title: v.string(),
    message: v.string(),
    triggeredAt: v.number(),
    acknowledged: v.boolean(),
  })
    .index("by_crisis_committee", ["crisisCommitteeId"])
    .index("by_committee", ["committeeId"])
    .index("by_acknowledged", ["acknowledged"]),

  // ─── Crisis Updates ──────────────────────────────────────────
  crisisUpdates: defineTable({
    crisisCommitteeId: v.id("crisisCommittees"),
    title: v.string(),
    content: v.string(),
    publishedById: v.id("users"),
    createdAt: v.number(),
  })
    .index("by_crisis_committee", ["crisisCommitteeId"]),

  // ─── Character Sheets (Crisis) ───────────────────────────────
  characterSheets: defineTable({
    delegateId: v.id("delegates"),
    crisisCommitteeId: v.id("crisisCommittees"),
    characterName: v.string(),
    role: v.string(),
    abilities: v.string(),
    portfolio: v.optional(v.string()),
  })
    .index("by_delegate", ["delegateId"])
    .index("by_crisis_committee", ["crisisCommitteeId"]),
})
