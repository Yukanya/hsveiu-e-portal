# CHAPTER 3. PROPOSED APPROACH, SYSTEM ANALYSIS, AND DESIGN

## 3.1 Software Engineering Methodology and Requirements Engineering

The HSV EIU E-Portal and E-Office system follows an iterative, architecture-centric Software Engineering methodology. Requirements elicitation and specification adhere to ISO/IEC/IEEE 29148:2018 [1], translating institutional governance charters, departmental workflows, and administrative regulations into verifiable Functional Requirements (`FR`) and Non-Functional Requirements (`NFR`).

System analysis separates three complementary views. Process and data-flow modeling uses Gane and Sarson alongside Yourdon and DeMarco Data Flow Diagrams across Levels 0, 1, and 2 [4] to trace how external inputs move through transformations and persist across nine logical data stores. Object-oriented behavioral modeling follows OMG UML 2.5.1 [2] across eight Use Case Diagrams (positioning external actors outside the system boundary with undirected associations and directional `<<include>>` or `<<extend>>` dependencies), 26 Swimlane Activity Diagrams, and three Sequence Diagrams. Relational data modeling normalizes all operational entities to Third Normal Form (3NF) across 33 PostgreSQL 16 tables protected by Row-Level Security [6], [8].

## 3.2 System Requirements Specification

### 3.2.1 Functional Requirements

Table 2 specifies all 35 functional requirements grouped across the platform's three web zones and seven core subsystems.

**Table 2. Functional Requirements Specification (FR-01 to FR-35)**

