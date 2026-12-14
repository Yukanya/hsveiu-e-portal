## 3.6 Behavioral and Dynamic Modeling

### 3.6.1 Detailed Swimlane Activity Diagrams

Figures 16 through 41 model all 26 core operational workflows as cross-functional swimlane UML Activity Diagrams, showing role handoffs, decision branches, database writes, and error loops across actors and backend services.

#### 3.6.1.1 Student Member Registration and Automatic Branch 01 Routing

![Figure 16. Activity Diagram: Student Member Registration and Branch 01 Routing](../diagrams/D17.png)

When a student submits `/dang-ky`, the Auth Service validates the `@eiu.edu.vn` address, 10-digit `MSSV`, password length (`>= 8` characters), and uniqueness in `members`, rejecting duplicates without revealing existing records (Figure 16). The service maps `BBS`, `SET`, `CIT`, and `SNS` faculty codes to locate the active cohort Branch `01` unit and inserts the member, default-private profile, and a `waiting` admission request inside one ACID transaction before redirecting to `/dang-nhap`.

#### 3.6.1.2 Dual-Portal Authentication and Session Isolation

![Figure 17. Activity Diagram: Dual-Portal Authentication and Session Isolation](../diagrams/D18.png)

Users select either Student Member (`/portal`) or E-Office (`/workspace`) mode on `/dang-nhap` (Figure 17). Member logins accept Google Workspace OAuth 2.0 tokens (`@eiu.edu.vn`) or salted PBKDF2 passwords, whereas E-Office logins validate scoped unit or position credentials, issuing separate HTTP-only session cookies and preserving validated `?next` destinations.

#### 3.6.1.3 Member Password Recovery (15-Minute Single-Use Token)

![Figure 18. Activity Diagram: Member Password Recovery](../diagrams/D19.png)

Existing student members enter their `@eiu.edu.vn` email in the recovery modal to verify membership in PostgreSQL and generate a single-use token expiring in 15 minutes (`900 s`) (Figure 18). Submitting the new password verifies token validity, unused state, and expiry before updating the password hash and consuming the token atomically.

#### 3.6.1.4 Branch Member Admission and TCXDH Rejection Review

![Figure 19. Activity Diagram: Branch Member Admission and Rejection Review](../diagrams/D20.png)

Branch accounts (`ch_*`) inspect incoming `waiting` requests under `/workspace?section=unit` and can admit individuals or batch-admit visible requests directly into active membership (Figure 19). Proposing a rejection requires a mandatory reason that moves the request to `review`, allowing `tcxdh` to confirm final rejection or overrule it back to the Branch waiting queue.

#### 3.6.1.5 Core Member Nomination and Inter-Branch Transfer

![Figure 20. Activity Diagram: Core Member Nomination and Inter-Branch Transfer](../diagrams/D21.png)

Branch officers search eligible roster members by 10-digit `MSSV` (excluding Executive Board and existing core members) to nominate core status or request an inter-branch transfer (Figure 20). Both workflows require `tcxdh` review, upon which PostgreSQL sets `member_group = 'core'` or updates only the `branch` link while keeping all existing club memberships intact.

#### 3.6.1.6 Club Recruitment Application and TCXDH Roster Approval

![Figure 21. Activity Diagram: Club Recruitment and TCXDH Roster Approval](../diagrams/D22.png)

Students submit join applications from `/portal?section=units` or direct recruitment URLs, entering the target club's applicant queue (Figure 21). The club board either rejects applicants directly or forwards accepted candidates to `tcxdh`, which grants final approval inside organizational governance without overwriting member history.

#### 3.6.1.7 Personal Profile, Achievements, and Privacy Share Link

![Figure 22. Activity Diagram: Profile, Achievements and Privacy Share Link](../diagrams/D23.png)

Members edit avatars, cover banners, biographies, and self-recorded achievements in `/portal` with media stored in private object storage (Figure 22). Inside Privacy and Share settings, owners manage a revocable UUID `shareToken` and independent visibility toggles for achievements and approved positions, rotating or revoking external guest links without ever exposing `MSSV` or SV5T records.

#### 3.6.1.8 Organizational Position Claim and TCXDH Approval

![Figure 23. Activity Diagram: Organizational Position Claim and TCXDH Review](../diagrams/D24.png)

A student submits an organizational position claim in `/portal`, creating a `pending` record reviewed by `tcxdh` at `/workspace?section=positions` (Figure 23). Approved claims remain hidden until explicitly enabled in member privacy settings and grant zero E-Office permissions.

#### 3.6.1.9 Digital Member Card Generation and Verification

