## 3.8 Database Design

### 3.8.1 Entity-Relationship Diagrams

The production persistence layer normalizes all domain entities into **33 relational tables** in PostgreSQL 16 (3NF/BCNF) [6]. To maintain diagram legibility, Figures 46 through 48 partition the Entity-Relationship schema across three bounded contexts using Crow's Foot cardinality notation.

The first context (Figure 46) covers identity, organizational units, memberships, social wall interactions, and private Five-Good Student evidence across `members`, `member_profiles`, `member_positions`, `private_evidences`, `units`, `memberships`, `unit_requests`, `recruitment_campaigns`, `applications`, `office_accounts`, `area_grants`, `wall_posts`, `wall_comments`, `violation_reports`, and `member_messages`.

![Figure 46. Entity-Relationship Diagram (Part 1): Identity, Units, Social and SV5T](../diagrams/D46.png)

The second context (Figure 47) covers content publishing, events, online contests, and certificate issuance across polymorphic `contents`, `publication_controls`, `point_awards`, `event_registrations`, `event_checkin_sessions`, `certificate_dossiers`, `issued_certificates`, `contest_questions`, `contest_attempts`, and `contest_best_results`.

![Figure 47. Entity-Relationship Diagram (Part 2): Content, Events, Contests and Certificates](../diagrams/D47.png)

The third context (Figure 48) models E-Office coordination, facilities inventory, dynamic reporting, and system audit records across `tickets`, `assets`, `meeting_rooms`, `tasks`, `appointments`, `report_requests`, `submitted_reports`, `activity_register`, `broadcasts`, `member_reads`, `attachments`, and `audit_logs`.

![Figure 48. Entity-Relationship Diagram (Part 3): Operations, Facilities, Reports and Audit](../diagrams/D48.png)

### 3.8.2 Data Dictionary

Sub-sections `3.8.2.1` through `3.8.2.33` specify every table, SQL column type, nullability rule, default value, constraint, and behavioral note across the 33 normalized PostgreSQL tables.

#### 3.8.2.1 `members` Table
Stores institutional student member identities, faculty/cohort metadata, and salted credential hashes.

**Table 13. Data Dictionary: `members`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `email` | `varchar(255)` | NOT NULL | - | `UNIQUE`, `CHECK (email ~* '@eiu\.edu\.vn$')` |
| 3 | `full_name` | `varchar(160)` | NOT NULL | - | Managed by member |
| 4 | `student_id` | `char(10)` | NOT NULL | - | `UNIQUE`, `CHECK (student_id ~ '^\d{10}$')` |
| 5 | `contact` | `varchar(30)` | NOT NULL | `''` | Phone number |
| 6 | `cohort` | `smallint` | NULL | NULL | Cohort year (`21`–`26+`) |
| 7 | `faculty` | `varchar(8)` | NULL | NULL | `CHECK (faculty IN ('BBS','SET','CIT','SNS'))` |
| 8 | `password_salt` | `text` | NULL | NULL | Random cryptographic salt for PBKDF2 |
| 9 | `password_digest` | `text` | NULL | NULL | Derived PBKDF2 digest (NULL for OAuth-only) |
| 10 | `created_at` | `timestamptz` | NOT NULL | `now()` | Record creation timestamp |

#### 3.8.2.2 `member_profiles` Table
Stores customizable profile attributes, self-logged achievements, saved events, and revocable guest-sharing settings.

**Table 14. Data Dictionary: `member_profiles`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `member_id` | `uuid` | NOT NULL | - | `PRIMARY KEY`, `FK -> members(id) ON DELETE CASCADE` |
| 2 | `avatar_url` | `text` | NULL | NULL | Private storage reference or URL |
| 3 | `cover_url` | `text` | NULL | NULL | Private storage reference or URL |
| 4 | `cover_position` | `smallint` | NOT NULL | `50` | Vertical focal offset (`0`–`100`) |
| 5 | `bio` | `text` | NOT NULL | `''` | Personal introduction |
| 6 | `interests` | `text` | NOT NULL | `''` | Comma-separated interests |
| 7 | `highlights` | `jsonb` | NOT NULL | `'[]'` | Highlight bullet strings |
| 8 | `achievements` | `jsonb` | NOT NULL | `'[]'` | Self-recorded `{id, title, unit, date}` array |
| 9 | `saved_events` | `uuid[]` | NOT NULL | `'{}'` | Bookmarked public event IDs |
| 10 | `share_token` | `uuid` | NULL | NULL | `UNIQUE`; NULL revokes `/hoi-vien/[token]` |
| 11 | `shared_fields` | `text[]` | NOT NULL | `ARRAY['avatar','cover','bio']` | Independent field visibility whitelist |

