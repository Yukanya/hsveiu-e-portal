# REFERENCES

[1] ISO/IEC/IEEE, *ISO/IEC/IEEE 29148:2018 Systems and software engineering: Life cycle processes: Requirements engineering*, IEEE Standards Association, 2018.

[2] Object Management Group (OMG), *OMG Unified Modeling Language (OMG UML), Version 2.5.1*, OMG Specification formal/2017-12-05, Dec. 2017.

[3] D. F. Ferraiolo, R. Sandhu, S. Gavrila, D. R. Kuhn, and R. Chandramouli, "Proposed NIST standard for role-based access control," *ACM Transactions on Information and System Security (TISSEC)*, vol. 4, no. 3, pp. 224-274, Aug. 2001 (INCITS 359).

[4] E. Yourdon, *Modern Structured Analysis*, Prentice-Hall, Englewood Cliffs, NJ, 1989.

[5] C. Gane and T. Sarson, *Structured Systems Analysis: Tools and Techniques*, Prentice-Hall, Englewood Cliffs, NJ, 1979.

[6] E. F. Codd, "A relational model of data for large shared data banks," *Communications of the ACM*, vol. 13, no. 6, pp. 377-387, Jun. 1970.

[7] PostgreSQL Global Development Group, *PostgreSQL 16 Documentation: Concurrency Control, Row Security Policies, and Transactions*, 2024. [Online]. Available: https://www.postgresql.org/docs/16/

[8] Supabase Inc., *Supabase Row Level Security (RLS) and Private Storage Architecture Guide*, 2025. [Online]. Available: https://supabase.com/docs/guides/database/postgres/row-level-security

[9] Vercel Inc., *Next.js 16 App Router, Server Components, and Route Handlers Documentation*, 2026. [Online]. Available: https://nextjs.org/docs

[10] World Wide Web Consortium (W3C), *Web Content Accessibility Guidelines (WCAG) 2.1*, W3C Recommendation, Sep. 2023. [Online]. Available: https://www.w3.org/TR/WCAG21/

[11] H. Krawczyk, M. Bellare, and R. Canetti, *HMAC: Keyed-Hashing for Message Authentication*, IETF RFC 2104, Feb. 1997.

[12] Y. Shafranovich, *Common Format and MIME Type for Comma-Separated Values (CSV) Files*, IETF RFC 4180, Oct. 2005.

[13] OWASP Foundation, *OWASP Top 10:2021 Web Application Security Risks and CSV Injection Prevention Cheat Sheet*, 2024. [Online]. Available: https://owasp.org/

[14] D. Hardt (Ed.), *The OAuth 2.0 Authorization Framework*, IETF RFC 6749, Oct. 2012.

[15] Anthology Inc., *Anthology Engage: Campus Engagement Platform Overview*, 2025. [Online]. Available: https://www.anthology.com/products/student-engagement/anthology-engage

[16] Ready Education, *CampusGroups: Higher Education Student Engagement and Portal Platform*, 2025. [Online]. Available: https://www.campusgroups.com/

[17] Modern Campus, *Modern Campus Presence: Student Engagement and Co-Curricular Tracking*, 2025. [Online]. Available: https://moderncampus.com/products/student-engagement.html

[18] Executive Committee of the Students' Association of Eastern International University, *Decision No. 23/QĐ-HSV: Working Charter of the Executive Committee, Term II (2026-2028)*, Binh Duong / Ho Chi Minh City, Aug. 2026.

[19] Executive Committee of the Students' Association of Eastern International University, *Decision No. 24/QĐ-HSV: Functions, Duties, and Organizational Structure of the Office and Specialized Departments, Term II (2026-2028)*, Aug. 2026.

[20] Executive Committee of the Students' Association of Eastern International University, *Notice No. 04/TB-HSV: Assignment of Executive Committee Members to Functional Portfolios*, Sep. 2026.

[21] Executive Committee of the Students' Association of Eastern International University, *Decision No. 28/QĐ-HSV: Regulations on Certificate Issuance and Volunteer-Day Recognition for EIU Students*, Sep. 2026.

[22] Executive Committee of the Students' Association of Eastern International University, *Decision No. 41/QĐ-HSV: Amended Criteria for "Five-Good Student" and "Five-Good Student Collective" Titles (4th Amendment)*, Nov. 2026.

[23] Eastern International University, *EIU Student Handbook 2026-2027* and *EIU Sustainability Report 2025*, Eastern International University, 2025-2026.

# APPENDIX

## Appendix A. HSV EIU Term II (2026-2028) Organizational Directory