![Figure 24. Activity Diagram: HMAC-SHA256 Digital Member Card Generation](../diagrams/D25.png)

Before rendering a Digital Member Card (`HSV-<MSSV>`), the card API verifies one active non-archived branch membership and sums lifetime `pointAwards` to determine the member's tier from `Standard` (`0`) to `Diamond` (`> 200`) (Figure 24). The Base64URL payload and `HMAC-SHA256` signature populate a QR code verified cross-device at `/the-hoi-vien/[token]` in constant time, including automatic mapping of legacy `Platinum` tokens to `Diamond`.

#### 3.6.1.10 Wall Post Publishing and Violation Moderation

![Figure 25. Activity Diagram: Wall Post Publishing and Violation Moderation](../diagrams/D26.png)

Members publish posts and comments on their personal wall, while authenticated peers can report violations on shared items with an explicit reason (Figure 25). Each report captures a frozen content snapshot and unlocks `/workspace?section=moderation` exclusively for `tg_tgpt` and `ct` without creating an E-Office ticket; officer-hidden items cannot be unhidden by post owners.

#### 3.6.1.11 Private SV5T 5-Criteria Evidence Notebook

![Figure 26. Activity Diagram: Private SV5T 5-Criteria Evidence Notebook](../diagrams/D27.png)

Inside `/portal?section=sv5t`, members organize personal Five-Good Student evidence by academic year across the five evaluation criteria using private uploads (`<= 100 MB`) or one-time imports of passed contest results (Figure 26). A unique `(member_id, result_id)` constraint prevents duplicate contest imports, and all notebook entries remain strictly isolated from shared links and officer queues.

#### 3.6.1.12 Chair Approval Delegation Configuration

![Figure 27. Activity Diagram: Chair Approval Delegation Configuration](../diagrams/D28.png)

The President (`ct`) configures approval grants at `/workspace?section=delegation` across the four specialized wings (`vphsv`, `tg_tgpt`, `pt_tgpt`, `tcxdh`) for `pcttt` and `pct_tbkt` (Figure 27). Saving the matrix recomputes live approval queues and consultation routing across executive accounts while keeping Presidential override authority active across all areas.

#### 3.6.1.13 Content Editorial, Multi-Stage Review, and Public Publishing

![Figure 28. Activity Diagram: Content Editorial, Review and Public Publishing](../diagrams/D29.png)

Authors compose drafts in `/workspace/editor` with sanitized HTML, per-tab draft UUIDs, and optimistic version checks before submitting required metadata for review (Figure 28). Delegated Vice-Chairs or the President approve, return drafts with notes for revision, or reject items with reasons; approved records publish directly onto the Public E-Portal upon owner confirmation.

#### 3.6.1.14 Unpublish, Restore, and Permanent News Erasure

![Figure 29. Activity Diagram: Unpublish, Restore and Permanent News Erasure](../diagrams/D30.png)

Authorized owners can withdraw published news, events, or contests after confirming title and impact checks, hiding items from public views while keeping existing registrations, contest attempts, and issued certificates intact (Figure 29). Withdrawn entries restore with original dates preserved, whereas permanent deletion applies strictly to news items under `tg_tgpt` with an immutable erasure audit entry.

#### 3.6.1.15 Direct Unit Notice and Standing-Approved Quick Member Broadcast

![Figure 30. Activity Diagram: Direct Unit Notice and Standing Quick Broadcast](../diagrams/D31.png)

Grassroots units dispatch direct roster notices immediately to selected members, whereas `tg_tgpt` Quick Member Broadcasts freeze a target recipient snapshot filtered by faculty, cohort, or unit and route to `review` (Figure 30). Only a Vice-Chair delegated to `tg_tgpt` (or the President if unassigned) can approve delivery into targeted member notification bells.

#### 3.6.1.16 Event Registration, Waitlist, and Cancellation

![Figure 31. Activity Diagram: Event Registration, Waitlist and Cancellation](../diagrams/D32.png)

Event registration evaluates the `registrationDeadline` in `Asia/Ho_Chi_Minh` (`UTC+7`) time (`00:00` on event start date by default), blocking signups after cutoff (Figure 31). Inside an ACID row lock, open capacity grants `registered` seats while full events place applicants into `waiting`, and cancellations before deadline atomically promote the first waitlisted member.

#### 3.6.1.17 Timed QR Attendance Session and Idempotent HSVPoint Awarding

![Figure 32. Activity Diagram: Timed QR Attendance and HSVPoint Awarding](../diagrams/D33.png)