#### 3.8.2.3 `member_positions` Table
Stores student-submitted organizational role claims moderated by `tcxdh`.

**Table 15. Data Dictionary: `member_positions`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id) ON DELETE CASCADE` |
| 3 | `unit_id` | `uuid` | NOT NULL | - | `FK -> units(id)` |
| 4 | `unit_name` | `varchar(160)` | NOT NULL | - | Snapshot of unit name at claim time |
| 5 | `role` | `varchar(120)` | NOT NULL | - | Claimed position title |
| 6 | `claimed_at` | `timestamptz` | NOT NULL | `now()` | Submission timestamp |
| 7 | `status` | `varchar(16)` | NOT NULL | `'pending'` | `CHECK (status IN ('pending','approved','rejected'))` |
| 8 | `reviewer_id` | `varchar(32)` | NULL | NULL | `FK -> office_accounts(id)` |
| 9 | `reviewed_at` | `timestamptz` | NULL | NULL | Review timestamp |
| 10 | `reason` | `text` | NULL | NULL | Mandatory explanation on rejection |

#### 3.8.2.4 `units` Table
Represents all 25 faculty-cohort branches (`kind = 'branch'`) and 30 clubs/teams/groups (`kind = 'club'`).

**Table 16. Data Dictionary: `units`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `code` | `varchar(32)` | NOT NULL | - | `UNIQUE` (e.g., `25CNTT01`, `CLB-SV5T`) |
| 3 | `name` | `varchar(160)` | NOT NULL | - | Official Vietnamese unit name |
| 4 | `kind` | `varchar(12)` | NOT NULL | - | `CHECK (kind IN ('branch','club'))` |
| 5 | `unit_sub_type` | `varchar(12)` | NOT NULL | - | `CHECK (unit_sub_type IN ('branch','clb','doi','nhom'))` |
| 6 | `cohort` | `smallint` | NULL | NULL | Branch cohort (`21`–`26+`) |
| 7 | `faculty_code` | `varchar(8)` | NULL | NULL | `CHECK (faculty_code IN ('QTKD','CNTT','KT','KHSK'))` |
| 8 | `club_category` | `varchar(24)` | NULL | NULL | `HOC_THUAT`, `NGHE_THUAT`, `THE_THAO`, `CONG_DONG` |
| 9 | `member_total` | `integer` | NULL | NULL | Reported headcount (`>= 0`) |
| 10 | `founded_on` | `date` | NULL | NULL | Establishment date for clubs/teams |
| 11 | `archived` | `boolean` | NOT NULL | `false` | True disables new actions and locks account |

#### 3.8.2.5 `memberships` Table
Associative junction table linking members to branches and clubs/teams with role tiers.

**Table 17. Data Dictionary: `memberships`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id) ON DELETE CASCADE` |
| 3 | `unit_id` | `uuid` | NOT NULL | - | `FK -> units(id) ON DELETE RESTRICT` |
| 4 | `role` | `varchar(80)` | NOT NULL | - | e.g., `Hội viên`, `Thành viên`, `Đội viên` |
| 5 | `member_group` | `varchar(16)` | NOT NULL | `'regular'` | `CHECK (member_group IN ('board','core','regular'))` |
| 6 | `reference` | `varchar(120)` | NULL | NULL | Approval decision reference if applicable |
| 7 | `created_at` | `timestamptz` | NOT NULL | `now()` | Membership effective date; `UNIQUE (member_id, unit_id)` |

#### 3.8.2.6 `unit_requests` Table
Tracks branch admission, rejection escalation, core nomination, club addition, and removal workflows.