| ID | Subsystem | Requirement Description | Primary Scope |
|---|---|---|---|
| FR-01 | Public E-Portal | Display university-branded home portal, Term II executive directory (`15` BCH, `5` BKT), and HSV Vietnam heritage pages. | Public E-Portal |
| FR-02 | Public E-Portal | Browse and filter all `25` faculty-cohort branches and `30` clubs, teams, and groups by faculty, cohort, or category, with unit detail pages. | Public E-Portal |
| FR-03 | Public E-Portal | Publish and filter news articles across four categories (`TIN_HOAT_DONG`, `SINH_VIEN_5_TOT`, `TUYEN_TRUYEN`, `THONG_BAO`) and administrative levels. | Public E-Portal |
| FR-04 | Public E-Portal | Publish events with real-time Vietnam timezone status tags (`7` states), seat counters, SV5T criterion tags, and Green Event flags. | Public E-Portal |
| FR-05 | Public E-Portal | Provide a searchable official document registry filtering by document type, policy field, issuing body, and validity status. | Public E-Portal |
| FR-06 | Public E-Portal | Verify issued certificates (`/tra-cuu-gcn`) by `MSSV`, `GCN` code, recipient name, or normalized decision number with Appendix 2 preview. | Public E-Portal |
| FR-07 | Identity and Auth | Support Student Member registration requiring `@eiu.edu.vn` email, 10-digit `MSSV`, cohort, faculty, phone, and `>= 8`-character password; reject duplicates. | Student Member |
| FR-08 | Identity and Auth | Parse `@eiu.edu.vn` emails (`cit`, `bbs`, `set`, `sns` and cohort digits) and auto-route new registrations as `waiting` admission requests to Branch `01`. | Student Member |
| FR-09 | Identity and Auth | Authenticate Student Members via Google Workspace OAuth 2.0 or credentials and E-Office accounts via isolated scoped credentials on `/dang-nhap`. | Dual Auth |
| FR-10 | Identity and Auth | Issue single-use, 15-minute expiring password-reset tokens exclusively for existing Student Member accounts. | Student Member |
| FR-11 | Member Portal | Maintain personal profile attributes (`avatar`, `cover`, `bio`, `interests`, `achievements`) and personal social wall with post pinning, likes, comments, and owner comment hiding. | Student Member |
| FR-12 | Member Portal | Enable revocable UUID guest profile sharing (`/hoi-vien/[token]`, `/portal?section=preview`) with independent field toggles, excluding private `MSSV` and SV5T evidence. | Student Member |
| FR-13 | Member Portal | Allow members to claim organizational positions per unit; require `tcxdh` approval before visibility and grant zero E-Office privileges upon approval. | Member / Org Dept |
| FR-14 | Member Portal | Issue `HMAC-SHA256` signed Digital Member Cards (`HSV-<MSSV>`) only when holding an active non-archived branch; compute six `HSVPoint` ranks (`Standard` to `Diamond >200`). | Student Member |
| FR-15 | Member Portal | Verify signed Digital Member Cards cross-device via `/the-hoi-vien/[token]` using constant-time signature checks with backward support for legacy `Platinum` tokens. | Public / Verifier |
| FR-16 | Member Portal | Allow logged-in members to report violations on shared posts or comments with snapshots; expose `/workspace?section=moderation` solely to `tg_tgpt` and `ct` without creating tickets. | Member / Moderation |
| FR-17 | Member Portal | Provide a private, academic-year-scoped SV5T 5-Criteria Evidence Notebook isolated from shared profiles and E-Office queues; allow one-time import of passed contest results. | Student Member |
| FR-18 | Unit Governance | Enable Branch accounts (`ch_*`) to admit waiting members (single or batch), propose rejection with mandatory reason for `tcxdh` review, nominate core members, and propose transfers. | Grassroots Units |
| FR-19 | Unit Governance | Enable Club and Team accounts (`clb_*`, `doi_*`) to open recruitment windows, review join applications (accept and forward, or reject), and propose member removals to `tcxdh`. | Grassroots Units |
| FR-20 | Unit Governance | Enable `tcxdh` to open cohorts (auto-creating `4` Branch `01` units and accounts), CRUD units and accounts, link personnel by exact 10-digit `MSSV`, and archive inactive units safely. | Org Dept (`tcxdh`) |
| FR-21 | Leadership and RBAC | Allow President (`ct`) to dynamically delegate approval rights across `4` areas (`vphsv`, `tg_tgpt`, `pt_tgpt`, `tcxdh`) to Vice-Chairs (`pcttt`, `pct_tbkt`) and monitor 24h and overdue progress. | Standing Leadership |
| FR-22 | Editorial and Docs | Provide a WYSIWYG editor (`/workspace/editor`) with optimistic version checks, HTML sanitization, draft UUID isolation, and 5-state approval (`draft`, `review`, `approved`, `published`, `returned`/`rejected`). | Specialized Depts |
| FR-23 | Editorial and Docs | Support unpublishing public content (keeping registrations, attempts, and certificates intact), restoring withdrawn records, and `tg_tgpt`-only permanent news deletion with audit trail. | Specialized Depts |
| FR-24 | Editorial and Docs | Manage incoming and outgoing official documents separating the issuing body (*Ban Thư ký* or Executive Committee) from the advising specialized department. | HSV Office (`vphsv`) |
| FR-25 | Notifications | Deliver 6-level priority workspace notifications, direct unit notices, and `tg_tgpt` Quick Member Broadcasts requiring Standing Committee approval prior to dispatch. | Workspace / Member |
| FR-26 | Events and QR | Enforce event registration cutoffs (`00:00` Vietnam time on event date by default), automatic capacity waitlists, and waitlist promotion upon cancellation. | Member / Movement |
| FR-27 | Events and QR | Allow `pt_tgpt` to open and close timed QR sessions, reject expired or duplicate scans, award `HSVPoint` idempotently once per member-event pair, and seal `MSSV`-sorted attendance. | Movement (`pt_tgpt`) |
| FR-28 | Certificates | Execute a 5-stage certificate dossier pipeline (`expert`, `office`, `approval`, `issuing`, `issued`) with 7-working-day SLA tracking, return-for-supplement loops, and signed decision recording. | Movement / Office / Chair |
| FR-29 | Activity Register | Maintain an internal Activity Register with optimistic concurrency, at most `2` distinct KPI metrics, and dual-sheet `.xlsx` export (Data and Code Legend). | Movement / President |
| FR-30 | Contests | Author online contests supporting `4` question types (`single`, `multiple`, `boolean`, `essay`) with per-question validation before review submission. | Movement (`pt_tgpt`) |
| FR-31 | Contests | Enforce attempt caps, active-tab locking, per-selection auto-save, forced-close auto-submission, server objective grading (`/api/contests/grade`), and `0-100` manual essay grading. | Member / Movement |
| FR-32 | Facilities | Validate asset loans against peak daily concurrent allocated stock across overlapping inclusive dates, and confirm physical unreturned stock at handover. | Units / Office (`vphsv`) |
| FR-33 | Facilities | Support meeting room booking across `4` EIU rooms (`200.B03`, `109.B08`, `111.B08`, `101.B03`) with start and end datetime checks and overlapping approved booking detection. | Units / Office (`vphsv`) |
| FR-34 | Operations | Provide shared and personal Work Calendar (Month, Week, Agenda, 4 categories), 3-column Kanban My Tasks, inter-unit tickets, and Standing Consultations with Chair escalation. | All E-Office Roles |
| FR-35 | Reporting | Allow `tcxdh` or `ct` to issue dynamic report requests (6 field kinds), extend deadlines, return submissions for revision, and track late-flagged versioned unit replies. | Org Dept / Units |