Movement officers (`pt_tgpt`) open a timed QR attendance session that members scan via `/portal?section=activities` (Figure 32). Server validation rejects expired sessions, unregistered scans, or duplicate check-ins, while valid scans mark `present` and insert an `HSVPoint` award once inside an idempotent database transaction before closing and sorting the `MSSV` roster.

#### 3.6.1.18 Multi-Stage Certificate Dossier Approval and Decision Recording

![Figure 33. Activity Diagram: Multi-Stage Certificate Dossier Approval](../diagrams/D34.png)

Movement officers seal attendance rosters sorted ascending by 10-digit `MSSV`, assign volunteer-day role multipliers (`×1`, `×2`, `×3`), and submit the dossier (`expert -> office`) (Figure 33). After `vphsv` inspects formatting and the 7-working-day SLA and delegated leadership approves (`approval -> issuing`), the President records the signed decision number (`issuing -> issued`), freezing immutable `GCN` snapshots for `/tra-cuu-gcn`; returned dossiers let `pt_tgpt` reopen a fresh QR session and resubmit.

#### 3.6.1.19 Internal Activity Register and Dual-Sheet Excel Export

![Figure 34. Activity Diagram: Internal Activity Register and Excel Export](../diagrams/D35.png)

Authorized Movement and Presidential staff record internal activities specifying type (`1-3`), scale (`1-7`), dates, participants, budget, at most two distinct KPIs, and HTTP/HTTPS links (Figure 34). Edits enforce optimistic `updatedAt` checks, and exports build a dual-sheet `.xlsx` workbook containing filtered rows (`yyyy-mm-dd`) alongside a numeric code legend sheet.

#### 3.6.1.20 Timed Online Contest Attempt, Auto-Save, and Forced-Close Submission

![Figure 35. Activity Diagram: Timed Online Contest Attempt and Auto-Submit](../diagrams/D36.png)

Starting an exam checks the contest window and `usedAttempts < maxAttempts`, snapshotting `hsvPoints` into a new attempt tied to `ownerPage` while saving every answer change incrementally (Figure 35). Active-tab reload cancellation preserves the session, whereas timeout, manual submit, or confirmed exit locks and submits the attempt once with network retry safety.

#### 3.6.1.21 Hybrid Objective Auto-Grading and Manual Essay Grading

![Figure 36. Activity Diagram: Hybrid Objective and Manual Essay Grading](../diagrams/D37.png)

Upon attempt submission, `/api/contests/grade` scores `single`, `multiple`, and `boolean` answers against server-held keys (Figure 36). Contests containing essays enter the `pt_tgpt` grading queue (`0-100` scale with equal question weights), computing final percentage score, pass threshold, best score, and idempotent `HSVPoint` release once all essays are graded.

#### 3.6.1.22 Asset Loan Concurrency and Handover Lifecycle

![Figure 37. Activity Diagram: Asset Loan Concurrency and Handover Lifecycle](../diagrams/D38.png)

Requesters select inventory items, quantities, and inclusive `[startDate, endDate]` spans, triggering a per-day concurrency check across all `new`, `working`, `approved`, and `borrowed` tickets to enforce `peakDailyAllocated + requested <= totalQuantity` (Figure 37). Office reviewers re-check concurrency on approval and verify physical unreturned stock at handover before tracking return (`done`), which locks the ticket against reopening.

#### 3.6.1.23 Meeting Room Booking and Overlap Check

![Figure 38. Activity Diagram: Meeting Room Booking and Overlap Check](../diagrams/D39.png)

Units select one of four EIU rooms (`200.B03`, `109.B08`, `111.B08`, `101.B03`), attendee count, and Vietnam-time datetime bounds (`end > start`) (Figure 38). The scheduler displays room capacity and all intersecting `approved` bookings so `vphsv` can approve unobstructed slots, return conflicting requests, or reject them with audit notes.

#### 3.6.1.24 Standing Committee Consultation Routing and Chair Escalation

![Figure 39. Activity Diagram: Standing Committee Consultation and Escalation](../diagrams/D40.png)

Specialized departments submit formal Consultation Tickets routed dynamically via active `grants` (Figure 39). Delegated Vice-Chairs see the queue and claim ownership on first response, retaining options to respond directly, consult the President (`ct`) temporarily, or transfer final ticket ownership to `ct`.

#### 3.6.1.25 TCXDH Cohort/Unit Provisioning and Safe Archival

![Figure 40. Activity Diagram: TCXDH Unit Provisioning and Safe Archival](../diagrams/D41.png)

