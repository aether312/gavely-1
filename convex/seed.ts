// @ts-nocheck — one-time seed script
import { internalMutation } from "./_generated/server"

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest("SHA-256", data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
}

export const seed = internalMutation({
  handler: async (ctx) => {
    // Check if already seeded
    const existing = await ctx.db.query("users").first()
    if (existing) return { status: "already_seeded" }

    const adminHash = await hashPassword("admin123")
    const chairHash = await hashPassword("chair123")
    const delegateHash = await hashPassword("delegate123")

    // ─── Committees ─────────────────────────────────────────
    const unhrcId = await ctx.db.insert("committees", {
      name: "United Nations Human Rights Council",
      shortName: "UNHRC",
      description: "Promoting and protecting human rights worldwide",
      isCrisis: false,
      isActive: true,
    })

    const unscId = await ctx.db.insert("committees", {
      name: "United Nations Security Council",
      shortName: "UNSC",
      description: "Maintaining international peace and security",
      isCrisis: true,
      isActive: true,
    })

    const whoId = await ctx.db.insert("committees", {
      name: "World Health Organization",
      shortName: "WHO",
      description: "Global health governance and response",
      isCrisis: false,
      isActive: true,
    })

    const disecId = await ctx.db.insert("committees", {
      name: "Disarmament and International Security Committee",
      shortName: "DISEC",
      description: "Disarmament and international security matters",
      isCrisis: false,
      isActive: true,
    })

    // ─── Users ──────────────────────────────────────────────
    const superAdminId = await ctx.db.insert("users", {
      name: "Super Admin",
      username: "admin",
      role: "super_admin",
      passwordHash: adminHash,
      isActive: true,
      passwordChanged: false,
    })

    const secGenId = await ctx.db.insert("users", {
      name: "Secretary General",
      username: "sg",
      role: "secretariat",
      passwordHash: adminHash,
      isActive: true,
      passwordChanged: false,
    })

    const dsgId = await ctx.db.insert("users", {
      name: "Deputy Secretary General",
      username: "dsg",
      role: "secretariat",
      passwordHash: adminHash,
      isActive: true,
      passwordChanged: false,
    })

    // Chairs
    const unhrcChairId = await ctx.db.insert("users", {
      name: "Alice Johnson",
      username: "alice",
      role: "chair",
      passwordHash: chairHash,
      committeeId: unhrcId,
      isActive: true,
      passwordChanged: false,
    })

    const unscChairId = await ctx.db.insert("users", {
      name: "Bob Smith",
      username: "bob",
      role: "chair",
      passwordHash: chairHash,
      committeeId: unscId,
      isActive: true,
      passwordChanged: false,
    })

    const whoChairId = await ctx.db.insert("users", {
      name: "Carol Davis",
      username: "carol",
      role: "chair",
      passwordHash: chairHash,
      committeeId: whoId,
      isActive: true,
      passwordChanged: false,
    })

    // ─── Head of OC ──────────────────────────────────────────
    const headOCId = await ctx.db.insert("users", {
      name: "Sarah Chen",
      username: "sarah",
      role: "head_oc",
      passwordHash: chairHash,
      isActive: true,
      passwordChanged: false,
    })

    // ─── OC Members ─────────────────────────────────────────
    const ocUNHRCId = await ctx.db.insert("users", {
      name: "Mike Rodriguez",
      username: "mike",
      role: "organizing_committee",
      passwordHash: chairHash,
      isActive: true,
      passwordChanged: false,
    })

    const ocUNSCId = await ctx.db.insert("users", {
      name: "Priya Patel",
      username: "priya",
      role: "organizing_committee",
      passwordHash: chairHash,
      isActive: true,
      passwordChanged: false,
    })

    const disecChairId = await ctx.db.insert("users", {
      name: "David Lee",
      username: "david",
      role: "chair",
      passwordHash: chairHash,
      committeeId: disecId,
      isActive: true,
      passwordChanged: false,
    })

    // Vice Chairs
    const unhrcVcId = await ctx.db.insert("users", {
      name: "Eva Martinez",
      username: "eva",
      role: "vice_chair",
      passwordHash: chairHash,
      committeeId: unhrcId,
      isActive: true,
      passwordChanged: false,
    })

    // ─── Delegates (UNHRC) ──────────────────────────────────
    const delegates = [
      { name: "Aarav Sharma", country: "India", countryCode: "in", uniqueId: "india-aarav", committeeId: unhrcId },
      { name: "John Smith", country: "USA", countryCode: "us", uniqueId: "usa-john", committeeId: unhrcId },
      { name: "Yuki Tanaka", country: "Japan", countryCode: "jp", uniqueId: "japan-yuki", committeeId: unhrcId },
      { name: "Maria Garcia", country: "Spain", countryCode: "es", uniqueId: "spain-maria", committeeId: unhrcId },
      { name: "Fatima Al-Rashid", country: "UAE", countryCode: "ae", uniqueId: "uae-fatima", committeeId: unhrcId },
      { name: "Lucas Dubois", country: "France", countryCode: "fr", uniqueId: "france-lucas", committeeId: unhrcId },
      { name: "Olga Petrova", country: "Russia", countryCode: "ru", uniqueId: "russia-olga", committeeId: unhrcId },
      { name: "Wei Zhang", country: "China", countryCode: "cn", uniqueId: "china-wei", committeeId: unhrcId },
      { name: "Amara Okafor", country: "Nigeria", countryCode: "ng", uniqueId: "nigeria-amara", committeeId: unhrcId },
      { name: "Pedro Silva", country: "Brazil", countryCode: "br", uniqueId: "brazil-pedro", committeeId: unhrcId },
      // UNSC delegates
      { name: "James Wilson", country: "UK", countryCode: "gb", uniqueId: "uk-james", committeeId: unscId },
      { name: "Pierre Laurent", country: "France", countryCode: "fr", uniqueId: "france-pierre", committeeId: unscId },
      { name: "Li Hu", country: "China", countryCode: "cn", uniqueId: "china-li", committeeId: unscId },
      // WHO delegates
      { name: "Anna Kova", country: "Germany", countryCode: "de", uniqueId: "germany-anna", committeeId: whoId },
      { name: "Sofia Ricci", country: "Italy", countryCode: "it", uniqueId: "italy-sofia", committeeId: whoId },
      { name: "Raj Patel", country: "India", countryCode: "in", uniqueId: "india-raj", committeeId: whoId },
      // DISEC delegates
      { name: "Omar Hassan", country: "Egypt", countryCode: "eg", uniqueId: "egypt-omar", committeeId: disecId },
      { name: "Minji Kim", country: "South Korea", countryCode: "kr", uniqueId: "korea-minji", committeeId: disecId },
      { name: "Liam O'Brien", country: "Ireland", countryCode: "ie", uniqueId: "ireland-liam", committeeId: disecId },
    ]

    for (const d of delegates) {
      const delegateId = await ctx.db.insert("delegates", d)
      const userId = await ctx.db.insert("users", {
        name: d.name,
        username: d.uniqueId,
        role: "delegate",
        passwordHash: delegateHash,
        delegateId,
        committeeId: d.committeeId,
        isActive: true,
        passwordChanged: false,
      })
      await ctx.db.patch(delegateId, { userId })
    }

    // ─── Update Chairs ──────────────────────────────────────
    await ctx.db.patch(unhrcId, { chairId: unhrcChairId, viceChairId: unhrcVcId })
    await ctx.db.patch(unscId, { chairId: unscChairId })
    await ctx.db.patch(whoId, { chairId: whoChairId })
    await ctx.db.patch(disecId, { chairId: disecChairId })

    // ─── OC Assignments ─────────────────────────────────────
    await ctx.db.insert("ocAssignments", { userId: ocUNHRCId, committeeId: unhrcId })
    await ctx.db.insert("ocAssignments", { userId: ocUNSCId, committeeId: unscId })

    // ─── Conference Sessions ────────────────────────────────
    await ctx.db.insert("conferenceSessions", {
      name: "Day 1 — Morning",
      date: "2026-06-22",
      startTime: "09:00",
      endTime: "12:30",
      isActive: true,
    })
    await ctx.db.insert("conferenceSessions", {
      name: "Day 1 — Afternoon",
      date: "2026-06-22",
      startTime: "14:00",
      endTime: "17:30",
      isActive: true,
    })
    await ctx.db.insert("conferenceSessions", {
      name: "Day 2 — Morning",
      date: "2026-06-23",
      startTime: "09:00",
      endTime: "12:30",
      isActive: true,
    })
    await ctx.db.insert("conferenceSessions", {
      name: "Day 2 — Afternoon",
      date: "2026-06-23",
      startTime: "14:00",
      endTime: "17:30",
      isActive: true,
    })

    return {
      status: "seeded",
      committees: {
        unhrc: unhrcId,
        unsc: unscId,
        who: whoId,
        disec: disecId,
      },
      usersCreated: delegates.length + 7,
    }
  },
})