### 3.2.2 Non-Functional Requirements

Table 3 specifies the 12 non-functional requirements governing session security, cryptographic integrity, concurrency, temporal accuracy, and accessibility.

**Table 3. Non-Functional Requirements Specification (NFR-01 to NFR-12)**

| ID | Category | Requirement Target and Verification Criterion |
|---|---|---|
| NFR-01 | Session Isolation | Student Member sessions (`/portal`) and E-Office sessions (`/workspace`) must maintain independent HTTP-only cookies and storage scopes; signing out of one must not affect the other. |
| NFR-02 | Cryptographic Integrity | Digital Member Card tokens must use `HMAC-SHA256` with server-only secret keys, constant-time signature verification, and separated preview and production signing keys. |
| NFR-03 | Injection and XSS Defense | Rich HTML submissions must pass allowlist sanitization before storage or render; tabular exports must escape leading formula prefixes (`=`, `+`, `-`, `@`, tab, CR) per RFC 4180. |
| NFR-04 | Fine-Grained Access Control | PostgreSQL Row-Level Security (RLS) and server route guards must block cross-unit mutations, unauthorized moderation panels, and direct URL bypasses for unapproved items. |
| NFR-05 | Transactional Concurrency | Asset loan allocation checks, event waitlist promotion, `HSVPoint` awarding, and contest attempt submission must execute inside ACID transactions with row locks (`SELECT ... FOR UPDATE`). |
| NFR-06 | Optimistic Versioning | Concurrent edits to content drafts and activity register rows must validate optimistic version tokens and reject stale overwrites with explicit user alerts. |
| NFR-07 | Temporal and SLA Accuracy | Deadlines, calendar grids, event status labels, and certificate SLA calculations must evaluate deterministically in `Asia/Ho_Chi_Minh` (`UTC+7`) regardless of client timezone. |
| NFR-08 | Accessibility | All public and operational interfaces must meet W3C WCAG 2.1 Level AA (`>= 4.5:1` body contrast, `>= 3:1` large headings, `Skip-to-Content`, `>= 40x40 px` touch targets, semantic ARIA). |
| NFR-09 | Performance | Public server-rendered pages must achieve First Contentful Paint under `1.5 s` on campus broadband; server grading and card signing API calls must complete under `150 ms` at p95. |
| NFR-10 | Media and QR Constraints | Private object uploads support attachments up to `100 MB` with MIME verification and orphan-reference checks before cleanup; QR payloads exceeding `213` bytes must auto-size without truncation. |
| NFR-11 | Auditability | State transitions across content, dossiers, tickets, unit requests, reports, and moderation actions must append immutable actor, action, timestamp, and note audit entries. |
| NFR-12 | Maintainability | Domain business logic must enforce strict static typing with zero type or lint errors and pass a comprehensive automated unit and workflow regression suite (`>= 70` test assertions). |

