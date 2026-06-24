# MISMUN — Platform Features

## Overview

MISMUN is a comprehensive Model United Nations management platform built for conference organizers, committee chairs, and delegates. It provides end-to-end coverage of the MUN conference lifecycle — from registration and attendance tracking to speech logging, motion management, scoring, crisis simulation, and real-time committee operations.

---

## 1. Role System (7 User Roles)

Every user is assigned a role that determines what they can see and do. Permissions are enforced server-side on every function.

| Role | Abbreviation | Scope of Access |
|------|-------------|-----------------|
| **Super Admin** | SA | Full system access — create and delete committees, manage all users, view all analytics, override any setting |
| **Secretariat** | SEC | Full operational control — manage committees, conference sessions, announcements, all users, all delegates |
| **Head of OC** | HOC | Assign OC members to committees, register delegates, view and resolve OC calls across all committees |
| **OC Member** | OC | Register delegates for their assigned committee, acknowledge and resolve OC calls from that committee |
| **Chair** | CH | Full control over their assigned committee — timer, attendance, speeches, motions, scoring, notes |
| **Vice Chair** | VC | Same privileges as Chair within their assigned committee |
| **Delegate** | DEL | View their own attendance records, speech history, scores, and digital pass; request OC assistance; submit crisis directives |

Each role has its own dedicated dashboard landing page with relevant widgets and quick links.

---

## 2. Authentication & Security

- **Login methods**: Users can sign in using their email address *(for staff)* or their delegate unique ID *(for delegates)*.
- **Password hashing**: All passwords are hashed using **SHA-256** via the Web Crypto API. Hashing happens entirely within the backend — passwords are never sent or stored in plain text.
- **Session management**: On successful login, a 32-byte cryptographically random session token is generated and stored in the database alongside a 7-day expiry timestamp. The token is saved to the browser's `localStorage`.
- **Session expiry**: Expired tokens are caught on every request — the user is redirected to the login page with a clear message.
- **Forced password change**: Newly created accounts have a `passwordChanged: false` flag. On first login, the user is immediately redirected to a change-password page before they can access any dashboard. This applies to all roles.
- **Password change rules**: New passwords must be at least 6 characters long and must differ from the current password. The current password is required for verification.
- **Account deactivation**: Users with `isActive: false` cannot sign in. They receive a message directing them to contact the Secretariat.
- **Role-scoped redirects**: After login (and after mandatory password change), each role is routed to its own dashboard automatically.

---

## 3. Committee Management

- **Full CRUD** for committees (Super Admin only). Each committee has:
  - Full name (e.g., "United Nations Human Rights Council")
  - Short name (e.g., "UNHRC")
  - Description
  - Room assignment
  - Designated Chair and Vice Chair
  - Crisis committee flag (enables crisis-specific features)
  - Active/inactive status
- Committee list pages show enriched data: delegate count per committee, chair/vice chair names.
- Committees can be set as inactive to hide them from active operations while preserving historical data.

---

## 4. Delegates

- **Delegate profiles** store: full name, country, country code (for flag display), committee assignment, unique login ID, and optional photo URL.
- **Linked user accounts**: Creating a delegate automatically provisions a corresponding user account with `role: "delegate"`, a generated email address, and the specified password. The two records are linked bidirectionally.
- **Edit and delete**: Delegate details can be updated, and deletion cascades to remove the linked user account as well.
- **Flag icons**: Country flags are rendered using the `flag-icons` CSS library based on the ISO country code.
- Delegates can view their own complete profile via their dashboard.

---

## 5. Conference Sessions

- Conference sessions represent time blocks in the conference schedule (e.g., "Day 1 Morning", "Day 2 Afternoon").
- Sessions are created and managed by the Secretariat or Super Admin. Each session has: name, date, start time, end time, and an active flag.
- Sessions serve as a grouping dimension across attendance, speeches, and motions — allowing historical queries per time block.

---

## 6. Attendance Tracking

Three attendance methods are supported:

| Method | Description |
|--------|-------------|
| **Roll Call** | The Chair calls each delegate's name and marks them as present, absent, or present & voting |
| **Manual** | Chair or Secretariat can mark attendance for any delegate in any session |
| **QR** | The database schema includes `method: "qr"` support — ready for QR code scanner integration |

- **Per-session attendance grid**: The chair sees all delegates in their committee with one-click status buttons.
- **Attendance statuses**: `present`, `present_and_voting` (used in plenary/GA settings), `absent`.
- **Summary view**: Per-delegate attendance percentage across all active sessions, with a full breakdown by individual session.
- **Delegate self-service**: Delegates can view their own complete attendance history, including which sessions they attended, their status, and the method used to mark them.

