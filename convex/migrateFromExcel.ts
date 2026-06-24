// @ts-nocheck — one-time migration script
import { internalMutation } from "./_generated/server"

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest("SHA-256", data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
}

function makeId(...parts: (string | undefined | null)[]): string {
  return parts
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
}

export const migrate = internalMutation({
  handler: async (ctx) => {
    // ─── Clear all existing data ──────────────────────────────
    const existingUsers = await ctx.db.query("users").collect()
    for (const u of existingUsers) await ctx.db.delete(u._id)

    const existingDelegates = await ctx.db.query("delegates").collect()
    for (const d of existingDelegates) await ctx.db.delete(d._id)

    const existingCommittees = await ctx.db.query("committees").collect()
    for (const c of existingCommittees) await ctx.db.delete(c._id)

    const existingSessions = await ctx.db.query("conferenceSessions").collect()
    for (const s of existingSessions) await ctx.db.delete(s._id)

    const existingAssignments = await ctx.db.query("ocAssignments").collect()
    for (const a of existingAssignments) await ctx.db.delete(a._id)

    const existingScores = await ctx.db.query("scores").collect()
    for (const s of existingScores) await ctx.db.delete(s._id)

    const existingSpeeches = await ctx.db.query("speeches").collect()
    for (const s of existingSpeeches) await ctx.db.delete(s._id)

    const existingMotions = await ctx.db.query("motions").collect()
    for (const m of existingMotions) await ctx.db.delete(m._id)

    const existingAttendance = await ctx.db.query("attendance").collect()
    for (const a of existingAttendance) await ctx.db.delete(a._id)

    const existingNotes = await ctx.db.query("chairNotes").collect()
    for (const n of existingNotes) await ctx.db.delete(n._id)

    const existingAnnouncements = await ctx.db.query("announcements").collect()
    for (const a of existingAnnouncements) await ctx.db.delete(a._id)

    const existingTimers = await ctx.db.query("committeeTimers").collect()
    for (const t of existingTimers) await ctx.db.delete(t._id)

    const existingCrisis = await ctx.db.query("crisisCommittees").collect()
    for (const c of existingCrisis) await ctx.db.delete(c._id)

    const existingDirectives = await ctx.db.query("crisisDirectives").collect()
    for (const d of existingDirectives) await ctx.db.delete(d._id)

    const existingBuzzers = await ctx.db.query("crisisBuzzers").collect()
    for (const b of existingBuzzers) await ctx.db.delete(b._id)

    const existingUpdates = await ctx.db.query("crisisUpdates").collect()
    for (const u of existingUpdates) await ctx.db.delete(u._id)

    const existingSchemes = await ctx.db.query("scoringSchemes").collect()
    for (const s of existingSchemes) await ctx.db.delete(s._id)

    const existingOCCalls = await ctx.db.query("ocCalls").collect()
    for (const o of existingOCCalls) await ctx.db.delete(o._id)

    const existingSheets = await ctx.db.query("characterSheets").collect()
    for (const s of existingSheets) await ctx.db.delete(s._id)

    const existingSessionsAuth = await ctx.db.query("authSessions").collect()
    for (const s of existingSessionsAuth) await ctx.db.delete(s._id)

    const defaultPass = await hashPassword("mismun2026")

    // ═════════════════════════════════════════════════════════
    // 1. CREATE COMMITTEES
    // ═════════════════════════════════════════════════════════

    const committees: Record<string, Id<"committees">> = {}

    async function createCommittee(
      key: string,
      name: string,
      shortName: string,
      desc: string,
      isCrisis: boolean,
    ) {
      committees[key] = await ctx.db.insert("committees", {
        name,
        shortName,
        description: desc,
        isCrisis,
        isActive: true,
      })
    }

    await createCommittee("unhrc", "United Nations Human Rights Council", "UNHRC", "Promoting and protecting human rights worldwide", false)
    await createCommittee("disec", "Disarmament and International Security Committee", "DISEC", "Disarmament and international security matters", false)
    await createCommittee("aippm", "All India Political Parties Meet", "AIPPM", "Indian parliamentary political debate", false)
    await createCommittee("unsc", "United Nations Security Council", "UNSC", "Maintaining international peace and security", true)
    await createCommittee("icao", "International Civil Aviation Organization", "ICAO", "Global civil aviation standards and cooperation", false)
    await createCommittee("jcc1", "Joint Crisis Committee - 1", "JCC-1", "Indian cabinet crisis committee", true)
    await createCommittee("jcc2", "Joint Crisis Committee - 2", "JCC-2", "Chinese politburo crisis committee", true)
    await createCommittee("fia", "FIA (F1 Commission)", "FIA", "Formula One Commission", false)
    await createCommittee("hcc", "League of Nations - HCC", "HCC", "Historical Crisis Committee: Ogaden War 1977", true)
    await createCommittee("npt", "NPT Review Conference", "NPT Revcon", "Nuclear Non-Proliferation Treaty Review Conference (5+ MUNs Exp)", false)
    await createCommittee("ip", "International Press", "IP", "International Press corps", false)

    // ═════════════════════════════════════════════════════════
    // 2. CHAIRS & CORE-SEC (from List of chairs and core sec.xlsx)
    // ═════════════════════════════════════════════════════════

    const keyToShort: Record<string, string> = {
      disec: "DISEC", unhrc: "UNHRC", unsc: "UNSC", npt: "NPT Revcon",
      fia: "FIA", jcc2: "JCC-2", jcc1: "JCC-1", hcc: "HCC",
      aippm: "AIPPM", icao: "ICAO", ip: "IP",
    }

    const shortToKey: Record<string, string> = {}
    for (const [k, v] of Object.entries(keyToShort)) shortToKey[v] = k

    interface ChairEntry { name: string; role: string; committeeKey?: string }
    interface CoreSecEntry { name: string; role: string }

    const chairs: ChairEntry[] = [
      { name: "Prabir Sharan", role: "vice_chair", committeeKey: "disec" },
      { name: "Eswar Chava", role: "chair", committeeKey: "disec" },
      { name: "Abhyudit Rajesh", role: "vice_chair", committeeKey: "unhrc" },
      { name: "Sai Preethi Polu", role: "chair", committeeKey: "unhrc" },
      { name: "Ritwik Rednam", role: "vice_chair", committeeKey: "unsc" },
      { name: "Ishaan Sharma", role: "chair", committeeKey: "unsc" },
      { name: "MS Meenakshi", role: "vice_chair", committeeKey: "npt" },
      { name: "D Sai Srikar", role: "chair", committeeKey: "npt" },
      { name: "Aarush Kumar Prasad", role: "vice_chair", committeeKey: "fia" },
      { name: "Raunaq Sinha", role: "chair", committeeKey: "fia" },
      { name: "Bhawesh Kushwaha", role: "vice_chair", committeeKey: "jcc2" },
      { name: "Prabhas Adabala", role: "chair", committeeKey: "jcc2" },
      { name: "Dhwithin Padala", role: "vice_chair", committeeKey: "jcc1" },
      { name: "Vishwateja Bollikonda", role: "chair", committeeKey: "jcc1" },
      { name: "Ramanish Thota", role: "vice_chair", committeeKey: "hcc" },
      { name: "Ishaan Poddar", role: "chair", committeeKey: "hcc" },
      { name: "Akshitha Anitha", role: "vice_chair", committeeKey: "aippm" },
      { name: "Sarayu Adepu", role: "vice_chair", committeeKey: "aippm" },
      { name: "Charan Krishna Tejh", role: "chair", committeeKey: "aippm" },
      { name: "Sandilya Srinivas", role: "vice_chair", committeeKey: "icao" },
      { name: "Dhanush Malhotra", role: "chair", committeeKey: "icao" },
      { name: "Srisuhas Kalakonda", role: "chair", committeeKey: "ip" },
      { name: "Srinilaya Bijjala", role: "vice_chair", committeeKey: "ip" },
      { name: "Saraschandra Nethi", role: "chair", committeeKey: "ip" },
    ]

    const coreSec: CoreSecEntry[] = [
      { name: "Karthikeya Budha", role: "super_admin" },
      { name: "K.V.M Mohith", role: "secretariat" },
      { name: "Hemanth Kolla", role: "secretariat" },
      { name: "Ruwan Nalam", role: "secretariat" },
    ]

    // Create core-sec users
    for (const cs of coreSec) {
      const username = makeId(cs.role, cs.name)
      await ctx.db.insert("users", {
        name: cs.name,
        username,
        role: cs.role as "super_admin" | "secretariat",
        passwordHash: defaultPass,
        isActive: true,
        passwordChanged: false,
      })
    }

    // Create chair/vice_chair users and link to committees
    for (const ch of chairs) {
      const cid = committees[ch.committeeKey!]
      const username = makeId(ch.committeeKey!, ch.role, ch.name)
      const userId = await ctx.db.insert("users", {
        name: ch.name,
        username,
        role: ch.role as "chair" | "vice_chair",
        passwordHash: defaultPass,
        committeeId: cid,
        isActive: true,
        passwordChanged: false,
      })
      // Update committee chair/vice chair reference
      const committee = await ctx.db.get(cid)
      if (ch.role === "chair") {
        await ctx.db.patch(cid, { chairId: userId })
      } else {
        // If vice chair already set, skip — only one vice chair slot
        if (!committee?.viceChairId) {
          await ctx.db.patch(cid, { viceChairId: userId })
        }
      }
    }

    // ═════════════════════════════════════════════════════════
    // 3. DELEGATES - UNHRC
    // ═════════════════════════════════════════════════════════

    interface DelegateEntry {
      name: string
      country: string
      countryCode: string
      committeeKey: string
      institution?: string
      phone?: string
      email?: string
    }

    const allDelegates: DelegateEntry[] = []

    // UNHRC
    const unhrcDelegates: DelegateEntry[] = [
      { name: "Vaishno Keerthana", country: "Canada", countryCode: "ca", committeeKey: "unhrc", institution: "Meru" },
      { name: "Zynah Aamir", country: "Czech Republic", countryCode: "cz", committeeKey: "unhrc", institution: "Meru International School" },
      { name: "Krishna koushik", country: "Germany", countryCode: "de", committeeKey: "unhrc", institution: "Meru international school miyapur" },
      { name: "Siri Vindhya", country: "Brazil", countryCode: "br", committeeKey: "unhrc", institution: "Silver Oaks International School" },
      { name: "Maanya", country: "France", countryCode: "fr", committeeKey: "unhrc", institution: "Tatva Global School" },
      { name: "Durga Vardhan Vutla", country: "Japan", countryCode: "jp", committeeKey: "unhrc", institution: "Epistemo Vikas Leadership School" },
      { name: "Kruthik Betha", country: "Saudi Arabia", countryCode: "sa", committeeKey: "unhrc", institution: "Pallavi" },
      { name: "Saanvi Reddy Koppolu", country: "Algeria", countryCode: "dz", committeeKey: "unhrc", institution: "Meru International School" },
      { name: "Avigna reddy police", country: "Bangladesh", countryCode: "bd", committeeKey: "unhrc", institution: "Oakridge" },
      { name: "Lakshita Chelikani", country: "Armenia", countryCode: "am", committeeKey: "unhrc", institution: "Sadhana" },
      { name: "Arjun Maddineni", country: "Cameroon", countryCode: "cm", committeeKey: "unhrc", institution: "Manthan International School" },
      { name: "Aksara.E", country: "Indonesia", countryCode: "id", committeeKey: "unhrc", institution: "Meru International School" },
      { name: "Keesara Hema sai Sri", country: "South Korea", countryCode: "kr", committeeKey: "unhrc", institution: "meru international school" },
      { name: "Aleena Shaik", country: "Lithuania", countryCode: "lt", committeeKey: "unhrc", institution: "Kennedy High the global school" },
      { name: "S. Tawishka Digwi", country: "South Africa", countryCode: "za", committeeKey: "unhrc", institution: "Meru International School" },
      { name: "Raga Ashreya Chilla", country: "Myanmar", countryCode: "mm", committeeKey: "unhrc", institution: "Meru International School Tellapur" },
      { name: "Ananya Velidi", country: "Turkey", countryCode: "tr", committeeKey: "unhrc", institution: "Meru international school miyapur" },
      { name: "Meghana Prasad Alane", country: "Yemen", countryCode: "ye", committeeKey: "unhrc", institution: "Sadhana" },
    ]
    allDelegates.push(...unhrcDelegates)

    // DISEC
    const disecDelegates: DelegateEntry[] = [
      { name: "Bhavana Kruthi", country: "Australia", countryCode: "au", committeeKey: "disec", institution: "Meru International School" },
      { name: "Aashika reddy", country: "Central African Republic", countryCode: "cf", committeeKey: "disec", institution: "AVN Vida International School" },
      { name: "Nihaani", country: "Nigeria", countryCode: "ng", committeeKey: "disec", institution: "Sadhana" },
      { name: "Siddharth Satyavolu", country: "Hungary", countryCode: "hu", committeeKey: "disec", institution: "Tatva Global School" },
      { name: "Arjun Adi", country: "Belgium", countryCode: "be", committeeKey: "disec", institution: "Tatva Global School" },
      { name: "Sniti samanwita sahu", country: "Norway", countryCode: "no", committeeKey: "disec", institution: "Dps miyapur" },
      { name: "Prachi Zaveri", country: "Spain", countryCode: "es", committeeKey: "disec", institution: "Meru international School Miyapur" },
      { name: "Ghanakota Sanjana", country: "Sweden", countryCode: "se", committeeKey: "disec" },
      { name: "Deekshitha Rao Doddy", country: "Netherlands", countryCode: "nl", committeeKey: "disec", institution: "Pallavi" },
      { name: "Prishitha Shivaram Iyer", country: "New Zealand", countryCode: "nz", committeeKey: "disec", institution: "Meru International School" },
      { name: "Palvancha Lasya Priya Goud", country: "Bangladesh", countryCode: "bd", committeeKey: "disec", institution: "Sadhana" },
      { name: "Nishant Jha", country: "Azerbaijan", countryCode: "az", committeeKey: "disec", institution: "Tatva Global School" },
      { name: "Karthiketan Maddireddy", country: "Cuba", countryCode: "cu", committeeKey: "disec", institution: "MERU INTERNATIONAL SCHOOL" },
      { name: "Anya Agrawal", country: "Finland", countryCode: "fi", committeeKey: "disec", institution: "MERU INTERNATIONAL SCHOOL" },
      { name: "G.Gautham Reddy", country: "Indonesia", countryCode: "id", committeeKey: "disec", institution: "Meridian school" },
      { name: "Aadhya reddy", country: "Korea", countryCode: "kr", committeeKey: "disec", institution: "Meridian school" },
      { name: "Sanshray Padhy", country: "Niger", countryCode: "ne", committeeKey: "disec", institution: "Meru International School" },
      { name: "K sai vikhyath reddy", country: "Poland", countryCode: "pl", committeeKey: "disec", institution: "Meru international school" },
      { name: "Varun Musti", country: "Congo", countryCode: "cg", committeeKey: "disec", institution: "Meru international school" },
      { name: "Reyansh shetty", country: "Philippines", countryCode: "ph", committeeKey: "disec", institution: "Meru international school" },
    ]
    allDelegates.push(...disecDelegates)

    // AIPPM
    const aippmDelegates: DelegateEntry[] = [
      { name: "Syed Haneef Iqbal", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Sreenidhi international school" },
      { name: "Bhavitha Malleedi", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Allen Madhapur" },
      { name: "Rohan Ravipati", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Meru International school" },
      { name: "Preksha Reddy", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Sadhana" },
      { name: "Anish Aarya Patil", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Sadhana" },
      { name: "Veeraghanta Anagha Rao", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Meru International School Miyapur" },
      { name: "Kanikireddi Sai Rithvik", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Delhi Public School Miyapur" },
      { name: "Swayam Jagirdhar", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Sri Aurobindo International School" },
      { name: "Reeddhiman", country: "India", countryCode: "in", committeeKey: "aippm", institution: "sadhana" },
      { name: "Samiksh Sauryjesh Rao G", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Pallavi" },
      { name: "Aarav Badghaia", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Meluha International School" },
      { name: "Sudarshan Sidharth Kasapuram", country: "India", countryCode: "in", committeeKey: "aippm", institution: "pallavi" },
      { name: "Gautham Krishna Yelma", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Tatva Global School" },
      { name: "Nigam Cheekati", country: "India", countryCode: "in", committeeKey: "aippm", institution: "Pallavi" },
    ]
    allDelegates.push(...aippmDelegates)

    // UNSC
    const unscDelegates: DelegateEntry[] = [
      { name: "Abhiram tukkapuram", country: "France", countryCode: "fr", committeeKey: "unsc", institution: "Future kids school" },
      { name: "Hayagreev Kommu", country: "Russia", countryCode: "ru", committeeKey: "unsc", institution: "Alumni Kairos Intl. School" },
      { name: "Meenakshi Kondaparthi", country: "Bahrain", countryCode: "bh", committeeKey: "unsc", institution: "Pallavi" },
      { name: "Mehr Goswami", country: "Denmark", countryCode: "dk", committeeKey: "unsc", institution: "Aga khan Academy" },
      { name: "Sirjan kaur", country: "Greece", countryCode: "gr", committeeKey: "unsc", institution: "Meru international school" },
      { name: "Yaachit Pathak", country: "Latvia", countryCode: "lv", committeeKey: "unsc", institution: "Sadhana" },
      { name: "Siddhi Mohapatra", country: "Liberia", countryCode: "lr", committeeKey: "unsc", institution: "sanskriti international school" },
      { name: "Dindukurthi Sreekiran", country: "Panama", countryCode: "pa", committeeKey: "unsc", institution: "Tatva Global School" },
      { name: "Y.Akshaya Hritika", country: "Somalia", countryCode: "so", committeeKey: "unsc", institution: "Meru International School" },
      { name: "Ananya Sivapurapu", country: "Germany", countryCode: "de", committeeKey: "unsc", institution: "Meru International School Miyapur" },
      { name: "Ahana Kapoor", country: "India", countryCode: "in", committeeKey: "unsc", institution: "Meru international school Miyapur" },
      { name: "Lalith Shreyan", country: "Japan", countryCode: "jp", committeeKey: "unsc", institution: "Meru International School" },
      { name: "Sai Prateeka", country: "Italy", countryCode: "it", committeeKey: "unsc", institution: "Sadhana" },
    ]
    allDelegates.push(...unscDelegates)

    // ICAO
    const icaoDelegates: DelegateEntry[] = [
      { name: "Amrutha Kodakandla", country: "Australia", countryCode: "au", committeeKey: "icao", institution: "meru international school" },
      { name: "Muskaan", country: "Nigeria", countryCode: "ng", committeeKey: "icao", institution: "Sadhana" },
      { name: "Lakshmi Sanjana Kodigana", country: "Brazil", countryCode: "br", committeeKey: "icao", institution: "Meru" },
      { name: "Alampalli Leeladitya", country: "Italy", countryCode: "it", committeeKey: "icao", institution: "Sadhana Infinity international school" },
      { name: "Potluri AnanyaRam", country: "Belgium", countryCode: "be", committeeKey: "icao", institution: "Sadhana Infinity international school" },
      { name: "MANVITHA MANDALA", country: "Saudi Arabia", countryCode: "sa", committeeKey: "icao", institution: "Pallavi" },
      { name: "Reddy Deekshitha Reddy", country: "Spain", countryCode: "es", committeeKey: "icao" },
      { name: "Hemant Chigilipalli", country: "Argentina", countryCode: "ar", committeeKey: "icao", institution: "Manthan School" },
      { name: "Dishita Papana", country: "Colombia", countryCode: "co", committeeKey: "icao", institution: "Pallavi" },
      { name: "Trinayan Reddy Donthireddy", country: "Korea", countryCode: "kr", committeeKey: "icao", institution: "Pallavi" },
      { name: "Rithvik Pathi", country: "Singapore", countryCode: "sg", committeeKey: "icao", institution: "Homeschool" },
      { name: "Rohan Siddharth Jigadarla", country: "Russia", countryCode: "ru", committeeKey: "icao", institution: "The Premia Academy" },
      { name: "Tejas Agili", country: "Mexico", countryCode: "mx", committeeKey: "icao", institution: "Meru International School Miyapur" },
    ]
    allDelegates.push(...icaoDelegates)

    // JCC-1
    const jcc1Delegates: DelegateEntry[] = [
      { name: "A.Samanvi", country: "India", countryCode: "in", committeeKey: "jcc1", institution: "Sadhana" },
      { name: "Srinika Gundala", country: "India", countryCode: "in", committeeKey: "jcc1", institution: "Pallavi" },
      { name: "Swarit Musuram", country: "India", countryCode: "in", committeeKey: "jcc1", institution: "Pallavi" },
      { name: "SIMADRI SHRENIK", country: "India", countryCode: "in", committeeKey: "jcc1", institution: "Pallavi" },
      { name: "Anagha Venkata Garimella", country: "India", countryCode: "in", committeeKey: "jcc1", institution: "Sadhana" },
      { name: "Pulipati Lakshmi Eswara", country: "India", countryCode: "in", committeeKey: "jcc1", institution: "Tatva Global School" },
      { name: "Parboni Chakraborty", country: "India", countryCode: "in", committeeKey: "jcc1", institution: "Allen Madhapur" },
    ]
    allDelegates.push(...jcc1Delegates)

    // JCC-2
    const jcc2Delegates: DelegateEntry[] = [
      { name: "Gautam Siddharth Tadikonda", country: "China", countryCode: "cn", committeeKey: "jcc2", institution: "Meru international school" },
      { name: "Kheya Chowdary Nekkalapu", country: "China", countryCode: "cn", committeeKey: "jcc2" },
      { name: "Anvi Madhan", country: "China", countryCode: "cn", committeeKey: "jcc2", institution: "The gaudium" },
      { name: "Shaik Mohammed Ayaan", country: "China", countryCode: "cn", committeeKey: "jcc2", institution: "Sadhana" },
      { name: "Chittaluru Sai Pranav", country: "China", countryCode: "cn", committeeKey: "jcc2", institution: "Tatva Global School" },
      { name: "Wafa Fareed Badar", country: "China", countryCode: "cn", committeeKey: "jcc2", institution: "Pallavi" },
      { name: "Ruksana Shaik", country: "China", countryCode: "cn", committeeKey: "jcc2", institution: "Sadhana" },
    ]
    allDelegates.push(...jcc2Delegates)

    // FIA
    const fiaDelegates: DelegateEntry[] = [
      { name: "K. Sasha Shirin", country: "FIA", countryCode: "int", committeeKey: "fia", institution: "Meru International school" },
      { name: "SAI SIDDHARTHA NAKARIKANTI", country: "FIA", countryCode: "int", committeeKey: "fia", institution: "Pallavi" },
      { name: "Arjun Sharma", country: "FIA", countryCode: "int", committeeKey: "fia", institution: "Tatva global school" },
      { name: "Sai Santhosh G", country: "FIA", countryCode: "int", committeeKey: "fia", institution: "Allen Career institute" },
      { name: "Srinikesh", country: "FIA", countryCode: "int", committeeKey: "fia", institution: "Tatva global school" },
      { name: "Sai Eeshan", country: "FIA", countryCode: "int", committeeKey: "fia", institution: "Sadhana Infinity International School" },
      { name: "Aditya Vadaparthi", country: "FIA", countryCode: "int", committeeKey: "fia", institution: "DR Junior College" },
    ]
    allDelegates.push(...fiaDelegates)

    // HCC
    const hccDelegates: DelegateEntry[] = [
      { name: "Maithreya Musunuri", country: "USSR", countryCode: "su", committeeKey: "hcc", institution: "Silver Oaks International School Hyderabad" },
      { name: "Veera Vishwada", country: "Kenya", countryCode: "ke", committeeKey: "hcc", institution: "Meru International School" },
      { name: "Srinath Aripirala", country: "Nigeria", countryCode: "ng", committeeKey: "hcc", institution: "Meru International School" },
      { name: "Lohith Paruchuri", country: "Egypt", countryCode: "eg", committeeKey: "hcc", institution: "Pallavi" },
      { name: "Pittampally Vedaditya", country: "Iraq", countryCode: "iq", committeeKey: "hcc", institution: "Sadhana" },
      { name: "Aditya Sree Nair", country: "Libya", countryCode: "ly", committeeKey: "hcc", institution: "Tatva global school" },
      { name: "Varsha SK", country: "France", countryCode: "fr", committeeKey: "hcc", institution: "Excellencia Junior college" },
      { name: "Rohan Tej Galipelli", country: "Italy", countryCode: "it", committeeKey: "hcc", institution: "Sadhana" },
      { name: "Ahaan sharma", country: "Czechoslovakia", countryCode: "cs", committeeKey: "hcc", institution: "prerana waldorf school" },
      { name: "MANASVI GALI", country: "Poland", countryCode: "pl", committeeKey: "hcc", institution: "Rockwell international school" },
      { name: "Shourya M", country: "Yugoslavia", countryCode: "yu", committeeKey: "hcc", institution: "Sadhana" },
    ]
    allDelegates.push(...hccDelegates)

    // NPT
    const nptDelegates: DelegateEntry[] = [
      { name: "Tanish Chaurasia", country: "France", countryCode: "fr", committeeKey: "npt", institution: "ALLEN" },
      { name: "Chittaluru Sai Pranav", country: "China", countryCode: "cn", committeeKey: "npt", institution: "Tatva Global school" },
      { name: "Aarav Jha", country: "Azerbaijan", countryCode: "az", committeeKey: "npt", institution: "Pallavi" },
      { name: "Kartheeka Reddy Paidimarla", country: "Costa Rica", countryCode: "cr", committeeKey: "npt", institution: "Pallavi" },
      { name: "Praneel", country: "Cuba", countryCode: "cu", committeeKey: "npt", institution: "Sadhana" },
      { name: "Gouru Bahiti", country: "Congo", countryCode: "cg", committeeKey: "npt", institution: "Sadhana" },
    ]
    allDelegates.push(...nptDelegates)

    // IP (International Press)
    const ipDelegates: DelegateEntry[] = [
      { name: "Adhimoolam Nithya", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Atkuri Srividya Maanvi", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Darsh Dubey", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Mishika Aradhana Lakkam", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Smritha Srinivasan", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Meena Ananya Mocherla", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Christine Pradeep Paramjyoti", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "V Nithya", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "M.Dharmik Shriyan Reddy", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Pranawi Kongara", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Vanya Kalra", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Aditya Koushal", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Abhinav Raghupathi", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Amrutha Kodakandla", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Yashira Solomon Menta", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Tanmayee Misra", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Sri Chaitanya Etta", country: "IP", countryCode: "int", committeeKey: "ip" },
      { name: "Hruday Gadagoju", country: "IP", countryCode: "int", committeeKey: "ip" },
    ]
    allDelegates.push(...ipDelegates)

    // ═════════════════════════════════════════════════════════
    // 4. INSERT ALL DELEGATES + their USER accounts
    // ═════════════════════════════════════════════════════════

    let delegateCount = 0
    for (const d of allDelegates) {
      const cid = committees[d.committeeKey]
      const uniqueId = makeId(d.name, d.committeeKey, d.country)

      const delegateId = await ctx.db.insert("delegates", {
        name: d.name,
        country: d.country,
        countryCode: d.countryCode,
        committeeId: cid,
        uniqueId,
      })

      await ctx.db.insert("users", {
        name: d.name,
        username: uniqueId,
        role: "delegate",
        passwordHash: defaultPass,
        delegateId,
        committeeId: cid,
        isActive: true,
        passwordChanged: false,
      })

      delegateCount++
    }

    // ═════════════════════════════════════════════════════════
    // 5. CREATE CONFERENCE SESSIONS
    // ═════════════════════════════════════════════════════════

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
      status: "migrated",
      committeesCreated: Object.keys(committees).length,
      usersCreated: chairs.length + coreSec.length + delegateCount,
      delegatesCreated: delegateCount,
    }
  },
})