**Table 18. Data Dictionary: `unit_requests`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `kind` | `varchar(16)` | NOT NULL | - | `CHECK (kind IN ('admission','core','join','remove'))` |
| 3 | `application_id` | `uuid` | NULL | NULL | `FK -> applications(id)` |
| 4 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id)` |
| 5 | `unit_id` | `uuid` | NOT NULL | - | `FK -> units(id)` |
| 6 | `status` | `varchar(16)` | NOT NULL | `'waiting'` | `CHECK (status IN ('waiting','review','approved','rejected'))` |
| 7 | `history` | `jsonb` | NOT NULL | `'[]'` | Chronological audit log |

#### 3.8.2.7 `recruitment_campaigns` Table
Stores open or closed recruitment windows per club/team.

**Table 19. Data Dictionary: `recruitment_campaigns`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `unit_id` | `uuid` | NOT NULL | - | `FK -> units(id)` |
| 3 | `title` | `varchar(200)` | NOT NULL | - | Recruitment campaign title |
| 4 | `end_date` | `date` | NOT NULL | - | Application closing date (`> today` on open) |
| 5 | `is_open` | `boolean` | NOT NULL | `true` | Active recruitment flag |

#### 3.8.2.8 `applications` Table
Stores student join applications submitted to clubs, teams, or groups.

**Table 20. Data Dictionary: `applications`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `unit_id` | `uuid` | NOT NULL | - | `FK -> units(id)` |
| 3 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id)` |
| 4 | `recruitment_title` | `varchar(200)` | NULL | NULL | Linked campaign title if submitted during window |
| 5 | `description` | `text` | NOT NULL | - | Applicant motivation and self-introduction |
| 6 | `status` | `varchar(16)` | NOT NULL | `'new'` | `CHECK (status IN ('new','forwarded','done','rejected'))` |
| 7 | `created_at` | `timestamptz` | NOT NULL | `now()` | Submission timestamp |

#### 3.8.2.9 `office_accounts` Table
Stores scoped E-Office operational accounts separate from student member identities.

**Table 21. Data Dictionary: `office_accounts`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `varchar(32)` | NOT NULL | - | `PRIMARY KEY` (e.g., `ct`, `vphsv`, `ch_25cntt01`) |
| 2 | `display_name` | `varchar(160)` | NOT NULL | - | Official unit or position title |
| 3 | `area` | `varchar(16)` | NULL | NULL | `CHECK (area IN ('vphsv','tg_tgpt','pt_tgpt','tcxdh'))` |
| 4 | `unit_id` | `uuid` | NULL | NULL | `UNIQUE`, `FK -> units(id)` for grassroots accounts |
| 5 | `password_salt` | `text` | NOT NULL | - | PBKDF2 salt |
| 6 | `password_digest` | `text` | NOT NULL | - | PBKDF2 derived hash |
| 7 | `is_active` | `boolean` | NOT NULL | `true` | Locked when parent unit is archived |

#### 3.8.2.10 `area_grants` Table
Maps dynamic President-to-Vice-Chair approval delegations across the four specialized functional areas.

**Table 22. Data Dictionary: `area_grants`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `area` | `varchar(16)` | NOT NULL | - | `PRIMARY KEY (area, vice_chair_id)` |
| 2 | `vice_chair_id` | `varchar(16)` | NOT NULL | - | `CHECK (vice_chair_id IN ('pcttt','pct_tbkt'))` |
| 3 | `granted_by` | `varchar(32)` | NOT NULL | `'ct'` | `FK -> office_accounts(id)` |
| 4 | `granted_at` | `timestamptz` | NOT NULL | `now()` | Last delegation update |

#### 3.8.2.11 `wall_posts` Table
Stores personal member social wall posts, shared visibility flags, pinning, and moderation flags.

**Table 23. Data Dictionary: `wall_posts`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `author_id` | `uuid` | NOT NULL | - | `FK -> members(id) ON DELETE CASCADE` |
| 3 | `text` | `text` | NOT NULL | - | Post body text |
| 4 | `images` | `jsonb` | NOT NULL | `'[]'` | Array of private storage image keys |
| 5 | `milestone` | `varchar(120)` | NULL | NULL | Optional legacy milestone label |
| 6 | `shared` | `boolean` | NOT NULL | `false` | Eligible for `/hoi-vien/[token]` |
| 7 | `pinned` | `boolean` | NOT NULL | `false` | At most one pinned post per author |
| 8 | `hidden` | `boolean` | NOT NULL | `false` | Officer moderation hide flag |
| 9 | `likes` | `jsonb` | NOT NULL | `'[]'` | `{author, at}` like entries |
| 10 | `created_at` | `timestamptz` | NOT NULL | `now()` | Creation timestamp |
| 11 | `edited_at` | `timestamptz` | NULL | NULL | Last edit timestamp |

#### 3.8.2.12 `wall_comments` Table
Stores peer comments on shared wall posts with independent owner-hide and officer-hide flags.

**Table 24. Data Dictionary: `wall_comments`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `post_id` | `uuid` | NOT NULL | - | `FK -> wall_posts(id) ON DELETE CASCADE` |
| 3 | `author_id` | `uuid` | NOT NULL | - | `FK -> members(id) ON DELETE CASCADE` |
| 4 | `text` | `text` | NOT NULL | - | Comment content |
| 5 | `hidden_by_owner` | `boolean` | NOT NULL | `false` | Profile owner hide toggle |
| 6 | `hidden` | `boolean` | NOT NULL | `false` | Officer moderation hide flag (overrides owner) |
| 7 | `created_at` | `timestamptz` | NOT NULL | `now()` | Creation timestamp |