## 3.3 Stakeholder and Role-Based Access Control (RBAC) Analysis

Figure 1 illustrates the three-tier governance hierarchy and scoped E-Office account mapping aligned with NIST RBAC [3]. Rather than relying on static permissions alone, presidential delegation grants dynamically route departmental queues between the President (`ct`) and Standing Vice-Chairs (`pcttt`, `pct_tbkt`).

![Figure 1. HSV EIU Term II Organizational Governance and RBAC Hierarchy](../diagrams/D02.png)

Table 4 defines the complete RBAC permission matrix across visitors, student members, grassroots unit accounts, specialized departments, Vice-Chairs, and the President.

**Table 4. System Role-Based Access Control (RBAC) Permission Matrix**

| Capability or Module | Visitor | Member | Branch (`ch_*`) | Club (`clb_*`) | Office (`vphsv`) | Propaganda (`tg_tgpt`) | Movement (`pt_tgpt`) | Org Dept (`tcxdh`) | Vice-Chair (`pct*`) | President (`ct`) |
|---|---|---|---|---|---|---|---|---|---|---|
| Public E-Portal and GCN Lookup | Read | Read | Read | Read | Read | Read | Read | Read | Read | Read |
| Personal Profile, Wall and SV5T Notebook | - | CRUD Own | - | - | - | - | - | - | - | - |
| Digital Member Card and Event QR Scan | Verify | Own Card | - | - | - | - | - | - | - | - |
| Calendar, Tasks, Tickets and Facilities | - | - | Own/Send | Own/Send | Own/Send | Own/Send | Own/Send | Own/Send | Own/Send | Full/Track |
| Asset Inventory and Loan/Room Approval | - | - | Request | Request | **Approve** | Request | Request | Request | View | Full |
| Official Documents Registry | Public | Public | Read Int | Read Int | **CRUD/Sync** | Read Int | Read Int | Read Int | Read Int | **Full** |
| News Editorial and WYSIWYG Editor | Public | Public | - | - | - | **CRUD/Erase** | - | - | Delegated | **Approve** |
| Quick Member Broadcasts | - | Receive | Unit Notice | Unit Notice | - | Compose | - | - | Delegated | Fallback/All |
| Content Violation Moderation | - | Report | - | - | - | **Moderate** | - | - | - | **Moderate** |
| Events, QR Attendance and Contests | Public | Join/Exam | - | - | - | - | **CRUD/Grade** | - | Delegated | **Approve** |
| Five-Stage Certificate Dossiers | Verify | View Own | - | - | **Review** | - | **Submit** | - | Delegated | **Sign/Issue** |
| Activity Register and `.xlsx` Export | - | - | - | - | - | - | **CRUD/Export** | - | - | **Full** |
| Units, Cohorts, Rosters and Position Claims | - | Claim Pos | Admit/Core | Recruit | - | - | - | **CRUD/Approve** | - | **Full** |
| Dynamic Report Requests and Replies | - | - | Submit | Submit | - | - | - | **Issue/Review** | - | **Full** |
| Vice-Chair Area Delegation (`grants`) | - | - | - | - | - | - | - | - | Assigned | **Configure** |

## 3.4 Data Flow Modeling (Structured Analysis)

### 3.4.1 Context Diagram (DFD Level 0)

Figure 2 presents the Level 0 Context Diagram, establishing the boundary between the integrated HSV EIU E-Portal and E-Office system (`0.0`) and its six external entities: Public Visitors, Student Members (`@eiu.edu.vn`), Standing Leadership, Specialized Departments, Grassroots Units, and Google Workspace OAuth 2.0.

![Figure 2. Context Diagram (DFD Level 0)](../diagrams/D03.png)

