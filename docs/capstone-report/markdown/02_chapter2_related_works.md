# CHAPTER 2. RELATED WORKS

Software tools used in university student governance generally fall into three classes: international commercial student-engagement SaaS platforms, fragmented consumer toolchains in Vietnamese universities, and traditional enterprise e-office suites. Reviewing these three approaches establishes the technical and regulatory requirements that shaped the HSV EIU E-Portal and E-Office architecture.

## 2.1 Commercial Higher-Education Student Engagement Platforms

International campuses commonly deploy commercial Software-as-a-Service (SaaS) suites such as Anthology Engage [15], CampusGroups [16], and Modern Campus Presence [17]. These systems offer searchable organization directories, club signups, event calendars, QR attendance scanning, and co-curricular transcripts tied to institutional Single Sign-On (SSO). Several also support simple budget and room approval forms.

However, commercial SaaS platforms fit poorly with Vietnamese student governance for two reasons. First, they assume flat club-officer hierarchies rather than the statutory three-tier structure of the Vietnam Students' Association: a university-level Executive Committee and Inspection Board (Level 01), specialized functional wings (Level 02), and dual grassroots units distinguishing mandatory cohort-faculty branches from voluntary clubs and teams (Level 03). Second, closed-source SaaS workflows cannot natively enforce local regulatory rules, including volunteer-day role multipliers (`×1`, `×2`, `×3`), ascending `MSSV`-sorted certificate appendices, 7-working-day issuance SLA tracking, weighted-quarter GPA calculations, and Standing Committee area delegation.

## 2.2 Fragmented Ad-Hoc Workflows in Vietnamese University Student Unions

Many Vietnamese university student associations rely on consumer tools: social media pages or static portals for announcements, Google Forms for event registration and club recruitment, Google Sheets for attendance and equipment lists, and messaging groups for draft reviews. While this stack avoids custom software maintenance, it fails under real administrative load.

Disconnecting registration, attendance, and certificate rosters across spreadsheets forces coordinators to deduplicate 10-digit student IDs and merge role lists manually within tight issuance windows. Shared spreadsheets provide no atomic concurrency control against over-booking overlapping equipment loan dates. Public Google Forms also lack `@eiu.edu.vn` faculty and cohort parsing to route incoming students to Branch `01`, while student evidence files accumulate across personal cloud folders without unified role-based access control (RBAC) or retention tracking.

## 2.3 Traditional Administrative E-Office Systems

Domestic administrative E-Office platforms (such as VNPT iOffice or MISA AMIS) specialize in formal incoming and outgoing document registries, executive routing, and hierarchical audit logs. Although reliable for civil-service dispatch, traditional back-office suites omit public accessibility compliance (`WCAG 2.1 AA`), cryptographic QR-verifiable digital student cards, timed online contests with essay grading queues, participation point tracking, and private student evidence notebooks. Forcing undergraduates into an enterprise ERP solely to register for campus events or verify certificates creates unnecessary adoption friction.

## 2.4 Comparative Feature Analysis

Table 1 compares existing governance system classes against the HSV EIU E-Portal and E-Office across twelve domain and technical criteria.

**Table 1. Feature Comparison Matrix Across Student Governance Systems**

| No. | Evaluation Criterion | Commercial SaaS (Anthology / CampusGroups) | Ad-Hoc Stack (Forms / Sheets / Messaging) | Traditional E-Office Suites | HSV EIU E-Portal and E-Office |
|---|---|---|---|---|---|
| 1 | Public E-Portal and Document Registry | Partial (Events and clubs only) | Fragmented (Social and static web) | No (Internal staff only) | **Full** (News, Events, Docs, Orgs, GCN Lookup) |
| 2 | Dual Isolated Sessions (Member vs. Office) | Single role-switched session | None (Separate consumer tools) | Single enterprise login | **Full** (Isolated `/portal` and `/workspace` sessions) |
| 3 | Statutory 3-Tier Association Hierarchy | Flat club model | Unenforced folders | Fixed corporate departments | **Full** (15 BCH, 3 Depts, 25 Branches, 30 Clubs) |
| 4 | Dynamic Vice-Chair Delegation | Static role permissions | Informal chat delegation | Static workflow routes | **Full** (Per-area real-time delegation matrix) |
| 5 | Auto Branch `01` Onboarding (`@eiu.edu.vn`) | Manual or CSV roster sync | Manual spreadsheet sorting | Not applicable | **Full** (Automated faculty/cohort parser and routing) |
| 6 | Multi-Stage Certificate Dossier Pipeline | Generic badges only | Manual spreadsheet and Word merge | Generic document dispatch | **Full** (Multipliers, MSSV sort, 5 stages and SLA) |
| 7 | Signed Digital Member Card and QR | Proprietary app barcode | None | None | **Full** (`HMAC-SHA256` URL and 6 `HSVPoint` tiers) |
| 8 | Peak-Daily Concurrent Asset Loan Guard | Basic calendar reservation | Spreadsheet conflicts | Basic inventory log | **Full** (Per-day peak overlap and handover stock guard) |
| 9 | Hybrid Objective and Essay Online Contests | External quiz add-on | Basic forms without essay queue | None | **Full** (4 question types, auto-save, essay grading UI) |
| 10 | Private SV5T 5-Criteria Self-Tracking | Co-curricular checklist | Personal cloud folders | None | **Full** (Year-scoped, isolated from shared links) |
| 11 | Dynamic 6-Type Grassroots Reporting | Static survey forms | Separate online forms | Fixed templates | **Full** (Custom schema builder and late-flagged versions) |
| 12 | Formula-Injection and XSS Security Guards | Vendor managed | Unprotected CSV exports | Vendor managed | **Full** (RFC 4180 CSV guard, HTML sanitizer, RLS) |

## 2.5 Gap Analysis and Positioning

The comparison in Table 1 exposes a clear architectural gap: no available platform unifies public institutional transparency, student co-curricular tools, and legally compliant three-tier association administration in one normalized schema. Commercial suites miss statutory Vietnamese governance structures, consumer spreadsheets break under concurrent resource reservations and audit requirements, and enterprise E-Office tools exclude student self-service.

The HSV EIU E-Portal and E-Office addresses this gap through four design decisions. Public discovery, student self-service (`/portal`), and officer operations (`/workspace`) share a unified PostgreSQL 16 schema while maintaining isolated authentication cookies and route guards. Domain policies, including Branch `01` placement, volunteer-day multipliers, 7-working-day SLA tracking, ascending `MSSV` sorting, and 15-minute reset tokens, execute deterministically in server domain logic and database constraints. Stateless `HMAC-SHA256` card routes (`/the-hoi-vien/[token]`) and public certificate verification (`/tra-cuu-gcn`) authenticate credentials cross-device without exposing private records. Finally, engineering artifacts conform to ISO/IEC/IEEE 29148 [1], OMG UML 2.5.1 [2], Yourdon Structured Analysis [4], NIST RBAC [3], and W3C WCAG 2.1 Level AA [10].