#### 3.8.2.13 `violation_reports` Table
Stores member-submitted violation reports with immutable snapshots visible only to `tg_tgpt` and `ct`.

**Table 25. Data Dictionary: `violation_reports`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `reporter_id` | `uuid` | NOT NULL | - | `FK -> members(id)` |
| 3 | `post_id` | `uuid` | NOT NULL | - | `FK -> wall_posts(id)` |
| 4 | `comment_id` | `uuid` | NULL | NULL | `FK -> wall_comments(id)` |
| 5 | `author_id` | `uuid` | NOT NULL | - | Reported content owner `FK -> members(id)` |
| 6 | `reason` | `text` | NOT NULL | - | Reporter explanation |
| 7 | `snapshot` | `jsonb` | NOT NULL | - | Preserved `{text, images, milestone}` at report time |
| 8 | `history` | `jsonb` | NOT NULL | `'[]'` | Moderation actions (`Keep`, `Hide`, `Restore`) |
| 9 | `created_at` | `timestamptz` | NOT NULL | `now()` | Report timestamp |

#### 3.8.2.14 `private_evidences` Table
Stores private Five-Good Student self-tracking artifacts isolated from shared profiles and E-Office queues.

**Table 26. Data Dictionary: `private_evidences`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id) ON DELETE CASCADE` |
| 3 | `academic_year` | `smallint` | NOT NULL | - | Academic year starting September (e.g., `2026`) |
| 4 | `criterion` | `varchar(32)` | NOT NULL | - | One of the 5 Five-Good Student evaluation criteria |
| 5 | `title` | `varchar(200)` | NOT NULL | - | Evidence item label |
| 6 | `note` | `text` | NOT NULL | `''` | Private self-reflection note |
| 7 | `files` | `jsonb` | NOT NULL | `'[]'` | Private storage attachment references |
| 8 | `result_id` | `uuid` | NULL | NULL | `UNIQUE (member_id, result_id)` prevents duplicate contest imports |

#### 3.8.2.15 `member_messages` Table
Stores direct unit notices (`sent` immediately) and `tg_tgpt` Quick Member Broadcasts (`review -> sent/rejected`).

**Table 27. Data Dictionary: `member_messages`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `sender_id` | `varchar(32)` | NOT NULL | - | `FK -> office_accounts(id)` |
| 3 | `title` | `varchar(200)` | NOT NULL | - | Message subject |
| 4 | `body` | `text` | NOT NULL | - | Plain text or summary |
| 5 | `content_html` | `text` | NULL | NULL | Sanitized rich message body |
| 6 | `priority` | `varchar(16)` | NOT NULL | `'info'` | `critical`, `important`, `attention`, `info` |
| 7 | `member_ids` | `uuid[]` | NOT NULL | - | Frozen target recipient snapshot |
| 8 | `status` | `varchar(16)` | NOT NULL | `'review'` | `CHECK (status IN ('review','sent','rejected'))` |
| 9 | `reviewed_by` | `varchar(32)` | NULL | NULL | `FK -> office_accounts(id)` |
| 10 | `reviewed_at` | `timestamptz` | NULL | NULL | Review timestamp |
| 11 | `reason` | `text` | NULL | NULL | Rejection explanation |
| 12 | `created_at` | `timestamptz` | NOT NULL | `now()` | Dispatch/submission timestamp |

#### 3.8.2.16 `contents` Table
Unified polymorphic table storing official documents, news articles, events, and online contests.

**Table 28. Data Dictionary: `contents`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `kind` | `varchar(16)` | NOT NULL | - | `CHECK (kind IN ('document','news','event','contest'))` |
| 3 | `title` | `varchar(240)` | NOT NULL | - | Content headline / document title |
| 4 | `description` | `text` | NOT NULL | `''` | Summary / abstract |
| 5 | `status` | `varchar(16)` | NOT NULL | `'draft'` | `draft`, `review`, `approved`, `published`, `internal`, `returned`, `rejected` |
| 6 | `visibility` | `varchar(16)` | NOT NULL | `'internal'` | `CHECK (visibility IN ('internal','public'))` |
| 7 | `event_date` | `date` | NULL | NULL | Publish, effective, or event start date |
| 8 | `end_date` | `date` | NULL | NULL | Event or contest end date |
| 9 | `registration_deadline` | `varchar(20)` | NULL | NULL | `YYYY-MM-DDTHH:mm` in `Asia/Ho_Chi_Minh` |
| 10 | `capacity` | `integer` | NULL | NULL | Max participants (`>= 0`) |
| 11 | `hsv_points` | `integer` | NOT NULL | `0` | `CHECK (hsv_points >= 0)` |
| 12 | `doc_number` | `varchar(40)` | NULL | NULL | Slash-formatted official document or decision identifier |
| 13 | `issuing_body` | `varchar(160)` | NULL | NULL | Issuing body separated from `advising_body` |
| 14 | `advising_body` | `varchar(160)` | NULL | NULL | Specialized drafting department |
| 15 | `sv5t_criterion` | `varchar(32)` | NULL | NULL | Five-Good Student category tag |
| 16 | `volunteer_days` | `numeric(4,1)` | NULL | NULL | Confirmed base volunteer-day value |
| 17 | `volunteer_approval` | `varchar(120)` | NULL | NULL | Mandatory legal approval reference |
| 18 | `blocks` | `jsonb` | NULL | NULL | Modular editor block array |
| 19 | `content_html` | `text` | NULL | NULL | Sanitized advanced WYSIWYG HTML |
| 20 | `duration_minutes` | `integer` | NULL | NULL | Contest timer duration |
| 21 | `pass_score` | `smallint` | NULL | NULL | Contest passing percentage (`0`–`100`) |
| 22 | `max_attempts` | `smallint` | NULL | NULL | Contest attempt limit |
| 23 | `history` | `jsonb` | NOT NULL | `'[]'` | Approval/work log trail |

#### 3.8.2.17 `publication_controls` Table
Tracks withdrawal (`deletedPublicIds`), permanent news erasure (`erasedNewsIds`), and publication audit trails without losing relational dependencies.

**Table 29. Data Dictionary: `publication_controls`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `content_id` | `uuid` | NOT NULL | - | `PRIMARY KEY`, `FK -> contents(id)` |
| 2 | `is_withdrawn` | `boolean` | NOT NULL | `false` | Hides item from public views while keeping links |
| 3 | `permanently_erased` | `boolean` | NOT NULL | `false` | Set exclusively by `tg_tgpt` on withdrawn news |
| 4 | `publication_history` | `jsonb` | NOT NULL | `'[]'` | Withdraw, restore, and erase audit entries |

#### 3.8.2.18 `point_awards` Table
Enforces idempotent single-award `HSVPoint` accumulation per member and activity.

**Table 30. Data Dictionary: `point_awards`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id) ON DELETE CASCADE` |
| 3 | `content_id` | `uuid` | NOT NULL | - | `FK -> contents(id)` |
| 4 | `title` | `varchar(240)` | NOT NULL | - | Snapshot of event/contest title |
| 5 | `points` | `integer` | NOT NULL | - | `CHECK (points > 0)` |
| 6 | `awarded_at` | `timestamptz` | NOT NULL | `now()` | `UNIQUE (member_id, content_id)` |