### 3.4.2 System Overview Diagram (DFD Level 1)

Figure 3 decomposes process `0.0` into eight functional processes (`1.0` through `8.0`) exchanging data with nine logical data stores (`D1` through `D9`) via a unified transactional persistence bus.

![Figure 3. System Overview Diagram (DFD Level 1)](../diagrams/D04.png)

Table 5 maps the logical contents, producer processes, and consumer processes across stores `D1` through `D9`.

**Table 5. DFD Level 1 Logical Data Store Summary**

| Data Store | Logical Contents | Primary Producer Processes | Primary Consumer Processes |
|---|---|---|---|
| **D1** | Users, Members (`@eiu.edu.vn`, `MSSV`), Office Accounts, RBAC Grants | `1.0` Onboarding, Admin/Chair | `1.0`-`8.0` (RBAC and Session Guards) |
| **D2** | Units (`25` Branches, `30` Clubs), Memberships, Unit Requests, Recruitment | `1.0` Onboarding and Unit Membership | `1.0`, `6.0`, `8.0` |
| **D3** | Polymorphic Contents (`document`, `news`, `event`, `contest`), Drafts, History | `2.0` Editorial and Publishing | `2.0`, `3.0`, `4.0`, Public Portal |
| **D4** | Events, Registrations, Waitlists, Timed QR Check-in Sessions | `3.0` Events and QR Attendance | `3.0`, `6.0`, Member Portal |
| **D5** | Certificate Dossiers (`expert` to `issued`) and Issued `GCN` Snapshots | `3.0` Events and Certificates | `3.0`, Public `/tra-cuu-gcn` |
| **D6** | Contest Questions, Timed Attempts, Essay Scores, Best Results | `4.0` Contests and Grading | `4.0`, `5.0`, `6.0` |
| **D7** | Member Profiles, Social Wall Posts/Comments, Violations, `HSVPoint`, SV5T | `5.0` Social/SV5T, `6.0` Card/Points | `5.0`, `6.0`, Moderation |
| **D8** | Tickets (10 kinds), Asset Inventory, Asset Loans, Meeting Room Bookings | `7.0` Facilities and Consultations | `7.0`, `8.0` |
| **D9** | Report Requests, Submissions, Calendar, Tasks, Activity Register, Audit Logs | `8.0` Reporting and Register, All (`Audit`) | `8.0`, Leadership Progress |

### 3.4.3 Detailed Data Flow Diagrams (DFD Level 2)

Figures 4 through 7 decompose the four highest-complexity system processes (`2.0`, `3.0`, `1.0`, and `7.0`) into deterministic sub-processes and store writes. Process `2.0` (Figure 4) handles sanitized WYSIWYG composition (`2.1`), delegation-aware approval and return loops (`2.2`), public portal visibility synchronization (`2.3`), and non-destructive content withdrawal, restoration, and news erasure logging (`2.4`) touching `D3`, `D1`, and `D9`.

![Figure 4. DFD Level 2: Process 2.0 Content Editorial, Approval and Publication](../diagrams/D05.png)

Process `3.0` (Figure 5) decomposes event seat allocation with waitlist promotion (`3.1`), timed QR attendance verification with duplicate rejection (`3.2`), idempotent `HSVPoint` awarding (`3.3`), and the five-stage certificate dossier approval flow ending in immutable public `GCN` records (`3.4`).

![Figure 5. DFD Level 2: Process 3.0 Event Attendance and Certificates](../diagrams/D06.png)

Process `1.0` (Figure 6) handles `@eiu.edu.vn` email and `MSSV` parsing into Branch `01` (`1.1`), branch admission and core/transfer requests (`1.2`), club recruitment applications (`1.3`), and `tcxdh` roster auditing and cohort provisioning (`1.4`).

![Figure 6. DFD Level 2: Process 1.0 Onboarding, Branch Admission and Recruitment](../diagrams/D07.png)