Table 48 lists all 55 grassroots units (25 faculty-cohort branches across four faculties and cohorts `21-26`, plus 30 clubs, teams, and groups across four categories) modeled in the directory.

**Table 48. Complete HSV EIU Term II Grassroots Organizational Directory (55 Units)**

| Category or Faculty Cluster | Total | Unit Codes or Official Names |
|---|---|---|
| Branch: Business Administration (`QTKD` / `BBS`) | 6 | `21QTKD01`, `22QTKD01`, `23QTKD01`, `24QTKD01`, `25QTKD01`, `26QTKD01` |
| Branch: Engineering (`KT` / `SET`) | 6 | `21KT01`, `22KT01`, `23KT01`, `24KT01`, `25KT01`, `26KT01` |
| Branch: Computing and IT (`CNTT` / `CIT`) | 7 | `21CNTT01`, `22CNTT01`, `23CNTT01`, `24CNTT01`, `25CNTT01`, `25CNTT02`, `26CNTT01` |
| Branch: Nursing (`KHSK` / `SNS`) | 6 | `21KHSK01`, `22KHSK01`, `23KHSK01`, `24KHSK01`, `25KHSK01`, `26KHSK01` |
| Clubs: Academic (`HOC_THUAT`) | 6 | BBS Honors Club, EIU IT Club, BBS Finance Club, EIU Korean Club, EIU Student Technical Club, EIU Economics Club |
| Clubs: Arts (`NGHE_THUAT`) | 10 | EIU The Voice Up Club, EIU Kurume Club, Soarers Club, Bumblebee Dance Club, Passion Club, EIU Photography Club (EPC), The Villains, The Rising Ether Club, Helios Cheer Club, Nauzzy Dance |
| Clubs: Sports (`THE_THAO`) | 7 | FireLions (Basketball), EIU Football Club, EIU ACE Volleyball Club, EIU Badminton Club, EIU Ping-Pong Club, EIU Calisthenics Club, EIU Taekwondo Club |
| Clubs and Teams: Community (`CONG_DONG`) | 7 | Sunshine Club, Blood Donation Club, EIU BEAM Club, EIU Hospitality Club, EIU First Aid Club, CLB Cộng đồng Sinh viên 5 tốt, Đội Cộng tác viên Xung kích (Rapid-Response Team) |

## Appendix B. Core System Business Rules and Validation Constraints

Table 49 summarizes the core domain business rules, data integrity invariants, and enforcement mechanisms implemented across the system.

**Table 49. Summary of Enforced System Business Rules and Validation Constraints**

| Domain | Business Rule | System Enforcement Mechanism |
|---|---|---|
| Identity and Onboarding | Require `@eiu.edu.vn` email and 10-digit `MSSV`; map faculty code (`cit`, `bbs`, `set`, `sns`) and cohort digits automatically into Branch `01` waiting admission queue. | Regex email and student ID validation; faculty-cluster resolver and atomic transactional creation of `members`, `member_profiles`, and `unit_requests`. |
| Role Governance and Delegation | Enforce three-tier isolation across 15 BCH, 5 BKT, 4 specialized workspaces, and 55 grassroots accounts with real-time Vice-Chair delegation (`ct` to `pcttt`, `pct_tbkt`). | Scoped `/workspace` session checks, route authorization guards, dynamic `area_grants` queue filters, and Consultation escalation state flags. |
| Certificates and Volunteer Days | Enforce pre-approved volunteer-day basis, role multipliers (`x1`, `x2`, `x3`, `5` days blood donation), ascending `MSSV` rosters, and 7-working-day review SLA. | Mandatory basis check before event review, automatic numeric `student_id` roster sorting, 5-stage `certificate_dossiers` pipeline, and immutable `issued_certificates` snapshots. |
| Academic Eligibility and Green Events | Compute effective SV5T GPA as maximum of weighted quarter GPA and cumulative GPA against `3.0/4.0` threshold; classify five SV5T criteria and Green Events. | Deterministic GPA calculator on member self-tracking records, 5-criterion notebook tabs isolated from E-Office, and `is_green_event` flag on public event catalogs. |
| Concurrent Facilities and Exams | Prevent overlapping-date asset over-allocation, detect room time-window conflicts, and lock timed online contest attempts with single active-tab and retry safety. | Daily peak sum validation across `[startDate, endDate]`, handover unreturned-stock guard, overlapping `approved` booking check, and atomic contest attempt submission. |
| Cryptography and Export Safety | Prevent card forgery, timing side-channels, stored HTML XSS, and spreadsheet CSV formula injection across public and E-Office exports. | Server-only `HMAC-SHA256` signing, constant-time signature verification, allowlist HTML sanitization, and RFC 4180 leading-character escaping. |