#### 3.8.2.19 `event_registrations` Table
Tracks member event registrations, FIFO waitlists, and verified attendance.

**Table 31. Data Dictionary: `event_registrations`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `event_id` | `uuid` | NOT NULL | - | `FK -> contents(id)` |
| 3 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id)` |
| 4 | `status` | `varchar(16)` | NOT NULL | `'registered'` | `CHECK (status IN ('registered','waiting','present'))` |
| 5 | `registered_at` | `timestamptz` | NOT NULL | `now()` | `UNIQUE (event_id, member_id)`; orders waitlist FIFO |

#### 3.8.2.20 `event_checkin_sessions` Table
Controls timed QR attendance sessions opened and sealed by `pt_tgpt`.

**Table 32. Data Dictionary: `event_checkin_sessions`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `event_id` | `uuid` | NOT NULL | - | `PRIMARY KEY`, `FK -> contents(id)` |
| 2 | `qr_code` | `varchar(128)` | NOT NULL | - | Active session check-in token |
| 3 | `expires_at` | `bigint` | NOT NULL | - | Epoch millisecond cutoff |
| 4 | `closed` | `boolean` | NOT NULL | `false` | Locked after attendance is sealed |

#### 3.8.2.21 `certificate_dossiers` Table
Manages the five-stage certificate approval pipeline and archived award dossiers.

**Table 33. Data Dictionary: `certificate_dossiers`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `kind` | `varchar(16)` | NOT NULL | `'certificate'` | `certificate`, `sv5t`, `collective`, `award` |
| 3 | `title` | `varchar(240)` | NOT NULL | - | Dossier title |
| 4 | `description` | `text` | NOT NULL | `''` | Scope and basis summary |
| 5 | `event_id` | `uuid` | NULL | NULL | `FK -> contents(id)` |
| 6 | `unit_id` | `uuid` | NULL | NULL | `FK -> units(id)` |
| 7 | `status` | `varchar(16)` | NOT NULL | `'expert'` | `base`, `organize`, `expert`, `office`, `approval`, `issuing`, `issued`, `returned` |
| 8 | `previous_step` | `varchar(16)` | NULL | NULL | Return target step |
| 9 | `decision_number` | `varchar(40)` | NULL | NULL | Recorded by `ct` upon official signature |
| 10 | `attachments` | `jsonb` | NOT NULL | `'[]'` | Supporting minutes and Appendix 1 files |
| 11 | `history` | `jsonb` | NOT NULL | `'[]'` | Stage transition and SLA audit log |

#### 3.8.2.22 `issued_certificates` Table
Immutable legal snapshot of each granted certificate generated upon Chair decision recording.

**Table 34. Data Dictionary: `issued_certificates`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `dossier_id` | `uuid` | NOT NULL | - | `FK -> certificate_dossiers(id)` |
| 3 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id)` |
| 4 | `cert_serial_number` | `integer` | NOT NULL | - | Appendix 1 ascending `MSSV` row order |
| 5 | `cert_code` | `varchar(40)` | NOT NULL | - | `UNIQUE` issued certificate code |
| 6 | `decision_number` | `varchar(40)` | NOT NULL | - | Slash-formatted official document or decision identifier |
| 7 | `decision_date` | `date` | NOT NULL | - | Vietnam issuance date (`dd/mm/yyyy` display) |
| 8 | `student_id` | `char(10)` | NOT NULL | - | Snapshot `MSSV` at issuance |
| 9 | `full_name` | `varchar(160)` | NOT NULL | - | Snapshot name at issuance |
| 10 | `multiplier_applied` | `smallint` | NOT NULL | `1` | `CHECK (multiplier_applied IN (1,2,3))` |
| 11 | `volunteer_days` | `numeric(4,1)` | NOT NULL | - | Final recognized volunteer days |