Process `7.0` (Figure 7) decomposes daily peak concurrent asset stock validation (`7.1`), overlapping meeting room conflict checks (`7.2`), physical handover stock verification (`7.3`), and Standing Committee consultation routing (`7.4`).

![Figure 7. DFD Level 2: Process 7.0 Facilities, Tickets and Consultations](../diagrams/D08.png)

## 3.5 Functional Modeling (UML 2.5 Use Case Analysis)

### 3.5.1 General Use Case Diagram

Figure 8 presents the top-level UML 2.5 Use Case Diagram. In accordance with UML 2.5.1 [2], all external actors reside outside the system boundary, associations are solid lines without arrows, `Student Member` generalizes `Public Visitor`, and `President` generalizes `Vice-Chair`.

![Figure 8. General UML 2.5 Use Case Diagram](../diagrams/D09.png)

### 3.5.2 Detailed Subsystem Use Case Diagrams and Specifications

The seven primary use cases decompose into seven subsystem diagrams (Figures 9 through 15) paired with formal use case specifications in Tables 6 through 12.

Subsystem 1 (Figure 9) covers public navigation, directory filtering, live status evaluation, certificate lookup normalization, and `HMAC-SHA256` card verification, detailed for verification workflows in Table 6.

![Figure 9. Detailed Use Case: Public E-Portal Discovery and Verification](../diagrams/D10.png)

**Table 6. Use Case Specification: UC-01 Public Certificate and Digital Card Verification**

| Attribute | Specification |
|---|---|
| Use Case ID and Name | `UC-01.4 / UC-01.5`: Public Certificate (`GCN`) Lookup and Digital Card Verification |
| Primary Actor | Public Visitor (or Student Member) |
| Preconditions | Target certificate decision has reached `issued` status, or a signed `HMAC-SHA256` card URL `/the-hoi-vien/[token]` is scanned. |
| Main Flow | 1. Visitor opens `/tra-cuu-gcn` or scans QR.<br>2. System normalizes decision query format or validates Base64URL and constant-time HMAC signature.<br>3. System displays `MSSV`-sorted certificate roster and Appendix 2 preview or verified card tier (`Platinum` mapped to `Diamond`). |
| Alternative or Exception | Invalid or tampered HMAC signatures return a verification-rejected notice without exposing member data; unmatched `MSSV` decodes cohort/faculty metadata while showing zero issued certificates. |
| Postconditions | Verification outcome is rendered read-only with zero state mutation. |

Subsystem 2 (Figure 10) models registration, Branch `01` auto-routing, dual-portal sign-in, branch admissions, core nominations, inter-branch transfers, club recruitment, and `tcxdh` cohort management, specified for onboarding in Table 7.

![Figure 10. Detailed Use Case: Authentication, Onboarding and Unit Membership](../diagrams/D11.png)

**Table 7. Use Case Specification: UC-02 Student Onboarding and Branch Admission**

| Attribute | Specification |
|---|---|
| Use Case ID and Name | `UC-02.1 / UC-02.4`: Student Registration, Branch `01` Auto-Routing and Admission |
| Primary and Secondary Actors | Student Member (Primary), Branch Account `ch_*` and `tcxdh` (Secondary), Google OAuth (External) |
| Preconditions | Cohort-Faculty Branch `01` (e.g., `25CNTT01`) is active and unarchived; email (`@eiu.edu.vn`) and 10-digit `MSSV` are unique. |
| Main Flow | 1. Student submits `/dang-ky` form.<br>2. System validates password (`>= 8` chars), uniqueness, and faculty/cohort mapping (`BBS->QTKD`, `CIT->CNTT`, `SET->KT`, `SNS->KHSK`).<br>3. System creates member account, private profile, and `waiting` admission request in Branch `01`.<br>4. Branch account admits single or all waiting members into active membership. |
| Alternative or Exception | Duplicate email/MSSV or inactive Branch `01` aborts registration cleanly; if a Branch proposes rejection with mandatory reason, the request escalates to `tcxdh` for final rejection or return to `waiting`. |
| Postconditions | Member holds one active non-archived Branch membership and becomes eligible for Digital Card issuance. |

