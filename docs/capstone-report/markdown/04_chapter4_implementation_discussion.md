# CHAPTER 4. SYSTEM IMPLEMENTATION, APPLICATION SCREENS, AND DISCUSSION

## 4.1 Technology Stack and Visual Design System

The platform is built as a full-stack TypeScript web application on **Next.js 16.4.6** (App Router), **React 19.3.0**, **TypeScript 5**, and **Tailwind CSS 4**. Standardized UI icons use `lucide-react` (`1.63.0`), bidirectional QR generation and camera scanning use `qrcode.react` (`4.2.0`) and `jsqr` (`1.4.0`), and dual-sheet Excel exports run on `write-excel-file` (`4.1.13`) without temporary server files. Table 46 summarizes the production stack.

**Table 46. Implemented Technology Stack and Engineering Libraries**

| Layer | Technology or Library | Purpose in HSV EIU E-Portal and E-Office |
|---|---|---|
| Framework and Runtime | Next.js `16.4.6`, React `19.3.0`, Node.js | App Router route groups, SSR/RSC rendering, API route handlers |
| Language and Typing | TypeScript `5` | Strict compile-time domain modeling across `33` normalized entities |
| Styling and UI | Tailwind CSS `4`, CSS Modules, `lucide-react` | `70%` EIU Academic Heritage and `30%` HSV Youth Identity visual tokens |
| Persistence and Auth | PostgreSQL 16 (Supabase RLS), Google OAuth 2.0 | Normalized relational data, ACID row locks, isolated sessions |
| Cryptography and QR | Node `node:crypto`, `qrcode.react`, `jsqr` | `HMAC-SHA256` card tokens, event QR check-in, document verification QR |
| Document Export | `write-excel-file` `4.1.13`, RFC 4180 CSV guard | Dual-sheet `.xlsx` Activity Register and formula-safe exports |
| Quality Verification | Automated Unit and Workflow Runner, ESLint `9` | `76` automated domain, workflow, concurrency, and security test cases |

Visual styling blends 70% EIU Academic Heritage with 30% HSV Youth Identity. Primary colors pair Institutional Navy (`#133F68`, `#02294E` deep hero, `#144069` dropdowns) with HSV Youth Blue (`#0054A6`, `#00BCFF` cyan accent), EIU Gold (`#A68556`, `#DED1BE`), Crimson (`#C10230`), and Amber (`#FCB900`). Typography pairs `Montserrat` for headings and navigation controls, `Be Vietnam Pro` for Vietnamese body prose and operational tables, and `Crimson Text` for academic footers, decision identifiers, 10-digit student IDs, and KPI counters.

Layout geometry enforces `0px` sharp square corners (`rounded-none`) across content cards, hero banners, dropdown panels, and data tables, with `3-4px` radii on inputs and buttons and pill radii reserved for filter chips and tabs. All screens comply with W3C WCAG 2.1 Level AA [10], maintaining at least `4.5:1` body text contrast, skip-to-content landmarks, semantic ARIA roles, and `40x40 px` minimum touch targets.

## 4.2 Application Screens and Functional Walkthrough

Figures 49 through 98 show 50 live screenshots captured from the running application across the Public E-Portal, Student Member Portal, and E-Office Workspace.

### 4.2.1 Public E-Portal Screens

The landing page `/` opens with the dual EIU and HSV header, Term II slogan banner (*"Trí sáng - Đồng tâm - Vươn tầm - Cất cánh"*), and primary navigation to News, Events, Documents, Organization Directory, and Certificate Lookup (Figure 49). Immediately below, the homepage presents the Five-Good Student callout panel, Bento-grid news highlights, upcoming event cards with live seat badges, and the institutional footer (Figure 50).

![Figure 49. Public E-Portal Home Hero and Navigation Bar](../screenshots/S01_home_hero.png)

![Figure 50. Public E-Portal Bento News Grid and Event Highlights](../screenshots/S02_home_bento_news_events.png)

Institutional background pages present Term II organizational structures, the 15-member Executive Committee, the 5-member Inspection Board, and specialized department duties on `/gioi-thieu` (Figure 51), alongside national Students' Association heritage milestones and emblems on `/hoi-sinh-vien-viet-nam` (Figure 52).

![Figure 51. About HSV EIU Term II Executive Committee Page](../screenshots/S03_about_hsv_eiu.png)