#### 3.8.2.23 `contest_questions` Table
Stores structured questions across four supported formats per online contest.

**Table 35. Data Dictionary: `contest_questions`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `contest_id` | `uuid` | NOT NULL | - | `FK -> contents(id) ON DELETE CASCADE` |
| 3 | `question_type` | `varchar(16)` | NOT NULL | - | `CHECK (question_type IN ('single','multiple','boolean','essay'))` |
| 4 | `prompt` | `text` | NOT NULL | - | Question stem |
| 5 | `options` | `jsonb` | NOT NULL | `'[]'` | Choice labels for objective questions |
| 6 | `correct_indexes` | `integer[]` | NOT NULL | `'{}'` | Protected server-side answer key |
| 7 | `essay_guideline` | `text` | NULL | NULL | Grading rubric for `essay` questions |

#### 3.8.2.24 `contest_attempts` Table
Stores timed exam state, incremental auto-saved answers, essay scores, and final percentage scores.

**Table 36. Data Dictionary: `contest_attempts`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `contest_id` | `uuid` | NOT NULL | - | `FK -> contents(id)` |
| 3 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id)` |
| 4 | `owner_page` | `varchar(64)` | NULL | NULL | Active-tab identifier |
| 5 | `hsv_points` | `integer` | NOT NULL | `0` | Snapshot of contest points when attempt opened |
| 6 | `question_ids` | `uuid[]` | NOT NULL | - | Ordered/shuffled question sequence |
| 7 | `answers` | `jsonb` | NOT NULL | `'{}'` | Map of `question_id -> number[] | string` |
| 8 | `started_at` | `timestamptz` | NOT NULL | `now()` | Attempt start time |
| 9 | `deadline` | `timestamptz` | NOT NULL | - | Hard submission deadline |
| 10 | `submitted_at` | `timestamptz` | NULL | NULL | Final lock timestamp |
| 11 | `essay_scores` | `jsonb` | NULL | NULL | `question_id -> 0..100` manual scores |
| 12 | `score` | `numeric(5,2)` | NULL | NULL | Final calculated percentage |
| 13 | `passed` | `boolean` | NULL | NULL | `score >= pass_score` |

#### 3.8.2.25 `contest_best_results` Table
Maintains highest achieved score, pass history, and latest answers per member and contest.

**Table 37. Data Dictionary: `contest_best_results`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `contest_id` | `uuid` | NOT NULL | - | `FK -> contents(id)` |
| 3 | `member_id` | `uuid` | NOT NULL | - | `FK -> members(id)` |
| 4 | `best_score` | `numeric(5,2)` | NOT NULL | `0` | `UNIQUE (contest_id, member_id)` |
| 5 | `ever_passed` | `boolean` | NOT NULL | `false` | True if any finalized attempt passed |
| 6 | `latest_answers` | `jsonb` | NOT NULL | `'{}'` | Answers from most recent submission |

#### 3.8.2.26 `assets` Table
Stores countable physical equipment inventory managed by `vphsv`.

**Table 38. Data Dictionary: `assets`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `code` | `varchar(32)` | NOT NULL | - | `UNIQUE` (e.g., `TS-001`) |
| 3 | `name` | `varchar(160)` | NOT NULL | - | Equipment description |
| 4 | `quantity` | `integer` | NOT NULL | `0` | `CHECK (quantity >= 0)` |

#### 3.8.2.27 `meeting_rooms` Table
Catalogs the four managed EIU campus rooms and their maximum capacities.

**Table 39. Data Dictionary: `meeting_rooms`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `code` | `varchar(16)` | NOT NULL | - | `PRIMARY KEY` (`200.B03`, `109.B08`, `111.B08`, `101.B03`) |
| 2 | `name` | `varchar(120)` | NOT NULL | - | Room title |
| 3 | `capacity` | `integer` | NOT NULL | - | `CHECK (capacity > 0)` |

#### 3.8.2.28 `tickets` Table
Stores all ten operational ticket types including inter-unit requests, asset loans, room bookings, and Standing Committee consultations.

**Table 40. Data Dictionary: `tickets`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `kind` | `varchar(16)` | NOT NULL | - | `office`, `event`, `creative`, `membership`, `transfer`, `organization`, `loan`, `room`, `consultation`, `inspection` |
| 3 | `owner_account` | `varchar(32)` | NOT NULL | - | `FK -> office_accounts(id)` |
| 4 | `target_account` | `varchar(32)` | NULL | NULL | `FK -> office_accounts(id)` |
| 5 | `title` | `varchar(240)` | NOT NULL | - | Request summary |
| 6 | `description` | `text` | NOT NULL | `''` | Detailed specification |
| 7 | `status` | `varchar(16)` | NOT NULL | `'new'` | `new`, `working`, `returned`, `done`, `approved`, `borrowed`, `rejected` |
| 8 | `asset_id` | `uuid` | NULL | NULL | `FK -> assets(id)` for catalog loans |
| 9 | `other_asset_name` | `varchar(160)` | NULL | NULL | Free-text item for manual office verification |
| 10 | `quantity` | `integer` | NULL | NULL | `CHECK (quantity > 0)` |
| 11 | `loan_start` / `loan_end` | `date` | NULL | NULL | Inclusive date range for daily peak checks |
| 12 | `room_code` | `varchar(16)` | NULL | NULL | `FK -> meeting_rooms(code)` |
| 13 | `room_start` / `room_end` | `timestamptz` | NULL | NULL | Vietnam time booking interval |
| 14 | `attendees` | `integer` | NULL | NULL | Expected attendee count |
| 15 | `consultation` | `jsonb` | NULL | NULL | `{area, reviewers, assignedTo, awaitingChair}` |
| 16 | `history` | `jsonb` | NOT NULL | `'[]'` | Complete thread, files, and status log |

#### 3.8.2.29 `tasks` and `appointments` Tables
Stores 3-column Kanban work items and 4-category shared/personal calendar schedules.

**Table 41. Data Dictionary: `tasks` and `appointments`**

| No. | Table / Column | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `tasks.id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `tasks.owner_account` | `varchar(32)` | NOT NULL | - | `FK -> office_accounts(id)` |
| 3 | `tasks.title` / `description` | `varchar` / `text` | NOT NULL | - | Work item details; optional `due_date` |
| 4 | `tasks.status` | `varchar(16)` | NOT NULL | `'incoming'` | `CHECK (status IN ('incoming','working','done'))` |
| 5 | `appointments.id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 6 | `appointments.owner_account` | `varchar(32)` | NOT NULL | - | `FK -> office_accounts(id)` |
| 7 | `appointments.start_at` / `end_at` | `timestamptz` | NOT NULL / NULL | - | `end_at > start_at` if specified |
| 8 | `appointments.category` | `varchar(16)` | NOT NULL | `'meeting'` | `event`, `meeting`, `deadline`, `personal` |
| 9 | `appointments.scope` | `varchar(8)` | NOT NULL | `'own'` | `CHECK (scope IN ('own','all'))` |

#### 3.8.2.30 `report_requests` Table
Stores dynamic reporting schemas issued by `tcxdh` or `ct` to targeted units.

**Table 42. Data Dictionary: `report_requests`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `title` | `varchar(240)` | NOT NULL | - | Reporting cycle title |
| 3 | `description` | `text` | NOT NULL | `''` | Instructions |
| 4 | `deadline` | `timestamptz` | NOT NULL | - | Submission cutoff (extendable by `tcxdh`) |
| 5 | `target_unit_ids` | `uuid[]` | NOT NULL | - | Target units (immutable except newly activated) |
| 6 | `questions` | `jsonb` | NOT NULL | `'[]'` | Custom questions across 6 field kinds |
| 7 | `history` | `jsonb` | NOT NULL | `'[]'` | Issue and deadline-extension log |

#### 3.8.2.31 `submitted_reports` Table
Stores unit submissions (requested and ad-hoc) with full version snapshots and late indicators.

**Table 43. Data Dictionary: `submitted_reports`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `unit_id` | `uuid` | NOT NULL | - | `FK -> units(id)` |
| 3 | `request_id` | `uuid` | NULL | NULL | `FK -> report_requests(id)`; `UNIQUE (request_id, unit_id)` |
| 4 | `status` | `varchar(16)` | NOT NULL | `'submitted'` | `CHECK (status IN ('submitted','returned','approved'))` |
| 5 | `versions` | `jsonb` | NOT NULL | `'[]'` | Ordered array of `{answers, attachments, at, late}` |
| 6 | `history` | `jsonb` | NOT NULL | `'[]'` | Review and return notes |

#### 3.8.2.32 `activity_register` Table
Stores internal Movement Wing activities used for dual-sheet Excel statistics export.

**Table 44. Data Dictionary: `activity_register`**

| No. | Column Name | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 2 | `type_code` | `smallint` | NOT NULL | - | `CHECK (type_code BETWEEN 1 AND 3)` |
| 3 | `scale_code` | `smallint` | NOT NULL | - | `CHECK (scale_code BETWEEN 1 AND 7)` |
| 4 | `title` / `organizer` | `text` | NOT NULL | - | Activity title and organizing unit |
| 5 | `start_date` / `end_date` | `date` | NOT NULL | - | `CHECK (end_date >= start_date)` |
| 6 | `participants` / `budget` | `integer` / `bigint` | NOT NULL / NULL | `0` / NULL | Non-negative integer counts |
| 7 | `documents` / `evidence` | `text[]` | NOT NULL | - | HTTP/HTTPS link arrays |
| 8 | `metrics` | `jsonb` | NOT NULL | `'[]'` | At most `2` distinct `{name, value}` KPIs |
| 9 | `updated_at` | `timestamptz` | NOT NULL | `now()` | Used for optimistic concurrency control |

#### 3.8.2.33 `broadcasts`, `member_reads`, `attachments`, and `audit_logs` Tables
Stores unit-to-unit workspace broadcasts, member notification read state, private storage metadata, and cross-system immutable audit logs.

**Table 45. Data Dictionary: `broadcasts`, `member_reads`, `attachments`, and `audit_logs`**

| No. | Table / Column | Data Type | Nullable | Default | Constraint / Note |
|---|---|---|---|---|---|
| 1 | `broadcasts.id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY`; unit-level E-Office broadcasts |
| 2 | `broadcasts.sender_id` | `varchar(32)` | NOT NULL | - | `FK -> office_accounts(id)` |
| 3 | `broadcasts.priority` | `varchar(16)` | NOT NULL | `'info'` | `critical`, `important`, `attention`, `info` |
| 4 | `member_reads.(member_id, notice_id)` | `uuid` / `text` | NOT NULL | - | Composite `PRIMARY KEY` tracking read bells |
| 5 | `attachments.id` | `uuid` | NOT NULL | `gen_random_uuid()` | `PRIMARY KEY` |
| 6 | `attachments.storage_key` | `text` | NOT NULL | - | `UNIQUE` private bucket object path (`<= 100 MB`) |
| 7 | `attachments.mime_type` / `byte_size` | `varchar` / `bigint` | NOT NULL | - | Validated MIME and size at upload |
| 8 | `audit_logs.id` | `bigserial` | NOT NULL | - | `PRIMARY KEY`; append-only security/workflow trail |
| 9 | `audit_logs.actor` / `action` / `at` | `varchar` / `text` / `ts` | NOT NULL | `now()` | Records actor identity (member, position, or unit) |
