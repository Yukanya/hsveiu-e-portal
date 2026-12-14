# ABSTRACT

Student governance at Eastern International University (EIU) coordinates a 15-member Executive Committee, a 5-member Inspection Board, three specialized departments, 25 faculty-cohort branches, and 30 student clubs, teams, and groups. Operating official documents, event attendance, certificate issuance, online contests, and grassroots reporting through disconnected spreadsheets, static web pages, and informal messaging threads causes review delays, duplicate records, and double-booked physical equipment and meeting rooms.

This report presents the system analysis, architectural design, and implementation of the **Students' Association of Eastern International University E-Portal and E-Office**, built on Next.js 16, React 19, TypeScript, PostgreSQL 16 with Row-Level Security (RLS), Google Workspace OAuth 2.0 (`@eiu.edu.vn`), private object storage, and HMAC-SHA256 cryptographic card verification. A unified 33-table relational database serves three access-isolated zones: the Public E-Portal, the Student Member Portal (`/portal`), and the role-scoped E-Office Workspace (`/workspace`).

Core workflows encode institutional operations directly in server logic and database constraints. Automated onboarding parses institutional email addresses and 10-digit student IDs (`MSSV`) to route incoming students to Branch `01`. Dynamic delegation grants allow the President to assign approval authority across four specialized areas to Vice-Chairs. Event attendance tracks timed QR check-ins, idempotent `HSVPoint` awards, and a five-stage certificate dossier pipeline bounded by a 7-working-day service-level agreement. Concurrent resource validation prevents equipment over-allocation across overlapping dates and flags room booking conflicts, while the contest engine grades objective items automatically alongside a manual essay scoring queue. Across all functional modules, 76 automated unit, workflow, and acceptance test cases pass without error.

# ACKNOWLEDGEMENT

We express our sincere gratitude to our project supervisor, **[Supervisor Name]**, from the Department of Software Engineering, School of Computing and Information Technology, Eastern International University, for guiding the system analysis, architectural design, and technical documentation of this Capstone 1 project.

We also thank the Executive Committee and Office of the Students' Association of Eastern International University (Term II, 2026-2028) for sharing their organizational charters, administrative procedures, and operational requirements [18]-[22] that grounded our requirements engineering and relational schema design. Finally, we acknowledge the faculty and peers of the School of Computing and Information Technology who reviewed system workflows and verified acceptance test scenarios.

# LIST OF ABBREVIATIONS

| No. | Term | Meaning |
|---|---|---|
| 1 | ACID | Atomicity, Consistency, Isolation, Durability |
| 2 | API | Application Programming Interface |
| 3 | ARIA | Accessible Rich Internet Applications |
| 4 | BBS | Becamex Business School (EIU Faculty of Business Administration) |
| 5 | BCH | Executive Committee (*Ban Chấp hành*) |
| 6 | BKT | Inspection Board (*Ban Kiểm tra*) |
| 7 | CIT | School of Computing and Information Technology (EIU) |
| 8 | CRUD | Create, Read, Update, and Delete |
| 9 | CSV | Comma-Separated Values |
| 10 | DFD | Data Flow Diagram |
| 11 | EIU | Eastern International University |
| 12 | ERD | Entity-Relationship Diagram |
| 13 | FK | Foreign Key |
| 14 | FR | Functional Requirement |
| 15 | GCN | Certificate (*Giấy chứng nhận*) |
| 16 | GPA | Grade Point Average |
| 17 | HMAC | Hash-based Message Authentication Code |
| 18 | HSV | Vietnam Students' Association (*Hội Sinh viên*) |
| 19 | HTTP | Hypertext Transfer Protocol |
| 20 | IEEE | Institute of Electrical and Electronics Engineers |
| 21 | JSON | JavaScript Object Notation |
| 22 | JWT | JSON Web Token |
| 23 | KHSK | School of Nursing (*Khoa Khoa học Sức khỏe*) |
| 24 | KT | School of Engineering (*Khoa Kỹ thuật*) |
| 25 | MSSV | Student Identification Number (*Mã số sinh viên*, 10 digits) |
| 26 | NFR | Non-Functional Requirement |
| 27 | OAuth | Open Authorization |
| 28 | PK | Primary Key |
| 29 | PT-TGPT | Movement Wing of the Propaganda and Movement Department |
| 30 | QR | Quick Response (Code) |
| 31 | QTKD | Business Administration (*Quản trị Kinh doanh*) |
| 32 | RBAC | Role-Based Access Control |
| 33 | RLS | Row-Level Security |
| 34 | SCIT | School of Computing and Information Technology |
| 35 | SET | School of Engineering and Technology |
| 36 | SLA | Service-Level Agreement |
| 37 | SNS | School of Nursing |
| 38 | SQL | Structured Query Language |
| 39 | SV5T | Five-Good Student (*Sinh viên 5 tốt*) |
| 40 | TCXDH | Organization and Association Building Department (*Ban Tổ chức và Xây dựng Hội*) |
| 41 | TG-TGPT | Propaganda Wing of the Propaganda and Movement Department |
| 42 | UI / UX | User Interface and User Experience |
| 43 | UML | Unified Modeling Language |
| 44 | UN SDGs | United Nations Sustainable Development Goals |
| 45 | UUID | Universally Unique Identifier |
| 46 | VP-HSV | Office of the Students' Association (*Văn phòng Hội Sinh viên trường*) |
| 47 | WCAG | Web Content Accessibility Guidelines |
| 48 | WYSIWYG | What You See Is What You Get |
