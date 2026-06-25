// @ts-nocheck — one-time seed script for OC members from the PDF
import { internalMutation } from "./_generated/server"

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest("SHA-256", data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
}

export const seedOC = internalMutation({
  handler: async (ctx) => {
    const ocHash = await hashPassword("mismun2026")
    const chairHash = await hashPassword("chair123")
    const delegateHash = await hashPassword("delegate123")

    // ─── Preload all existing committees ─────────────────────────
    const allCommittees = await ctx.db.query("committees").collect()
    const committeeByShortName: Record<string, string> = {}
    for (const c of allCommittees) {
      committeeByShortName[c.shortName] = c._id
    }

    async function getOrCreateCommittee(
      shortName: string,
      fullName: string,
      isCrisis = false,
    ): Promise<string> {
      if (committeeByShortName[shortName]) return committeeByShortName[shortName]

      const id = await ctx.db.insert("committees", {
        name: fullName,
        shortName,
        description: `${fullName}`,
        isCrisis,
        isActive: true,
      })
      committeeByShortName[shortName] = id
      return id
    }

    // ─── Ensure all committees exist ────────────────────────────
    const hccId   = await getOrCreateCommittee("HCC", "Historical Crisis Committee", true)
    const fiaId   = await getOrCreateCommittee("FIA", "Future Innovations Assembly")
    const jcc1Id  = await getOrCreateCommittee("JCC-1", "Joint Crisis Committee - 1", true)
    const jcc2Id  = await getOrCreateCommittee("JCC-2", "Joint Crisis Committee - 2", true)
    const unhrcId = await getOrCreateCommittee("UNHRC", "United Nations Human Rights Council")
    const unscId  = await getOrCreateCommittee("UNSC", "United Nations Security Council", true)
    const disecId = await getOrCreateCommittee("DISEC", "Disarmament and International Security Committee")
    const icaoId  = await getOrCreateCommittee("ICAO", "International Civil Aviation Organization")
    const aippmId = await getOrCreateCommittee("AIPPM", "All India Political Parties Meet")
    const ipId    = await getOrCreateCommittee("IP", "International Press")
    const nptId   = await getOrCreateCommittee("NPT Revcon", "NPT Review Conference")

    // ─── Helper: create OC user ────────────────────────────────
    async function createOC(name: string, username: string, committeeId: string) {
      const existingUser = await ctx.db
        .query("users")
        .withIndex("by_username", (q) => q.eq("username", username.toLowerCase().trim()))
        .first()
      if (existingUser) {
        await ctx.db.patch(existingUser._id, { role: "organizing_committee", isActive: true })
        const existingAssignment = await ctx.db
          .query("ocAssignments")
          .withIndex("by_user", (q) => q.eq("userId", existingUser._id))
          .first()
        if (!existingAssignment) {
          await ctx.db.insert("ocAssignments", { userId: existingUser._id, committeeId })
        }
        return existingUser._id
      }

      const userId = await ctx.db.insert("users", {
        name,
        username,
        role: "organizing_committee",
        passwordHash: ocHash,
        isActive: true,
        passwordChanged: false,
      })

      await ctx.db.insert("ocAssignments", { userId, committeeId })
      return userId
    }

    // ─── Seed all OC members from the PDF ──────────────────────
    const ocMembers = [
      { name: "Gurgeet",       username: "gurgeet_oc",    committeeId: hccId },
      { name: "Rithwik",       username: "rithwik_oc",    committeeId: fiaId },
      { name: "Shruti",        username: "shruti_oc",     committeeId: fiaId },
      { name: "Yashasvi",      username: "yashasvi_oc",   committeeId: hccId },
      { name: "Zoowariya",     username: "zoowariya_oc",  committeeId: jcc2Id },
      { name: "Amina",         username: "amina_oc",      committeeId: jcc1Id },
      { name: "Arohi",         username: "arohi_oc",      committeeId: unscId },
      { name: "Ishitha",       username: "ishitha_oc",    committeeId: jcc2Id },
      { name: "Suchita",       username: "suchita_oc",    committeeId: unscId },
      { name: "Trishala",      username: "trishala_oc",   committeeId: jcc1Id },
      { name: "Anvitha",       username: "anvitha_oc",    committeeId: unhrcId },
      { name: "Heet",          username: "heet_oc",       committeeId: icaoId },
      { name: "Kshetra",       username: "kshetra_oc",    committeeId: unhrcId },
      { name: "Sharanya",      username: "sharanya_oc",   committeeId: aippmId },
      { name: "Srikruti",      username: "srikruti_oc",   committeeId: aippmId },
      { name: "Tanisha",       username: "tanisha_oc",    committeeId: disecId },
      { name: "Meenakshi",     username: "meenakshi_oc",  committeeId: disecId },
      { name: "Naisha",        username: "naisha_oc",     committeeId: ipId },
      { name: "Reshmi",        username: "reshmi_oc",     committeeId: disecId },
      { name: "Sarah",         username: "sarah_oc",      committeeId: ipId },
      { name: "Devi Akshaya",  username: "devi_akshaya_oc", committeeId: nptId },
      { name: "Akshara",       username: "akshara_oc",    committeeId: nptId },
      { name: "Mrinmayi",      username: "mrinmayi_oc",   committeeId: unhrcId },
      { name: "Samriddhi",     username: "samriddhi_oc",  committeeId: fiaId },
      { name: "Shreshta",      username: "shreshta_oc",   committeeId: aippmId },
      { name: "Sudeepti",      username: "sudeepti_oc",   committeeId: icaoId },
    ]

    for (const oc of ocMembers) {
      await createOC(oc.name, oc.username, oc.committeeId)
    }

    // ─── Create test accounts ──────────────────────────────────

    // Test Chair (for HCC committee)
    const testChairUsername = "testchair"
    let testChair = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", testChairUsername))
      .first()
    if (!testChair) {
      const testChairId = await ctx.db.insert("users", {
        name: "Test Chair",
        username: testChairUsername,
        role: "chair",
        passwordHash: chairHash,
        committeeId: hccId,
        isActive: true,
        passwordChanged: false,
      })
      await ctx.db.patch(hccId, { chairId: testChairId })
    } else {
      await ctx.db.patch(testChair._id, { role: "chair", committeeId: hccId, isActive: true })
      await ctx.db.patch(hccId, { chairId: testChair._id })
    }

    // Test Delegate (for HCC committee)
    const testDelegateUniqueId = "testdelegate"
    let testDelUser = await ctx.db
      .query("users")
      .withIndex("by_username", (q) => q.eq("username", testDelegateUniqueId))
      .first()
    if (!testDelUser) {
      const testDelegateId = await ctx.db.insert("delegates", {
        name: "Test Delegate",
        country: "Testland",
        countryCode: "xx",
        committeeId: hccId,
        uniqueId: testDelegateUniqueId,
      })
      const testDelUserId = await ctx.db.insert("users", {
        name: "Test Delegate",
        username: testDelegateUniqueId,
        role: "delegate",
        passwordHash: delegateHash,
        delegateId: testDelegateId,
        committeeId: hccId,
        isActive: true,
        passwordChanged: false,
      })
      await ctx.db.patch(testDelegateId, { userId: testDelUserId })
    }

    return {
      status: "completed",
      ocMembersCount: ocMembers.length,
    }
  },
})
