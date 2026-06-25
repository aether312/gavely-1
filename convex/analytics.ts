import { v } from "convex/values"
import { query } from "./_generated/server"
import { requireRole } from "./auth"

export const getSecretariatOverview = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, ["super_admin", "secretariat", "head_oc", "organizing_committee"])

    const [users, committees, delegates, allAttendance, allSpeeches, sessions] =
      await Promise.all([
        ctx.db.query("users").collect(),
        ctx.db.query("committees").collect(),
        ctx.db.query("delegates").collect(),
        ctx.db.query("attendance").collect(),
        ctx.db.query("speeches").collect(),
        ctx.db
          .query("conferenceSessions")
          .withIndex("by_active", (q) => q.eq("isActive", true))
          .collect(),
      ])

    const totalDelegates = users.filter((u) => u.role === "delegate").length
    const activeCommittees = committees.filter((c) => c.isActive).length
    const totalSpeeches = allSpeeches.length
    const totalSpeakingTime = allSpeeches.reduce((sum, s) => sum + s.duration, 0)

    // Attendance rate
    const presentCount = allAttendance.filter(
      (a) => a.status === "present" || a.status === "present_and_voting",
    ).length
    const attendanceRate =
      allAttendance.length > 0
        ? Math.round((presentCount / allAttendance.length) * 100)
        : 0

    // Most active delegates
    const speechCounts: Record<string, number> = {}
    for (const s of allSpeeches) {
      speechCounts[s.delegateId.toString()] =
        (speechCounts[s.delegateId.toString()] || 0) + 1
    }

    const topDelegates = await Promise.all(
      Object.entries(speechCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(async ([delegateId, count]) => {
          const delegate: any = await ctx.db.get(delegateId as any)
          const committee: any = delegate?.committeeId ? await ctx.db.get(delegate.committeeId) : null
          return {
            country: delegate?.country ?? "Unknown",
            countryCode: delegate?.countryCode ?? "unknown",
            committee: committee?.shortName ?? committee?.name ?? "Unknown",
            speeches: count,
          }
        }),
    )

    // Committee breakdown
    const committeeBreakdown = await Promise.all(
      committees.filter((c) => c.isActive).map(async (c) => {
        const committeeDelegates = delegates.filter(
          (d) => d.committeeId.toString() === c._id.toString(),
        )
        const committeeSpeeches = allSpeeches.filter(
          (s) => s.committeeId.toString() === c._id.toString(),
        )
        const committeeAttendance = allAttendance.filter((a) => {
          const d = delegates.find((del) => del._id.toString() === a.delegateId.toString())
          return d?.committeeId.toString() === c._id.toString()
        })
        const committeePresent = committeeAttendance.filter(
          (a) => a.status === "present" || a.status === "present_and_voting",
        ).length

        return {
          id: c._id,
          name: c.shortName,
          delegateCount: committeeDelegates.length,
          speechCount: committeeSpeeches.length,
          attendanceRate: committeeAttendance.length > 0
            ? Math.round((committeePresent / committeeAttendance.length) * 100)
            : 0,
        }
      }),
    )

    return {
      totalDelegates,
      activeCommittees,
      totalSpeeches,
      totalSpeakingTime,
      attendanceRate,
      presentCount,
      totalAttendanceRecords: allAttendance.length,
      activeSessions: sessions.length,
      topDelegates,
      committeeBreakdown,
    }
  },
})

export const getCommitteeAnalytics = query({
  args: {
    token: v.string(),
    committeeId: v.id("committees"),
  },
  handler: async (ctx, args) => {
    await requireRole(ctx, args.token, [
      "super_admin",
      "secretariat",
      "chair",
      "vice_chair",
      "head_oc",
      "organizing_committee",
    ])

    const [speeches, motions, delegates] = await Promise.all([
      ctx.db
        .query("speeches")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .collect(),
      ctx.db
        .query("motions")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .collect(),
      ctx.db
        .query("delegates")
        .withIndex("by_committee", (q) => q.eq("committeeId", args.committeeId))
        .collect(),
    ])

    // Speech type breakdown
    const speechTypeBreakdown: Record<string, number> = {}
    for (const s of speeches) {
      speechTypeBreakdown[s.speechType] = (speechTypeBreakdown[s.speechType] || 0) + 1
    }

    // Motion results
    const motionResults: Record<string, number> = { pending: 0, passed: 0, failed: 0 }
    for (const m of motions) {
      motionResults[m.result]++
    }

    // Delegate activity
    const delegateActivity = delegates.map((d) => {
      const delSpeeches = speeches.filter(
        (s) => s.delegateId.toString() === d._id.toString(),
      )
      return {
        country: d.country,
        countryCode: d.countryCode,
        speeches: delSpeeches.length,
        totalTime: delSpeeches.reduce((sum, s) => sum + s.duration, 0),
      }
    })

    return {
      totalSpeeches: speeches.length,
      totalSpeakingTime: speeches.reduce((sum, s) => sum + s.duration, 0),
      totalMotions: motions.length,
      speechTypeBreakdown,
      motionResults,
      delegateActivity: delegateActivity.sort((a, b) => b.speeches - a.speeches),
    }
  },
})