Subsystem 3 (Figure 11) details profile management, organizational position claims, `HMAC-SHA256` member cards, social wall interactions, revocable sharing, violation reporting, and private SV5T evidence tracking, specified in Table 8.

![Figure 11. Detailed Use Case: Student Member Portal and SV5T Notebook](../diagrams/D12.png)

**Table 8. Use Case Specification: UC-03 Profile Sharing and Violation Moderation**

| Attribute | Specification |
|---|---|
| Use Case ID and Name | `UC-03.4 / UC-03.5`: Revocable Profile Sharing and Content Violation Moderation |
| Primary and Secondary Actors | Student Member (Primary), `tg_tgpt` and `ct` (Secondary Moderators) |
| Preconditions | Profile owner enabled sharing (`shareToken` generated); reporter is an authenticated Student Member. |
| Main Flow | 1. Owner toggles visible fields and shared wall posts.<br>2. Visitor views `/hoi-vien/[token]` with private `MSSV` and SV5T evidence omitted.<br>3. Logged-in peer reports a shared post or comment with a reason.<br>4. System snapshots content and unlocks `/workspace?section=moderation` exclusively for `tg_tgpt` and `ct`.<br>5. Moderator hides or restores the item with a logged reason and notifies author and reporter. |
| Alternative or Exception | Post owners cannot unhide officer-hidden content; violation reporting never generates an E-Office ticket or unit report. |
| Postconditions | Moderation action appends to immutable violation history; author and reporter notifications update. |

Subsystem 4 (Figure 12) models official document registration, WYSIWYG editorial authoring, Vice-Chair area delegation, review loops, Quick Member Broadcasts, and unpublishing controls, specified in Table 9.

![Figure 12. Detailed Use Case: Content Editorial, Delegation and Publishing](../diagrams/D13.png)

**Table 9. Use Case Specification: UC-04 Delegated Content Approval and Publishing**

| Attribute | Specification |
|---|---|
| Use Case ID and Name | `UC-04.2 / UC-04.5`: WYSIWYG Editorial, Delegated Review and Public Publishing |
| Primary and Secondary Actors | Specialized Department (`vphsv`, `tg_tgpt`, `pt_tgpt`), President and Delegated Vice-Chair (`ct`, `pcttt`, `pct_tbkt`) |
| Preconditions | Authoring account holds operational rights for the target content type; draft passes HTML sanitization and required-field checks. |
| Main Flow | 1. Author composes content in `/workspace/editor` and submits for review (`status = review`).<br>2. System routes item to `ct` and any Vice-Chair holding active delegation for that area.<br>3. Approver reviews draft and approves (`status = approved`) or attaches feedback.<br>4. Author confirms public release (`status = published`), displaying the record on the Public E-Portal. |
| Alternative or Exception | Approvers may return items (`returned`) for revision or reject (`rejected`) with explanation; optimistic version mismatches block stale saves. |
| Postconditions | Published item is visible publicly with full audit log; withdrawal and restoration retain original publish timestamps. |

Subsystem 5 (Figure 13) covers event registrations, timed QR check-ins, `HSVPoint` awarding, multi-stage certificate dossiers, and Activity Register exports, specified in Table 10.

![Figure 13. Detailed Use Case: Events, QR Check-In, Certificates and Register](../diagrams/D14.png)

**Table 10. Use Case Specification: UC-05 Event Attendance and Certificate Dossier Pipeline**