---

## 7. Speech Tracking

- **Record speeches** with: delegate, committee, session, speech type, duration (in seconds), and timestamp.
- **Speech types supported**:
  - GSL (General Speakers' List)
  - Moderated Caucus
  - Agenda Setting
  - Explanation of Vote
  - Other
- **Auto-recording from timer**: When the Chair clicks "End Speech" on the committee timer page, the speech is automatically recorded — no separate form or data entry required.
- **Per-committee speech log**: Chronological list showing delegate name, country, flag, speech type, and duration.
- **Delegate speech statistics**: Total number of speeches, GSL vs moderated caucus breakdown, total speaking time, and average speaking time per speech.
- **Delegate self-service**: Each delegate can view their own speech history with committee and session context.

---

## 8. Motion Management

- **Record motions** with: motion type (free text, e.g., "Moderated Caucus on Climate Change"), proposing delegate, committee, session, and optional notes.
- **Status workflow**: Motions start as `pending` and can be updated to `passed` or `failed` by the chair.
- **Per-committee motion log**: Shows what was proposed, by whom, when, and the final outcome — filterable by session.

---

## 9. Committee Timer

Each committee has its own independent timer with full controls:

- **Initialize**: Set the speech type (GSL, moderated caucus, or custom) and the total duration in seconds.
- **Start**: Begin the countdown with an optional speaker assignment (links the timer to a delegate).
- **Pause**: Freeze the timer and preserve the elapsed time.
- **Reset**: Clear the timer state back to zero, removing the speaker assignment.
- **Adjust Duration**: Increase or decrease the total time in increments of 5 or 15 seconds without stopping the timer.
- **Speaker display**: Shows the current speaker's name alongside their country flag — not just a numeric ID.
- **End Speech**: Pauses the timer and prompts the Chair to confirm the speech type, then automatically records the speech in the database. The recorded speech immediately appears in the committee's speech log and the delegate's speech history.

---

## 10. Scoring & Evaluation

- **Five scoring categories**: Research, Diplomacy, Speaking, Participation, and Negotiation.
- **Score range**: Each category is scored from 0 to 100.
- **Per-delegate scoring**: Chairs score each delegate in their committee across all five categories.
- **Auto-calculated metrics**: Total score (sum of all categories) and average score are computed automatically.
- **Rankings**: Delegates are sorted by total score with rank positions displayed (1st, 2nd, 3rd, etc.).
- **Upsert behavior**: Scores are created if they don't exist and updated if they do — no duplicate entries.

---

## 11. Chair Notes

- Chairs can write private notes about each delegate in their committee.
- The notes field is free text and is overwritten on each save (one note per delegate).
- Notes are visible only to the Chair, Vice Chair, Secretariat, and Super Admin. Delegates cannot see their own notes.

---

## 12. Announcements

- **Create announcements** with a title, body content, and a target audience.
- **Targeting options**:
  - **All** — visible to every user in the system.
  - **Chairs** — visible only to users with Chair or Vice Chair roles (plus Secretariat and Super Admin).
  - **Committee** — visible only to members of a specific committee (delegates and chairs in that committee).
- **Toast notifications**: New announcements automatically appear as pop-up toasts on every dashboard page, ensuring users don't miss important updates.
- **Full management**: Announcements can be edited or deleted after publication by the Secretariat or Super Admin.
- **List view**: A dedicated announcements page displays all announcements with target audience badges, timestamps, and edit/delete controls.

---

## 13. Crisis Committees

Committees flagged as crisis committees unlock a full crisis simulation subsystem:

#### Crisis Committee
- Each crisis committee has its own record with an active/inactive state and description.

#### Directives
- **Submit**: Delegates draft crisis directives with a title and content, which are submitted for review.
- **Review**: The Chair reviews each directive and can mark it as approved, rejected, or hold it as pending.
- **Status tracking**: The submission and review history is preserved, including timestamps.

#### Crisis Updates
- The Chair can publish crisis updates — breaking news, scenario developments, or changes to the simulation.
- Updates appear with the publisher's name and timestamp.

#### Character Sheets
- Each delegate in a crisis committee can have a character sheet containing: character name, role, abilities/portfolio.
- This enables role-playing scenarios (e.g., a delegate representing a specific cabinet position within a crisis committee).
- The Chair and committee members can view all character sheets in the committee.

---

## 14. Analytics

Two levels of analytics are available:

#### Secretariat Overview
Accessible to Super Admin and Secretariat only:
- Total delegate count across all committees.
- Number of active committees.
- Total conference sessions.
- Total speeches delivered and total speaking time.
- **Attendance rate**: The overall percentage of present marks across all sessions.
- **Top 10 most active delegates**: Ranked by speech count, with name, country, and number of speeches.
- **Committee breakdown**: Per-committee delegate count, speech count, and attendance rate.

#### Committee-Level Analytics
Accessible to Chairs, Vice Chairs, Secretariat, and Super Admin:
- Speech type breakdown (GSL vs moderated caucus vs other types).
- Motion results distribution (pending vs passed vs failed).
- **Delegate activity ranking**: Each delegate's speech count and total speaking time, sorted by activity level.

---

## 15. User Management

Available to Super Admin and Secretariat:
- **List all users** with name, email, role, and active status.
- **Create users**: Set name, email, role, initial password, and optional committee assignment.
- **Edit users**: Update name, email, role, committee, and activate/deactivate accounts.
- **Delete users**: Permanent removal (Super Admin only).
- **Reset passwords**: Set a new password for any user without knowing the old one.

---

## 16. OC (Organizing Committee) System

Two specialized roles — Head of OC and OC Member — handle on-the-ground delegate support:

#### OC Assignment Management
- The Head of OC (or Secretariat) can assign OC members to specific committees.
- Each OC member is linked to one committee at a time.
- Assignments can be updated or removed.
- A dedicated management page shows all OC members, their current assignments, and provides inline reassignment controls.

#### OC Dashboard
- Each OC member sees their assigned committee, a delegate list, and a delegate registration form.
- Unassigned OC members see a message directing them to contact the Head of OC.

#### Delegate Registration by OC
- OC members can register new delegates directly into their assigned committee — useful for on-site registration during the conference.

#### OC Call System
- **Delegate-initiated**: Any delegate can click a "Call OC" button on their dashboard to request assistance.
- **Optional message**: Delegates can include a brief message describing their issue (e.g., "Need help with login credentials").
- **Lifecycle**: Calls progress through three statuses — `pending` → `acknowledged` → `resolved`.
- **Duplicate prevention**: A delegate can only have one pending call at a time.
- **Real-time queue**: The OC Calls page provides a tabbed interface (Pending / Acknowledged / Resolved) with count badges and delegate details including name, country flag, committee, message, and timestamp.
- **OC and Chair visibility**: All OC members, Chairs, and Vice Chairs can view calls relevant to their committee.

---

## 17. Digital Pass

Each delegate has a digital conference pass/badge page that displays:
- Country flag (large, prominent).
- Delegate full name.
- Country name.
- Committee name.
- Unique delegate ID (displayed in a large monospace font for easy reading).
- Role badge.
- Photo placeholder for future ID photo integration.
- The pass is designed for printing and on-screen display.

---

## 18. Role-Specific Dashboards

Each role lands on a tailored dashboard after login:

- **Super Admin**: Summary metrics (total users, committees, delegates, sessions, attendance rate), with quick links to administration pages.
- **Secretariat**: Committee stats, delegate count, speech volume, active sessions, attendance percentage, and recent announcements.
- **Head of OC**: OC member list, committee assignments, delegate registration controls, and call queue overview.
- **OC Member**: Assigned committee info, delegate list, registration form, and call queue.
- **Chair**: Their committee's key metrics (delegates, sessions, speeches), plus shortcuts to timer, attendance, motions, scoring, and notes.
- **Delegate**: Profile card, attendance percentage, speech statistics, recent OC call status, recent announcements, and the Call OC button.

---

## 19. Error Handling & UX

- **All error messages are user-friendly**: No raw error codes or stack traces are shown to users.
  - Incorrect password → *"Incorrect password. Please try again or contact the Secretariat."*
  - Deactivated account → *"This account has been deactivated. Please contact the Secretariat."*
  - Expired session → *"Your session has expired. Please sign in again."*
  - Insufficient permissions → *"You don't have permission to perform this action."*
  - Wrong committee access → *"You are only authorized to access your assigned committee."*
- **Toast notifications**: All success and error feedback is delivered via toast pop-ups using the `sonner` library.
- **Loading states**: Pages show clear loading indicators while data is being fetched.
- **Empty states**: Tables and lists display helpful placeholder messages when no data exists yet.