![Figure 52. Vietnam Students' Association Heritage Page](../screenshots/S04_hsv_vietnam.png)

The organizational directory `/to-chuc` indexes all 25 faculty-cohort branches across four faculties and 30 clubs, teams, and groups with instant filtering by type and cluster (Figure 53). Selecting a unit opens its dedicated page (such as `/to-chuc/chi-hoi-23qtkd01`, Figure 54) showing leadership, faculty assignment, Five-Good Student targets, and recruitment or membership links.

![Figure 53. Organizational Directory of 25 Branches and 30 Clubs and Teams](../screenshots/S05_organization_directory.png)

![Figure 54. Branch Unit Detail Page (`/to-chuc/[slug]`)](../screenshots/S06_organization_unit_detail.png)

Published news stories appear in searchable listing `/tin-tuc` filtered by four editorial categories and university or grassroots level badges (Figure 55). Article detail pages `/tin-tuc/[slug]` render structured sections, pull quotes, related official document tags, and estimated reading time (Figure 56).

![Figure 55. Public News Repository and Category Filters](../screenshots/S07_news_list.png)

![Figure 56. Full News Article Detail Page](../screenshots/S08_news_detail.png)

The public event catalog `/su-kien` displays Five-Good Student criterion filters, seven real-time Vietnam timezone status indicators, seat availability counters, and Green Event tags (Figure 57), while `/cuoc-thi` lists active and past online competitions with durations, attempt caps, pass thresholds, and `HSVPoint` rewards (Figure 58).

![Figure 57. Public Events Catalog with 5-Criteria SV5T Filters](../screenshots/S09_events_catalog.png)

![Figure 58. Public Online Contests Catalog](../screenshots/S10_contests_catalog.png)

The official document registry `/van-ban` filters administrative issuances by document type, policy field, issuing body, and validity status with downloadable files (Figure 59). Finally, public verification on `/tra-cuu-gcn` normalizes decision number queries, validates issuing authority, lists recipients sorted ascending by 10-digit `MSSV`, and previews the Appendix 2 electronic certificate (Figure 60).

![Figure 59. Official Documents Search and Filter Repository](../screenshots/S11_documents_repository.png)

![Figure 60. Public Certificate Lookup and Appendix 2 Verification View](../screenshots/S12_certificate_lookup_modal.png)

### 4.2.2 Authentication and Student Member Portal Screens

Unified authentication at `/dang-nhap` separates Student Member access (`@eiu.edu.vn` credentials or Google Workspace OAuth 2.0 with `?next` preservation, Figure 61) from scoped E-Office account sign-in (`?loai=e-office`, Figure 62).

![Figure 61. Unified Login: Student Member Mode](../screenshots/S13_login_member_tab.png)

![Figure 62. Unified Login: E-Office Scoped Account Mode](../screenshots/S14_login_eoffice_tab.png)

Student registration at `/dang-ky` validates institutional email, full name, 10-digit `MSSV`, cohort, faculty, contact phone, and password rules before routing incoming students automatically to Branch `01` (Figure 63). Existing members can request a 15-minute single-use password reset token through the Forgot Password dialog (Figure 64).

![Figure 63. Student Member Registration Form with Auto Branch 01 Routing](../screenshots/S15_register_member.png)

![Figure 64. Student Member Forgot Password Dialog](../screenshots/S16_forgot_password_modal.png)

After sign-in, `/portal` opens the member's profile hero, active branch badge, personal priorities, and social wall (Figure 65). Members edit their avatar, cover focal position, biography, and self-logged achievements via the profile modal (Figure 66), while configuring independent field visibility toggles and rotating or revoking the `/hoi-vien/[token]` guest link inside Privacy and Share settings (Figure 67).

![Figure 65. Student Member Portal Profile Hero and Personal Wall](../screenshots/S17_portal_profile_wall.png)

![Figure 66. Edit Personal Profile and Achievements Modal](../screenshots/S18_portal_edit_profile_modal.png)

![Figure 67. Privacy Settings and Revocable Share Link Modal](../screenshots/S19_portal_privacy_share_modal.png)

Active branch members view their signed Digital Member Card (`HSV-2524800101`) displaying lifetime `HSVPoint` tier rank and an `HMAC-SHA256` verification QR code readable across devices at `/the-hoi-vien/[token]` (Figure 68). Members can also inspect their public guest representation at `/portal?section=preview` (Figure 69).

![Figure 68. HMAC-SHA256 Verified Digital Member Card View](../screenshots/S20_portal_digital_card.png)

![Figure 69. Guest View Preview of Shared Member Profile](../screenshots/S21_portal_shared_profile_guest.png)

The Units tab (`/portal?section=units`) displays branch and club memberships, unit peer directories, organizational position claims, and club join applications (Figure 70). The Activities tab (`/portal?section=activities`) brings together event registrations, camera QR attendance scanning, and timed online contests (Figure 71).

![Figure 70. Member Portal Units, Peer Roster and Applications Tab](../screenshots/S22_portal_units_applications.png)

![Figure 71. Member Activities, QR Check-in and Contests Tab](../screenshots/S23_portal_activities_qr_contest.png)

Members track issued certificates, recognized volunteer days, and active dossier review stages in `/portal?section=certificates` (Figure 72), and maintain private year-scoped evidence across the five Five-Good Student criteria inside `/portal?section=sv5t` without exposing records externally (Figure 73).

![Figure 72. Member Personal Certificates and Tracking Tab](../screenshots/S24_portal_certificates.png)

![Figure 73. Private SV5T 5-Criteria Notebook and Add Evidence Modal](../screenshots/S25_portal_sv5t_notebook.png)

### 4.2.3 E-Office Workspace: Leadership, Office, and Propaganda Screens

Inside `/workspace`, the President (`ct`) overview dashboard surfaces notification counts, approval queues, weekly calendar schedules, and orphan attachment cleanup controls (Figure 74). Standing Leadership reviews pending content drafts, certificate dossiers, Quick Broadcasts, and consultations inside the Approval Queue (Figure 75).

![Figure 74. E-Office President Overview Dashboard](../screenshots/S26_eoffice_ct_overview.png)

![Figure 75. Standing Leadership Approval Queue](../screenshots/S27_eoffice_ct_approval_queue.png)

The President configures Vice-Chair (`pcttt` and `pct_tbkt`) delegation rights across the four specialized wings on `/workspace?section=delegation` (Figure 76) and tracks pending, overdue, and 24-hour confirmed items across all departments on `/workspace?section=progress` (Figure 77).

![Figure 76. President Vice-Chair Approval Delegation Matrix](../screenshots/S28_eoffice_ct_delegation.png)

![Figure 77. Presidential Progress Monitor Across Specialized Departments](../screenshots/S29_eoffice_ct_progress.png)

Shared and personal schedules appear on the color-coded Work Calendar with slot-based appointment creation (`/workspace?section=calendar`, Figure 78), alongside the 3-column Kanban My Tasks board and multi-file detail modal (`/workspace?section=tasks`, Figure 79).

![Figure 78. Shared Work Calendar and Add Appointment Modal](../screenshots/S30_eoffice_calendar_modal.png)

![Figure 79. E-Office My Tasks Kanban Board and Detail Modal](../screenshots/S31_eoffice_tasks_kanban_modal.png)

The HSV Office (`vphsv`) registers incoming and outgoing documents separating issuing body from advising department (`/workspace?section=document`, Figure 80), maintains equipment quantities (`/workspace?section=assets`, Figure 81), and reviews facility loans and room bookings with daily peak overlap validation (`/workspace?section=facility-review`, Figure 82).

![Figure 80. Office Official Document Registry and Create Document Modal](../screenshots/S32_eoffice_vphsv_documents.png)

![Figure 81. Office Asset Inventory Management Screen](../screenshots/S33_eoffice_vphsv_assets_inventory.png)

![Figure 82. Office Facility Loan Review Queue and Detail Modal](../screenshots/S34_eoffice_vphsv_facility_review.png)

The Propaganda Wing (`tg_tgpt`) tracks editorial news across a 4-column Kanban with withdrawal controls (`/workspace?section=news`, Figure 83), composes articles in the sanitized WYSIWYG studio (`/workspace/editor`, Figure 84), sends audience-filtered Quick Member Broadcasts (`/workspace?section=quick`, Figure 85), and participates alongside other departments in Standing Committee consultations (`/workspace?section=consultation`, Figure 86).

![Figure 83. Propaganda News 4-Column Editorial Kanban](../screenshots/S35_eoffice_tg_news_kanban.png)

![Figure 84. WYSIWYG Editorial Studio (`/workspace/editor`)](../screenshots/S36_eoffice_tg_wysiwyg_editor.png)

![Figure 85. Propaganda Quick Member Broadcast Composer](../screenshots/S37_eoffice_tg_quick_broadcast.png)

![Figure 86. Specialized Department Standing Consultation Modal](../screenshots/S38_eoffice_consultation_modal.png)

### 4.2.4 E-Office Workspace: Movement, Organization, and Grassroots Unit Screens

The Movement Wing (`pt_tgpt`) manages event publishing and timed QR attendance sessions (`/workspace?section=event`, Figure 87), submits ascending `MSSV`-sorted certificate dossiers through the 5-stage review flow (`/workspace?section=certificates`, Figure 88), authors 4-format online contests and grades essay items (`/workspace?section=contest`, Figure 89), and exports the internal Activity Register as dual-sheet `.xlsx` workbooks (`/workspace?section=activity-register`, Figure 90).

![Figure 87. Movement Events Kanban and Event and QR Management Modal](../screenshots/S39_eoffice_pt_events_qr.png)

![Figure 88. Certificate Dossiers Management Screen](../screenshots/S40_eoffice_pt_certificates_dossier.png)

![Figure 89. Online Contests Management and Builder Screen](../screenshots/S41_eoffice_pt_contests_builder.png)

![Figure 90. Movement Internal Activity Register and Add Activity Modal](../screenshots/S42_eoffice_pt_activity_register.png)

The Organization Department (`tcxdh`) administers all 55 grassroots units, opens new cohorts, creates unit accounts (`/workspace?section=organization`, Figure 91), links personnel via strict 10-digit `MSSV` lookup (Figure 92), reviews member position claims (`/workspace?section=positions`, Figure 93), and issues custom 6-field-type dynamic report requests (`/workspace?section=reports`, Figure 94).

![Figure 91. TCXDH Units, Cohorts and Accounts Governance Screen](../screenshots/S43_eoffice_tcxdh_units_accounts.png)

![Figure 92. Unit Personnel Roster and MSSV Lookup Add Modal](../screenshots/S44_eoffice_tcxdh_unit_roster_modal.png)

![Figure 93. TCXDH Member Position Claim Approval Queue](../screenshots/S45_eoffice_tcxdh_position_reviews.png)

![Figure 94. Dynamic Report Requests and Schema Builder Modal](../screenshots/S46_eoffice_tcxdh_report_requests.png)

At the grassroots tier, faculty branch accounts (`ch_*`) admit waiting members, nominate core members, and propose transfers (`/workspace?section=unit`, Figure 95), submit asset loan and room booking requests with live concurrency feedback (`/workspace?section=facilities`, Figure 96), and clubs (`clb_*`) manage recruitment campaigns and applicant forwarding (Figure 97). All workspace roles share the six-level priority notification center (`/workspace?section=notifications`, Figure 98) with direct authorized record navigation.

![Figure 95. Branch Account Unit Management, Admissions and Roster](../screenshots/S47_eoffice_branch_admissions.png)

![Figure 96. Grassroots Asset Loan and Room Booking Request Modal](../screenshots/S48_eoffice_facilities_request.png)

![Figure 97. Club Account Recruitment Campaigns and Applications Screen](../screenshots/S49_eoffice_club_recruitment.png)

![Figure 98. E-Office Six-Level Priority Notifications Center](../screenshots/S50_eoffice_notifications_center.png)

## 4.3 System Verification and Test Results

Automated verification evaluated every domain validator, cryptographic routine, concurrency invariant, and multi-role acceptance flow across **76 test assertions** covering all 35 functional requirements (`FR-01` to `FR-35`). All 76 cases passed with zero skipped assertions or failures, alongside zero TypeScript compilation or ESLint errors. Table 47 consolidates automated functional and acceptance verification coverage mapped directly to `FR-01` through `FR-35`.

**Table 47. Consolidated Functional Requirements Verification Matrix (FR-01 to FR-35)**

| FR Coverage | Module | Verified Functional and Acceptance Criteria | Cases | Result |
|---|---|---|---|---|
| `FR-01` to `FR-06` | Public E-Portal and Verification | Organization filtering across 55 units, news/document filters, 7-state Vietnam event status tags, decision code normalization, Appendix 2 preview | 6 | Pass |
| `FR-07` to `FR-10` | Identity, Auth and Onboarding | `@eiu.edu.vn` email faculty/cohort parsing, duplicate blocking, Branch `01` auto-routing, isolated `/portal` and `/workspace` sessions, 15-minute single-use reset tokens | 7 | Pass |
| `FR-11` to `FR-13` | Profile, Guest Share and Positions | Profile editing, wall pinning, owner vs. officer comment hiding, revocable `shareToken` invalidating prior URLs, zero-privilege `tcxdh` position approval | 6 | Pass |
| `FR-14`, `FR-15` | `HMAC-SHA256` Digital Member Card | Active-branch eligibility gate, 6-tier `HSVPoint` rank computation, constant-time `timingSafeEqual` verification, separated preview/prod keys, `Platinum` upgrade | 6 | Pass |
| `FR-16` | Content Violation Moderation | Snapshot capture on violation report, panel hidden until first report, access strictly limited to `tg_tgpt` and `ct`, zero ticket creation | 4 | Pass |
| `FR-17` | Private SV5T Notebook | Academic-year evidence persistence, weighted-quarter effective GPA computation, unique `(member_id, result_id)` import guard, guest/E-Office isolation | 5 | Pass |
| `FR-18`, `FR-19` | Branch and Club Unit Governance | Batch waiting admission, rejection escalation reason, core nomination exclusion, transfer keeping club links, recruitment applicant forwarding | 6 | Pass |
| `FR-20` | Cohort and Roster Provisioning | Auto-creation of 4 Branch `01` units per cohort, exact 10-digit `MSSV` lookup, cross-unit direct URL blocking, safe archival dependency guard | 5 | Pass |
| `FR-21` | Presidential Delegation Matrix | Real-time `pcttt` and `pct_tbkt` area grants filtering approval queues, unassigned fallback to `ct`, 24h and overdue departmental tracking | 4 | Pass |
| `FR-22` to `FR-24` | Editorial, Publishing and Docs | Allowlist HTML sanitization, optimistic draft versioning, unpublish preserving regs/certs, `tg_tgpt`-only news erasure audit, separated issuing/advising doc bodies | 6 | Pass |
| `FR-25` | Broadcasts and Notifications | 6-level priority workspace routing, direct unit notices, `tg_tgpt` Quick Broadcast requiring Standing approval, `?next` deep-link redirect continuity | 4 | Pass |
| `FR-26` to `FR-28` | Events, Timed QR and Certificates | Vietnam timezone cutoffs, atomic waitlist promotion, expired/duplicate QR rejection, idempotent `HSVPoint` insert, 5-stage dossier flow and 7-day SLA | 6 | Pass |
| `FR-29` | Activity Register Export | Optimistic concurrency edit rejection, `<= 2` distinct KPI guard, dual-sheet `.xlsx` generation matching filters, RFC 4180 CSV formula escaping | 4 | Pass |
| `FR-30`, `FR-31` | Online Contests and Grading | 4-type question validation, reload confirmation single submit, forced-close auto-submit, server objective grading, `0-100` manual essay grading | 4 | Pass |
| `FR-32` to `FR-35` | Facilities, Ops and Reporting | Peak daily concurrent asset stock blocking, handover physical stock guard, completed loan clone, room overlap flags, 6-type report requests and late flags | 3 | Pass |

## 4.4 Technical Discussion and Current Limitations

Consolidating `document`, `news`, `event`, and `contest` into one polymorphic `contents` table simplifies approval queues, notification fan-out, and publication controls. Its trade-off is nullable type-specific columns (such as `doc_number` or `duration_minutes`), which PostgreSQL resolves using per-kind `CHECK` constraints so shared approval queries remain fast without fragmenting tables.

For rapid stakeholder evaluation without external infrastructure dependencies, the browser acceptance prototype persists shared state in `localStorage` coordinated by Web Locks alongside `IndexedDB` attachment blobs up to `100 MB`. Transitioning to institutional production requires executing the 33-table PostgreSQL migrations, enabling Supabase Row-Level Security across all routes, and routing file transfers to signed private object storage buckets so authorization persists across separate user devices.

Evaluating deadlines, calendar grids, and issuance dates strictly in `Asia/Ho_Chi_Minh` (`UTC+7`) with ISO `YYYY-MM-DD` normalization eliminates client timezone drift when students or staff travel abroad. Finally, QR tokens exceeding `213` bytes rely on adaptive QR version auto-sizing without fixed-version truncation, while official digital certificates retain textual signature placeholders until institutional cryptographic stamping is formally authorized.
