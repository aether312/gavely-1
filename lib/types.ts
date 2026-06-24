export type UserRole =
  | "super_admin"
  | "secretariat"
  | "head_oc"
  | "organizing_committee"
  | "chair"
  | "vice_chair"
  | "delegate"

export interface AuthUser {
  _id: string
  name: string
  email?: string
  role: UserRole
  passwordChanged?: boolean
  delegate?: {
    _id: string
    name: string
    country: string
    countryCode: string
    uniqueId: string
    committeeId: string
  } | null
  committee?: {
    _id: string
    name: string
    shortName: string
    isCrisis: boolean
  } | null
}

export interface Delegate {
  _id: string
  name: string
  country: string
  countryCode: string
  uniqueId: string
  committeeId: string
  committeeName?: string
  userId?: string
  userEmail?: string
  photoUrl?: string
}

export interface Committee {
  _id: string
  name: string
  shortName: string
  description?: string
  room?: string
  isCrisis: boolean
  isActive: boolean
  chair?: { _id: string; name: string } | null
  viceChair?: { _id: string; name: string } | null
  delegateCount: number
}

export interface ConferenceSession {
  _id: string
  name: string
  date: string
  startTime: string
  endTime?: string
  isActive: boolean
}

export type AttendanceStatus = "present" | "present_and_voting" | "absent"

export interface AttendanceRecord {
  _id: string
  delegateId: string
  sessionId: string
  status: AttendanceStatus
  markedById: string
  timestamp: number
  method: "qr" | "roll_call" | "manual"
  delegateName?: string
  country?: string
  countryCode?: string
  sessionName?: string
  sessionDate?: string
}

export type SpeechType =
  | "gsl"
  | "moderated_caucus"
  | "agenda_setting"
  | "explanation_of_vote"
  | "other"

export interface Speech {
  _id: string
  delegateId: string
  committeeId: string
  sessionId: string
  speechType: SpeechType
  duration: number
  timestamp: number
  recordedById: string
  delegateName?: string
  country?: string
  countryCode?: string
  sessionName?: string
}

export type MotionResult = "pending" | "passed" | "failed"

export interface Motion {
  _id: string
  committeeId: string
  sessionId: string
  motionType: string
  proposedById: string
  result: MotionResult
  timestamp: number
  notes?: string
  proposedByName?: string
  proposedByCountry?: string
  proposedByCountryCode?: string
  sessionName?: string
}

export type ScoreCategory = "research" | "diplomacy" | "speaking" | "participation" | "negotiation"

export interface ScoreEntry {
  delegateId: string
  name: string
  country: string
  countryCode: string
  research: number
  diplomacy: number
  speaking: number
  participation: number
  negotiation: number
  total: number
  average: number
  rank?: number
}

export interface ChairNoteEntry {
  delegateId: string
  name: string
  country: string
  countryCode: string
  content: string
  updatedAt: number | null
}

export interface Announcement {
  _id: string
  title: string
  content: string
  target: "all" | "committee" | "chairs"
  createdAt: number
  committeeId?: string
}

export interface CommitteeTimer {
  _id: string
  committeeId: string
  isRunning: boolean
  speechType: "gsl" | "moderated_caucus" | "custom"
  duration: number
  elapsed: number
  speakerId?: string
  startedAt?: number
  pausedAt?: number
  updatedAt: number
}

export interface SecretariatOverview {
  totalDelegates: number
  activeCommittees: number
  totalSpeeches: number
  totalSpeakingTime: number
  attendanceRate: number
  presentCount: number
  totalAttendanceRecords: number
  activeSessions: number
  topDelegates: Array<{
    name: string
    country: string
    countryCode: string
    speeches: number
  }>
  committeeBreakdown: Array<{
    id: string
    name: string
    delegateCount: number
    speechCount: number
    attendanceRate: number
  }>
}

export interface CommitteeAnalytics {
  totalSpeeches: number
  totalSpeakingTime: number
  totalMotions: number
  speechTypeBreakdown: Record<string, number>
  motionResults: Record<string, number>
  delegateActivity: Array<{
    name: string
    country: string
    countryCode: string
    speeches: number
    totalTime: number
  }>
}
