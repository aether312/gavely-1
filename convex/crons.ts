import { cronJobs } from "convex/server"
import { internal } from "./_generated/api"

const crons = cronJobs()

// Daily at midnight UTC — delete OC calls from previous days
crons.daily(
  "delete old oc calls",
  {
    hourUTC: 0,
    minuteUTC: 0,
  },
  internal.oc.deleteOldOCCalls,
)

export default crons