| Attribute | Specification |
|---|---|
| Use Case ID and Name | `UC-05.4 / UC-05.5`: Timed QR Attendance and Five-Stage Certificate Issuance |
| Primary and Secondary Actors | Movement Wing `pt_tgpt` (Primary), Student Member, `vphsv`, Delegated Vice-Chair and `ct` |
| Preconditions | Event volunteer-day eligibility is approved; QR session is opened/sealed; attendee list is sorted ascending by 10-digit `MSSV`. |
| Main Flow | 1. `pt_tgpt` opens timed QR; members scan to record `present` and earn `HSVPoint` once.<br>2. `pt_tgpt` closes QR, seals attendance, and submits dossier (`expert -> office`).<br>3. `vphsv` checks Appendix 1 formatting and the 7-working-day SLA (`office -> approval`).<br>4. Delegated Vice-Chair or `ct` approves (`approval -> issuing`).<br>5. `ct` records signed decision number (`issuing -> issued`), snapshotting immutable `GCN` certificates. |
| Alternative or Exception | Expired or duplicate QR scans fail safely; returned dossiers (`returned`) allow `pt_tgpt` to open a new QR session and resubmit updated `MSSV` rosters. |
| Postconditions | Issued certificates appear immediately in `/portal?section=certificates` and `/tra-cuu-gcn`. |

Subsystem 6 (Figure 14) models online contest authoring across four question types, single-tab timed execution, server objective grading, and manual essay scoring, specified in Table 11.

![Figure 14. Detailed Use Case: Online Contests and Hybrid Assessment](../diagrams/D15.png)

**Table 11. Use Case Specification: UC-06 Online Contest Execution and Hybrid Grading**

| Attribute | Specification |
|---|---|
| Use Case ID and Name | `UC-06.1 / UC-06.3`: Timed Contest Attempt and Hybrid Objective/Essay Grading |
| Primary and Secondary Actors | Student Member (Primary), Movement Wing `pt_tgpt` (Grader) |
| Preconditions | Contest is published, current time falls within `[startTime, endTime]`, and member attempts `< maxAttempts`. |
| Main Flow | 1. Member starts attempt; system snapshots `hsvPoints` and computes exam deadline.<br>2. Member answers `single`, `multiple`, `boolean`, and `essay` items with per-selection auto-save.<br>3. On submit (or timeout/reload confirmation), `/api/contests/grade` scores objective questions.<br>4. For attempts with essays, `pt_tgpt` scores each on a `0-100` scale with equal question weights; upon completion, system computes pass state and awards `HSVPoint` once. |
| Alternative or Exception | Offline errors retain a retry submission state without losing answers; duplicate submit calls never double-count attempts or points. |
| Postconditions | Attempt finalizes, best mark updates, and passed students may import the result once into their SV5T notebook. |

Subsystem 7 (Figure 15) covers E-Office calendars, Kanban tasks, inter-unit tickets, facility loans, room scheduling, consultations, and dynamic reporting, detailed for facility concurrency in Table 12.

![Figure 15. Detailed Use Case: E-Office Operations, Facilities and Reporting](../diagrams/D16.png)

**Table 12. Use Case Specification: UC-07 Concurrent Asset Loan and Room Booking**

| Attribute | Specification |
|---|---|
| Use Case ID and Name | `UC-07.3 / UC-07.4`: Peak-Daily Concurrent Asset Loan and Meeting Room Scheduling |
| Primary and Secondary Actors | Grassroots Unit or Specialized Dept (Primary), HSV Office `vphsv` (Reviewer) |
| Preconditions | Valid inclusive date or datetime window (`end >= start`); valid inventory item or custom request; room is one of `4` EIU rooms. |
| Main Flow | 1. Requester enters asset quantity and `[start, end]` dates (or room, timespan, attendees).<br>2. System computes maximum concurrent allocated units per calendar day across `new`, `working`, `approved`, and `borrowed` tickets.<br>3. Valid loans (and room bookings checked against overlapping approved slots) route to `vphsv`.<br>4. `vphsv` approves, verifies physical unreturned stock at handover (`borrowed`), and marks return (`done`). |
| Alternative or Exception | Over-allocated loans fail at both submission and approval; completed (`done`) loans remain locked and clone into new requests if borrowed again. |
| Postconditions | Projected daily concurrency and physical stock stay consistent with full audit history. |