Opening a new cohort in `tcxdh` auto-generates the four Branch `01` units and missing branch accounts without overwriting existing passwords (Figure 40). Adding unit staff enforces exact 10-digit `MSSV` lookup against `members`, while archiving any unit checks for open tickets, pending position claims, or active room bookings before locking the account.

#### 3.6.1.26 Dynamic Report Request, Grassroots Submission, and Review

![Figure 41. Activity Diagram: Dynamic Report Request, Submission and Review](../diagrams/D42.png)

The Organization Department (`tcxdh`) or President issues reporting schemas with custom fields across six types (`short`, `long`, `number`, `date`, `choice`, `files`), deadlines, and target unit lists (Figure 41). Units submit single versioned replies automatically marked `late` past deadline, supporting deadline extensions, return-for-revision cycles, and version history retention.

### 3.6.2 Technical Sequence Diagrams

Figures 42 through 44 detail request/response lifecycles, cryptographic checks, and locking boundaries for the three most concurrency- and security-critical flows. Figure 42 traces stateless `HMAC-SHA256` payload encoding, key signing, and constant-time verification across `/api/member-card` and `/the-hoi-vien/[token]`.

![Figure 42. Sequence Diagram: HMAC-SHA256 Digital Member Card Issuance and Verification](../diagrams/D43.png)

Figure 43 illustrates transactional `SELECT ... FOR UPDATE` row locking on check-in sessions and registrations paired with idempotent `point_awards` insertion (`ON CONFLICT DO NOTHING`) during QR attendance scanning.

![Figure 43. Sequence Diagram: Event QR Check-In and Transactional HSVPoint Award](../diagrams/D44.png)

Figure 44 models contest attempt creation, per-selection answer persistence, server objective scoring on `/api/contests/grade`, and optional manual essay grading before final score release.

![Figure 44. Sequence Diagram: Contest Exam Execution and Hybrid Server Grading](../diagrams/D45.png)

## 3.7 System Architecture and Security Design

### 3.7.1 Production Three-Zone Architecture

Figure 45 illustrates the three-tier production architecture built on Next.js 16 (App Router, React 19, TypeScript 5), PostgreSQL 16 (Supabase with Row-Level Security), Google Workspace OAuth 2.0, and Private Object Storage.

![Figure 45. Production Three-Zone System Architecture](../diagrams/D01.png)

Next.js App Router partitions application routes into three isolated route groups over shared server domain services. The `(public)` group serves server-rendered institutional pages (`/`, `/gioi-thieu`, `/hoi-sinh-vien-viet-nam`, `/to-chuc`, `/tin-tuc`, `/su-kien`, `/cuoc-thi`, `/van-ban`, `/tra-cuu-gcn`) enforcing strict visibility predicates (`status = 'published'`, `visibility = 'public'`, and non-withdrawn state). The `(student-portal)` group hosts `/dang-ky`, `/dang-nhap`, `/portal`, `/hoi-vien/[token]`, and `/the-hoi-vien/[token]`, while `(workspace)` isolates `/workspace` and `/workspace/editor`. Dedicated API endpoints (`/api/member-card` and `/api/contests/grade`) keep HMAC signing keys and contest answer keys strictly on the server.

### 3.7.2 Security, Cryptographic Verification, and Concurrency Mechanisms

Dual-session isolation maintains separate HTTP-only session tokens and cookies for Student Members (`/portal`) and E-Office staff (`/workspace`), letting student leaders access both workspaces simultaneously without token collision. Email and 10-digit `MSSV` parsers extract faculty codes (`cit`, `bbs`, `set`, `sns`) and enrollment cohorts during onboarding. Digital Member Cards serialize `[studentId, name, branch, rank]` in Base64URL signed with a 43-character `HMAC-SHA256` digest using separated preview and production keys, verified against a `2000`-character cap, strict regex format, and constant-time equality (`timingSafeEqual`) to defeat timing attacks [11].

Rich HTML editor output passes through allowlist sanitization stripping `<script>`, inline event handlers, and `javascript:` URIs before persistence or rendering [13]. CSV and spreadsheet exports neutralize formula prefixes (`=`, `+`, `-`, `@`, tab, carriage return) with a leading apostrophe per RFC 4180 [12], [13]. At the data tier, PostgreSQL Row-Level Security policies isolate private SV5T evidence (`auth.uid() = member_id`), draft versions, and unit-scoped records [8], while asset loan checks, waitlist promotions, `HSVPoint` inserts, and contest locking run inside row-locked ACID transactions (`SELECT ... FOR UPDATE`) [7]. Attachments (`<= 100 MB`) reside in private buckets served via time-limited signed URLs, with orphan cleanup checking active tables, draft caches, and audit logs before object removal.
