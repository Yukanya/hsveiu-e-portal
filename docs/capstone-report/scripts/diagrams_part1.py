"""Generate D01-D16: Architecture, RBAC, DFD (L0/L1/L2), and UML 2.5 Use Case diagrams."""
from __future__ import annotations

import os
from diagram_primitives import (
    SvgCanvas, NAVY, DEEP_NAVY, BLUE, SKY, GOLD, AMBER_BG, AMBER_BORDER,
    GREEN, GREEN_BG, CRIMSON, CRIMSON_BG, SLATE, SLATE_LIGHT, WHITE, BORDER_GRAY,
)


def make_d01(out_dir: str) -> None:
    c = SvgCanvas(1040, 680)
    c.add_header(
        "Figure D01. Production Three-Zone System Architecture",
        "Next.js 16 App Router, PostgreSQL/Supabase RLS, Google OAuth 2.0, and Private Object Storage",
    )

    # Layer 1: Clients and Auth (left vertical strip prevents corridor crossings over headers)
    c.zone_box(24, 66, 992, 114, "1. Client and Edge", fill="#F8FAFC", stroke=NAVY, header_fill=NAVY, left_strip=True)
    b1_pub = c.rect_box(68, 86, 206, 74, "Public E-Portal\n/  /gioi-thieu  /to-chuc\n/tin-tuc  /su-kien  /van-ban", fill=SKY, stroke=BLUE, font_size=9.8)
    b1_mem = c.rect_box(296, 86, 214, 74, "Student Member Portal\n/portal  /dang-ky  /dang-nhap\n/hoi-vien/[token]  /the-hoi-vien", fill=SKY, stroke=BLUE, font_size=9.8)
    b1_off = c.rect_box(532, 86, 212, 74, "E-Office Workspace\n/workspace  /workspace/editor\nRole-Scoped Operational Views", fill=SKY, stroke=BLUE, font_size=9.8)
    b1_oas = c.rect_box(766, 86, 228, 74, "Google OAuth 2.0 (@eiu.edu.vn)\nand Isolated E-Office Auth\n(Dual HTTP-Only Sessions)", fill=AMBER_BG, stroke=AMBER_BORDER, font_size=9.6)

    # Layer 2: Next.js 16 Application Server
    c.zone_box(24, 232, 992, 180, "2. Next.js Server", fill="#F8FAFC", stroke=BLUE, header_fill=BLUE, left_strip=True)
    b2_rsc = c.rect_box(68, 250, 206, 66, "Route Groups and SSR/RSC\nPublic, Member Portal,\nand E-Office Middleware Guards", fill=WHITE, stroke=BLUE, font_size=9.6)
    b2_eng = c.rect_box(296, 250, 214, 66, "Workflow and RBAC Engine\nDelegation, Approvals, SLA,\nUnit Governance, Concurrency", fill=WHITE, stroke=BLUE, font_size=9.6)
    b2_api = c.rect_box(532, 250, 212, 66, "API Route Handlers\nMember Card Signing API\nand Contest Grading Endpoint", fill=WHITE, stroke=BLUE, font_size=9.6)
    b2_sec = c.rect_box(766, 250, 228, 66, "Security and Export Utilities\nHTML Sanitizer, RFC 4180\nCSV Guard, XLSX Exporter", fill=WHITE, stroke=BLUE, font_size=9.6)

    b2_qr = c.rect_box(68, 334, 288, 60, "QR Subsystems\nEvent Check-In, Card Verify, Doc QR", fill=GREEN_BG, stroke=GREEN, font_size=9.6)
    b2_dom = c.rect_box(378, 334, 300, 60, "Domain Parsers and Validators\n10-Digit MSSV Parser, Vietnam Time,\nWeighted Quarter GPA Evaluator", fill=GREEN_BG, stroke=GREEN, font_size=9.6)
    b2_hmac = c.rect_box(700, 334, 294, 60, "HMAC-SHA256 Signing Service\nConstant-Time Verification and\nStateless Base64URL Card Tokens", fill=CRIMSON_BG, stroke=CRIMSON, font_size=9.6)

    # Layer 3: Persistence and Storage
    c.zone_box(24, 464, 992, 194, "3. Data and Storage", fill="#F8FAFC", stroke=GOLD, header_fill=DEEP_NAVY, left_strip=True)
    b3_db = c.db_cylinder(72, 486, 270, 150, "PostgreSQL 16 Relational DB\n33 Normalized Tables (3NF)\nACID Transactions and Row Locks\nRow-Level Security Policies")
    b3_obj = c.db_cylinder(372, 486, 286, 150, "Private Object Storage\nSigned Time-Limited URLs\nReport Attachments, Docs,\nSV5T Evidence, Wall Media")
    b3_aud = c.rect_box(686, 488, 308, 64, "Transactional Audit and Outbox\nWorkflow History Logs, Moderation,\nNotification Fan-Out and Retention", fill=AMBER_BG, stroke=GOLD, font_size=9.6)
    b3_ext = c.rect_box(686, 568, 308, 64, "Institutional Integrations\nEIU Google Workspace SSO\nEmail/Push Dispatch and QR Verify", fill=WHITE, stroke=SLATE, font_size=9.6, dashed=True)

    # Layer 1 -> Layer 2 orthogonal connectors in 52px corridor
    c.arrow([b1_pub.bottom(), b2_rsc.top()], "HTTPS / RSC", "navy", src_id=b1_pub.shape_id, dst_id=b2_rsc.shape_id)
    c.arrow([b1_mem.bottom(), b2_eng.top()], "Member Session", "blue", src_id=b1_mem.shape_id, dst_id=b2_eng.shape_id)
    c.arrow([b1_off.bottom(), b2_api.top()], "Office Session", "blue", src_id=b1_off.shape_id, dst_id=b2_api.shape_id)
    c.arrow([b1_oas.bottom(), b2_sec.top()], "OAuth / JWT", "gold", src_id=b1_oas.shape_id, dst_id=b2_sec.shape_id)

    # Layer 2 -> Layer 3 orthogonal connectors in 52px corridor
    c.arrow([b2_qr.bottom(), b3_db.top(b2_qr.cx - b3_db.cx)], "SQL / RLS", "navy", src_id=b2_qr.shape_id, dst_id=b3_db.shape_id)
    c.arrow([b2_dom.bottom(), b3_obj.top(b2_dom.cx - b3_obj.cx)], "Signed Upload", "green", src_id=b2_dom.shape_id, dst_id=b3_obj.shape_id)
    c.arrow([b2_hmac.bottom(), b3_aud.top(b2_hmac.cx - b3_aud.cx)], "Audit / Keys", "crimson", src_id=b2_hmac.shape_id, dst_id=b3_aud.shape_id)

    c.save(os.path.join(out_dir, "D01.svg"), os.path.join(out_dir, "D01.png"))


def make_d02(out_dir: str) -> None:
    c = SvgCanvas(1040, 660)
    c.add_header(
        "Figure D02. HSV EIU Term II (2026-2028) Governance and RBAC Hierarchy",
        "Three-Tier Statutory Structure, Dynamic Delegation Matrix, and Scoped E-Office Accounts",
    )

    # Level 1
    c.zone_box(24, 66, 992, 134, "Level 01: Executive", fill="#F8FAFC", stroke=NAVY, header_fill=NAVY, left_strip=True)
    b_ct = c.rect_box(392, 82, 290, 48, "President (ct)\nFull Four-Area Approval, Delegation,\nand Signed Decision Recording", fill=DEEP_NAVY, stroke=DEEP_NAVY, text_color=WHITE, font_size=9.5, bold=True)
    b_pct1 = c.rect_box(76, 144, 286, 42, "Standing Vice-Chair (pcttt)\nDelegated Approval and Doc Archive", fill=SKY, stroke=BLUE, font_size=9.5)
    b_pct2 = c.rect_box(704, 144, 286, 42, "Vice-Chair / Inspection Head (pct_tbkt)\nDelegated Approval and Petitions", fill=SKY, stroke=BLUE, font_size=9.5)

    c.arrow([b_ct.left(), (b_pct1.cx, b_ct.cy), b_pct1.top()], "Delegated Grants", "blue", label_pos=(268, 96), src_id=b_ct.shape_id, dst_id=b_pct1.shape_id)
    c.arrow([b_ct.right(), (b_pct2.cx, b_ct.cy), b_pct2.top()], "Delegated Grants", "blue", label_pos=(800, 96), src_id=b_ct.shape_id, dst_id=b_pct2.shape_id)

    # Level 2
    c.zone_box(24, 240, 992, 148, "Level 02: Depts", fill="#F8FAFC", stroke=BLUE, header_fill=BLUE, left_strip=True)
    b_vp = c.rect_box(72, 260, 212, 108, "HSV Office (vphsv)\nRoom 206.B06\nDocument Registry (In/Out),\nCertificate SLA Review,\nAsset Inventory and Loans,\nMeeting Room Booking", fill=WHITE, stroke=BLUE, font_size=9.3)
    b_tg = c.rect_box(306, 260, 216, 108, "Propaganda Wing (tg_tgpt)\nNews 4-Column Kanban,\nWYSIWYG Editorial Studio,\nQuick Member Broadcasts,\nViolation Moderation", fill=WHITE, stroke=BLUE, font_size=9.3)
    b_pt = c.rect_box(544, 260, 218, 108, "Movement Wing (pt_tgpt)\nEvents and Timed QR,\nHSVPoint, GCN Dossiers,\nOnline Contests and Grading,\nActivity Register (.xlsx)", fill=WHITE, stroke=BLUE, font_size=9.3)
    b_tc = c.rect_box(784, 260, 214, 108, "Organization Dept (tcxdh)\n25 Branches and 30 Clubs,\nCohort Provisioning,\nPosition Claim Approval,\nDynamic Report Requests", fill=WHITE, stroke=BLUE, font_size=9.3)

    # Orthogonal bus from President (ct) to all 4 departments in y=220 corridor
    bus_y = 220.0
    c.line(b_ct.cx, b_ct.bottom_y, b_ct.cx, bus_y, NAVY, 1.6, src_id=b_ct.shape_id, dst_id="l2_bus")
    c.line(b_vp.cx, bus_y, b_tc.cx, bus_y, NAVY, 1.6, src_id="l2_bus", dst_id="l2_bus2")
    for dep_box in (b_vp, b_tg, b_pt, b_tc):
        c.arrow([(dep_box.cx, bus_y), dep_box.top()], "", "navy", src_id="l2_bus", dst_id=dep_box.shape_id)

    # Level 3
    c.zone_box(24, 428, 992, 126, "Level 03: Units", fill="#F8FAFC", stroke=GOLD, header_fill=GOLD, left_strip=True)
    b_l3a = c.rect_box(72, 448, 444, 86, "Level 03A: 25 Faculty Branches (ch_21..26<faculty><nn>)\nBBS (6) | SET (6) | CIT (7) | SNS (6) | Cohorts 21-26\n5-Member Branch EC: Member Admission, Core Nomination,\nInter-Branch Transfer, Direct Notices, Unit Reports", fill=AMBER_BG, stroke=AMBER_BORDER, font_size=9.4)
    b_l3b = c.rect_box(544, 448, 454, 86, "Level 03B: 30 Clubs, Teams, and Groups (clb_*, doi_*, nhom_*)\nAcademic (6) | Arts (10) | Sports (7) | Community and Volunteer (7)\n5-Member Exec Board: Recruitment Campaigns, Applicant Review,\nMember Requests forwarded to TCXDH, Unit Reports", fill=AMBER_BG, stroke=AMBER_BORDER, font_size=9.4)

    # Orthogonal bus from TCXDH (Level 2) down to Level 03A & Level 03B in y=408 corridor
    bus3_y = 408.0
    c.line(b_tc.cx, b_tc.bottom_y, b_tc.cx, bus3_y, GOLD, 1.6, src_id=b_tc.shape_id, dst_id="l3_bus")
    c.line(b_l3a.cx, bus3_y, b_l3b.cx, bus3_y, GOLD, 1.6, src_id="l3_bus", dst_id="l3_bus2")
    c.arrow([(b_l3a.cx, bus3_y), b_l3a.top()], "Cohort and Roster Control", "gold", label_pos=(460, 408), src_id="l3_bus", dst_id=b_l3a.shape_id)
    c.arrow([(b_l3b.cx, bus3_y), b_l3b.top()], "Unit and Roster Control", "gold", label_pos=(800, 408), src_id="l3_bus", dst_id=b_l3b.shape_id)

    # Individual Layer
    b_ind = c.rect_box(24, 582, 992, 60, "Individual Layer: Student Members (@eiu.edu.vn, Isolated /portal Session) and Public Visitors\nProfile Wall | Digital Card (HSV-<MSSV>) | Branch 01 Auto-Routing | Event Reg and QR | Contests | Private SV5T Notebook", fill=GREEN_BG, stroke=GREEN, font_size=9.8)
    c.arrow([b_l3a.bottom(), b_ind.top(b_l3a.cx - b_ind.cx)], "Branch Membership", "green", src_id=b_l3a.shape_id, dst_id=b_ind.shape_id)
    c.arrow([b_l3b.bottom(), b_ind.top(b_l3b.cx - b_ind.cx)], "Club Membership", "green", src_id=b_l3b.shape_id, dst_id=b_ind.shape_id)

    c.save(os.path.join(out_dir, "D02.svg"), os.path.join(out_dir, "D02.png"))


def make_d03(out_dir: str) -> None:
    c = SvgCanvas(1080, 620)
    c.add_header(
        "Figure D03. Context Diagram (DFD Level 0)",
        "External Entities and Primary Data Flows Across HSV EIU E-Portal and E-Office",
    )

    p0 = c.dfd_process(395, 226, 260, 126, "0.0", "HSV EIU\nE-Portal and E-Office\nSystem")

    e_vis = c.dfd_entity(28, 92, 192, 64, "Public Visitor")
    e_mem = c.dfd_entity(28, 420, 192, 68, "Student Member\n(@eiu.edu.vn)")
    e_ldr = c.dfd_entity(856, 76, 196, 66, "Standing Leadership\n(President and VCs)")
    e_dep = c.dfd_entity(856, 256, 196, 66, "Specialized Depts\n(VP, TG, PT, TCXDH)")
    e_unt = c.dfd_entity(856, 438, 196, 66, "Grassroots Units\n(25 Branches, 30 Clubs)")
    e_oas = c.dfd_entity(412, 514, 226, 64, "Google Workspace\nOAuth 2.0 Provider")

    # Left orthogonal / cleanly separated flows
    c.arrow([e_vis.right(-14), (305, e_vis.cy - 14), (305, p0.cy - 36), p0.left(-36)], "Search Query, GCN Code", "navy", label_pos=(268, 130), src_id=e_vis.shape_id, dst_id=p0.shape_id)
    c.arrow([p0.left(-12), (282, p0.cy - 12), (282, e_vis.cy + 14), e_vis.right(14)], "News, Events, Verified Certs", "blue", label_pos=(264, 210), src_id=p0.shape_id, dst_id=e_vis.shape_id)

    c.arrow([p0.left(18), (282, p0.cy + 18), (282, e_mem.cy - 14), e_mem.right(-14)], "Card, Grades, Notices", "green", label_pos=(264, 344), src_id=p0.shape_id, dst_id=e_mem.shape_id)
    c.arrow([e_mem.right(14), (308, e_mem.cy + 14), (308, p0.cy + 40), p0.left(40)], "Reg, QR Scan, Quiz, SV5T", "navy", label_pos=(272, 434), src_id=e_mem.shape_id, dst_id=p0.shape_id)

    # Right flows (clean staggered horizontal tracks)
    c.arrow([e_ldr.left(-14), (748, e_ldr.cy - 14), (748, p0.cy - 40), p0.right(-40)], "Delegation, Signed Decisions", "crimson", label_pos=(795, 118), src_id=e_ldr.shape_id, dst_id=p0.shape_id)
    c.arrow([p0.right(-18), (772, p0.cy - 18), (772, e_ldr.cy + 14), e_ldr.left(14)], "Queues, SLA, Consultations", "navy", label_pos=(790, 200), src_id=p0.shape_id, dst_id=e_ldr.shape_id)

    c.arrow([e_dep.left(-12), p0.right(-6)], "Drafts, QR, Grades, Loans", "navy", label_pos=(756, 260), src_id=e_dep.shape_id, dst_id=p0.shape_id)
    c.arrow([p0.right(14), e_dep.left(14)], "Submissions, Reports, Tickets", "blue", label_pos=(756, 322), src_id=p0.shape_id, dst_id=e_dep.shape_id)

    c.arrow([p0.right(36), (772, p0.cy + 36), (772, e_unt.cy - 14), e_unt.left(-14)], "Requests, Broadcasts, Forms", "gold", label_pos=(792, 376), src_id=p0.shape_id, dst_id=e_unt.shape_id)
    c.arrow([e_unt.left(14), (746, e_unt.cy + 14), (746, p0.cy + 52), p0.right(52)], "Admissions, Reports, Facilities", "navy", label_pos=(795, 456), src_id=e_unt.shape_id, dst_id=p0.shape_id)

    # Bottom OAuth flows
    c.arrow([e_oas.top(-42), p0.bottom(-42)], "Verified @eiu.edu.vn Identity", "gold", label_pos=(405, 434), src_id=e_oas.shape_id, dst_id=p0.shape_id)
    c.arrow([p0.bottom(42), e_oas.top(42)], "OAuth Token Exchange", "slate", label_pos=(638, 434), src_id=p0.shape_id, dst_id=e_oas.shape_id)

    c.save(os.path.join(out_dir, "D03.svg"), os.path.join(out_dir, "D03.png"))


def make_d04(out_dir: str) -> None:
    c = SvgCanvas(1160, 780)
    c.add_header(
        "Figure D04. System Overview Diagram (DFD Level 1)",
        "Eight Major Functional Processes (1.0 - 8.0) Connected to Nine Logical Data Stores (D1 - D9)",
    )

    # Left External Entities
    e_mem = c.dfd_entity(20, 86, 144, 62, "Student Member")
    e_vis = c.dfd_entity(20, 224, 144, 62, "Public Visitor /\nGoogle OAuth")
    e_unt = c.dfd_entity(20, 356, 144, 62, "Grassroots Units\n(Branch / Club)")

    # Center Processes in 2 rows x 4 cols with generous vertical & horizontal gutters
    p1 = c.dfd_process(220, 80, 168, 66, "1.0", "Identity, Onboarding\nand Unit Roster")
    p2 = c.dfd_process(412, 80, 168, 66, "2.0", "Content Editorial,\nReview and Publish")
    p3 = c.dfd_process(604, 80, 168, 66, "3.0", "Events, QR Check-In\nand Certificate Flow")
    p4 = c.dfd_process(796, 80, 168, 66, "4.0", "Online Contests\nand Hybrid Grading")

    p5 = c.dfd_process(220, 228, 168, 66, "5.0", "Social Wall, Sharing\nand SV5T Notebook")
    p6 = c.dfd_process(412, 228, 168, 66, "6.0", "Digital Member Card\nand HSVPoint")
    p7 = c.dfd_process(604, 228, 168, 66, "7.0", "Facilities, Tickets\nand Consultations")
    p8 = c.dfd_process(796, 228, 168, 66, "8.0", "Reporting, Calendar\nand Activity Register")

    # Right External Entities
    e_ldr = c.dfd_entity(996, 108, 144, 64, "Standing Leadership\n(ct / pct* Accounts)")
    e_dep = c.dfd_entity(996, 272, 144, 64, "Specialized Depts\n(VP / TG / PT / TCXDH)")

    # Bottom Data Stores D1-D9 in 3 cols x 3 rows with 48px vertical corridors between columns
    store_specs = [
        ("D1", "Users, Members and RBAC"),
        ("D2", "Units, Rosters and Requests"),
        ("D3", "Published and Draft Content"),
        ("D4", "Events, Regs and QR Sessions"),
        ("D5", "Certificate Dossiers and GCN"),
        ("D6", "Contests and Exam Attempts"),
        ("D7", "Profiles, Wall, Mod and SV5T"),
        ("D8", "Tickets, Assets and Room Slots"),
        ("D9", "Reports, Calendar and Audit"),
    ]
    col_xs = [212, 488, 764]
    row_ys = [520, 594, 668]
    stores = {}
    for idx, (code, label) in enumerate(store_specs):
        col = idx % 3
        row = idx // 3
        stores[code] = c.dfd_store(col_xs[col], row_ys[row], 220, 44, code, label)

    # Entity -> Process flows cleanly routed through dedicated corridors
    c.arrow([e_mem.right(-10), p1.left(-6)], "Reg / Login", "navy", src_id=e_mem.shape_id, dst_id=p1.shape_id)
    c.arrow([e_mem.right(14), (186, e_mem.cy + 14), (186, p5.cy - 10), p5.left(-10)], "Wall / SV5T", "blue", label_pos=(182, 166), src_id=e_mem.shape_id, dst_id=p5.shape_id)
    c.arrow([e_vis.right(-12), (196, e_vis.cy - 12), (196, 184), (496, 184), p2.bottom()], "Read Public", "blue", label_pos=(330, 184), src_id=e_vis.shape_id, dst_id=p2.shape_id)
    c.arrow([e_vis.right(12), (206, e_vis.cy + 12), (206, 200), (688, 200), p3.bottom(-6)], "Verify Card/GCN", "green", label_pos=(540, 200), src_id=e_vis.shape_id, dst_id=p3.shape_id)
    c.arrow([e_unt.right(-10), (192, e_unt.cy - 10), (192, 326), (688, 326), p7.bottom()], "Loan / Room", "navy", label_pos=(460, 326), src_id=e_unt.shape_id, dst_id=p7.shape_id)
    c.arrow([e_unt.right(12), (182, e_unt.cy + 12), (182, 344), (880, 344), p8.bottom()], "Unit Reports", "gold", label_pos=(605, 344), src_id=e_unt.shape_id, dst_id=p8.shape_id)

    # Right Entity -> Process flows
    c.arrow([e_ldr.left(-12), (976, e_ldr.cy - 12), (976, 56), (496, 56), p2.top()], "Approve / Delegate", "crimson", label_pos=(730, 56), src_id=e_ldr.shape_id, dst_id=p2.shape_id)
    c.arrow([e_ldr.left(12), (968, e_ldr.cy + 12), (968, 174), (710, 174), p3.bottom(22)], "Sign Decision", "crimson", label_pos=(838, 174), src_id=e_ldr.shape_id, dst_id=p3.shape_id)
    c.arrow([e_dep.left(-10), (978, e_dep.cy - 10), (978, 188), (880, 188), p4.bottom()], "Grade / QR", "navy", label_pos=(926, 188), src_id=e_dep.shape_id, dst_id=p4.shape_id)
    c.arrow([e_dep.left(12), (978, e_dep.cy + 12), (978, 314), (904, 314), p8.bottom(24)], "Forms / Register", "blue", label_pos=(932, 314), src_id=e_dep.shape_id, dst_id=p8.shape_id)

    # Shared Data Store Bus at y=432..468 connecting EVERY Process and EVERY Data Store cleanly
    bus_y = 432.0
    c.bg_items.append(
        f'<rect x="176" y="{bus_y - 12}" width="844" height="24" rx="4" fill="#F1F5F9" stroke="{NAVY}" stroke-width="1.2"/>'
    )
    c.fg_items.append(
        f'<text x="598" y="{bus_y + 4}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="9.5" font-weight="bold" fill="{DEEP_NAVY}">Transactional Data Store Bus (Normalized Persistence Reads and Writes)</text>'
    )

    # Row-1 processes drop cleanly through vertical gutters between Row-2 columns onto Data Bus
    gutter_x = {1: 400.0, 2: 592.0, 3: 784.0, 4: 974.0}
    proc_map = [
        (p1, 1, "D1, D2"),
        (p2, 2, "D3, D9"),
        (p3, 3, "D4, D5"),
        (p4, 4, "D6, D7"),
    ]
    for pbox, idx, _ in proc_map:
        gx = gutter_x[idx]
        c.arrow([pbox.bottom(-16), (pbox.cx - 16, 162), (gx, 162), (gx, bus_y - 12)], "", "slate", src_id=pbox.shape_id, dst_id="dbus")

    # Row-2 processes drop straight down to Data Bus
    for pbox in (p5, p6, p7, p8):
        c.arrow([pbox.bottom(-16), (pbox.cx - 16, bus_y - 12)], "", "slate", src_id=pbox.shape_id, dst_id="dbus")

    # Data Bus -> all 9 stores (D1-D9) via vertical feeder trunks between columns
    trunk_xs = [194.0, 470.0, 746.0]
    for c_idx, tx in enumerate(trunk_xs):
        c.line(tx, bus_y + 12, tx, row_ys[2] + 22, SLATE, 1.5, src_id="dbus", dst_id=f"trunk_{c_idx}")
        for r_idx in range(3):
            code = store_specs[r_idx * 3 + c_idx][0]
            sb = stores[code]
            c.arrow([(tx, sb.cy), sb.left()], "", "slate", src_id=f"trunk_{c_idx}", dst_id=sb.shape_id)

    c.save(os.path.join(out_dir, "D04.svg"), os.path.join(out_dir, "D04.png"))


def make_d05(out_dir: str) -> None:
    c = SvgCanvas(1020, 600)
    c.add_header(
        "Figure D05. DFD Level 2: Process 2.0 Content Editorial, Approval and Publication",
        "Polymorphic Content Pipeline (Documents, News, Events, Contests) and Withdrawal Controls",
    )
    e_dep = c.dfd_entity(24, 108, 156, 62, "Specialized Depts\n(VP / TG / PT)")
    e_ldr = c.dfd_entity(24, 240, 156, 62, "Standing Leadership\n(President / VC)")
    e_pub = c.dfd_entity(836, 168, 160, 62, "Public Portal and\nStudent Member")

    p21 = c.dfd_process(256, 86, 206, 72, "2.1", "Draft and WYSIWYG\nComposition + Sanitize")
    p22 = c.dfd_process(256, 232, 206, 72, "2.2", "Delegated Approval\nand Return Loop")
    p23 = c.dfd_process(548, 146, 206, 72, "2.3", "Publish and Sync\nPublic Visibility")
    p24 = c.dfd_process(548, 294, 206, 72, "2.4", "Unpublish, Restore\nand News Erasure Guard")

    d3 = c.dfd_store(190, 454, 240, 44, "D3", "Contents and Version Drafts")
    d1 = c.dfd_store(474, 454, 240, 44, "D1", "Approval Delegation Grants")
    d9 = c.dfd_store(758, 454, 238, 44, "D9", "Publication and Erasure Audit")

    c.arrow([e_dep.right(-10), p21.left(-8)], "Draft HTML/Docs", "navy", src_id=e_dep.shape_id, dst_id=p21.shape_id)
    c.arrow([e_dep.right(14), (212, e_dep.cy + 14), (212, p22.cy - 12), p22.left(-12)], "Work Notes", "blue", label_pos=(208, 198), src_id=e_dep.shape_id, dst_id=p22.shape_id)
    c.arrow([p21.bottom(), p22.top()], "Submit Review", "navy", src_id=p21.shape_id, dst_id=p22.shape_id)
    c.arrow([e_ldr.right(), p22.left()], "Approve / Return", "crimson", src_id=e_ldr.shape_id, dst_id=p22.shape_id)
    c.arrow([p22.right(-12), (504, p22.cy - 12), (504, p23.cy), p23.left()], "Approved Item", "green", label_pos=(498, 206), src_id=p22.shape_id, dst_id=p23.shape_id)
    c.arrow([p23.right(), e_pub.left()], "Published Feed", "blue", src_id=p23.shape_id, dst_id=e_pub.shape_id)
    c.arrow([p23.bottom(), p24.top()], "Hide / Withdraw", "gold", src_id=p23.shape_id, dst_id=p24.shape_id)
    c.arrow([p24.left(), (504, p24.cy), (504, p22.cy + 14), p22.right(14)], "Restore Flow", "slate", label_pos=(500, 314), src_id=p24.shape_id, dst_id=p22.shape_id)

    # Connect ALL 3 data stores explicitly with clean 90-degree orthogonal routing
    c.arrow([p22.bottom(-30), (p22.cx - 30, 396), (d3.cx, 396), d3.top()], "Save Draft/Version", "slate", label_pos=(310, 396), src_id=p22.shape_id, dst_id=d3.shape_id)
    c.arrow([p22.bottom(30), (p22.cx + 30, 412), (d1.cx, 412), d1.top()], "Check Grants", "slate", label_pos=(490, 412), src_id=p22.shape_id, dst_id=d1.shape_id)
    c.arrow([p24.bottom(), (p24.cx, 412), (d9.cx, 412), d9.top()], "Log Audit/Erasure", "slate", label_pos=(765, 412), src_id=p24.shape_id, dst_id=d9.shape_id)

    c.save(os.path.join(out_dir, "D05.svg"), os.path.join(out_dir, "D05.png"))


def make_d06(out_dir: str) -> None:
    c = SvgCanvas(1020, 600)
    c.add_header(
        "Figure D06. DFD Level 2: Process 3.0 Event Attendance and Certificates",
        "Registration Waitlists, Timed QR Check-In, Idempotent Points, and Five-Stage Certificate Pipeline",
    )
    e_mem = c.dfd_entity(24, 108, 156, 60, "Student Member")
    e_mov = c.dfd_entity(24, 304, 156, 60, "Movement Wing\n(pt_tgpt)")
    e_off = c.dfd_entity(840, 124, 156, 60, "HSV Office (vphsv)\nand Delegated VC")
    e_ldr = c.dfd_entity(840, 331, 156, 60, "President (ct)\nand Public Lookup")

    p31 = c.dfd_process(256, 82, 198, 70, "3.1", "Registration and Auto\nWaitlist Promotion")
    p32 = c.dfd_process(256, 206, 198, 70, "3.2", "Timed QR Check-In\nand Duplicate Guard")
    p33 = c.dfd_process(534, 206, 198, 70, "3.3", "HSVPoint Award\nand Seal Attendance")
    p34 = c.dfd_process(534, 326, 198, 70, "3.4", "Five-Stage Dossier\nand Decision Issuance")

    d4 = c.dfd_store(190, 466, 232, 44, "D4", "Events, Regs and QR")
    d5 = c.dfd_store(474, 466, 244, 44, "D5", "Dossiers and Issued GCN")
    d7 = c.dfd_store(766, 466, 230, 44, "D7", "Point Awards Ledger")

    c.arrow([e_mem.right(-10), p31.left()], "Register / Cancel", "navy", src_id=e_mem.shape_id, dst_id=p31.shape_id)
    c.arrow([e_mem.right(14), (212, e_mem.cy + 14), (212, p32.cy - 12), p32.left(-12)], "Scan QR Code", "green", label_pos=(208, 190), src_id=e_mem.shape_id, dst_id=p32.shape_id)
    c.arrow([e_mov.right(-10), (212, e_mov.cy - 10), (212, p32.cy + 14), p32.left(14)], "Open / Close QR", "navy", label_pos=(208, 286), src_id=e_mov.shape_id, dst_id=p32.shape_id)
    c.arrow([e_mov.right(12), (212, e_mov.cy + 12), (212, p34.cy), p34.left()], "Submit Sorted List", "navy", label_pos=(375, 360), src_id=e_mov.shape_id, dst_id=p34.shape_id)
    c.arrow([p31.bottom(), p32.top()], "Confirmed Seat", "blue", src_id=p31.shape_id, dst_id=p32.shape_id)
    c.arrow([p32.right(), p33.left()], "Verified Present", "green", src_id=p32.shape_id, dst_id=p33.shape_id)
    c.arrow([p33.bottom(), p34.top()], "Sealed Roster", "blue", src_id=p33.shape_id, dst_id=p34.shape_id)
    c.arrow([p34.right(-12), (790, p34.cy - 12), (790, e_off.cy), e_off.left()], "Office and VC Review", "blue", label_pos=(790, 240), src_id=p34.shape_id, dst_id=e_off.shape_id)
    c.arrow([e_ldr.left(), p34.right()], "Record Decision", "crimson", label_pos=(786, 361), src_id=e_ldr.shape_id, dst_id=p34.shape_id)

    # Connect ALL 3 data stores explicitly
    c.arrow([p32.bottom(), (p32.cx, 424), (d4.cx, 424), d4.top()], "Update Reg and QR", "slate", label_pos=(330, 424), src_id=p32.shape_id, dst_id=d4.shape_id)
    c.arrow([p34.bottom(), (p34.cx, 424), (d5.cx, 424), d5.top()], "Persist GCN Snapshot", "slate", label_pos=(596, 424), src_id=p34.shape_id, dst_id=d5.shape_id)
    c.arrow([p33.right(), (756, p33.cy), (756, 424), (d7.cx, 424), d7.top()], "Award Points Once", "slate", label_pos=(820, 424), src_id=p33.shape_id, dst_id=d7.shape_id)

    c.save(os.path.join(out_dir, "D06.svg"), os.path.join(out_dir, "D06.png"))


def make_d07(out_dir: str) -> None:
    c = SvgCanvas(1020, 580)
    c.add_header(
        "Figure D07. DFD Level 2: Process 1.0 Onboarding, Branch Admission and Recruitment",
        "Auto-Routing via Email and Student ID to Branch 01, Core Nomination, Transfer, and Club Joins",
    )
    e_mem = c.dfd_entity(24, 118, 156, 60, "New / Existing\nStudent Member")
    e_br = c.dfd_entity(24, 304, 156, 60, "Branch Account\n(ch_*)")
    e_clb = c.dfd_entity(840, 118, 156, 60, "Club / Team\n(clb_* / doi_*)")
    e_tc = c.dfd_entity(840, 304, 156, 60, "Organization Dept\n(tcxdh)")

    p11 = c.dfd_process(256, 110, 206, 70, "1.1", "EIU Email Parser and\nBranch 01 Auto-Route")
    p12 = c.dfd_process(256, 260, 206, 70, "1.2", "Branch Admission,\nCore and Transfer")
    p13 = c.dfd_process(548, 110, 206, 70, "1.3", "Club Recruitment and\nJoin Application")
    p14 = c.dfd_process(548, 260, 206, 70, "1.4", "TCXDH Roster Audit\nand Cohort Provision")

    d1 = c.dfd_store(238, 444, 240, 44, "D1", "Members and Accounts")
    d2 = c.dfd_store(538, 444, 250, 44, "D2", "Units, Rosters and Requests")

    c.arrow([e_mem.right(), p11.left()], "Signup / @eiu.edu.vn", "navy", src_id=e_mem.shape_id, dst_id=p11.shape_id)
    # Route Club Join Form above p11 cleanly in y=74 top corridor
    c.arrow([e_mem.top(), (e_mem.cx, 74), (p13.cx, 74), p13.top()], "Club Join Form", "blue", label_pos=(398, 74), src_id=e_mem.shape_id, dst_id=p13.shape_id)
    c.arrow([p11.bottom(), p12.top()], "Waiting Record", "navy", src_id=p11.shape_id, dst_id=p12.shape_id)
    c.arrow([e_br.right(), p12.left(12)], "Admit / Reject / Core", "gold", src_id=e_br.shape_id, dst_id=p12.shape_id)
    c.arrow([p12.right(), p14.left()], "Escalated Request", "crimson", src_id=p12.shape_id, dst_id=p14.shape_id)
    c.arrow([e_clb.left(), p13.right()], "Forward / Reject", "navy", src_id=e_clb.shape_id, dst_id=p13.shape_id)
    c.arrow([p13.bottom(), p14.top()], "Forwarded Join", "blue", src_id=p13.shape_id, dst_id=p14.shape_id)
    c.arrow([e_tc.left(), p14.right(12)], "Final Roster Decision", "green", src_id=e_tc.shape_id, dst_id=p14.shape_id)

    c.arrow([p12.bottom(), d1.top()], "Update Member", "slate", src_id=p12.shape_id, dst_id=d1.shape_id)
    c.arrow([p14.bottom(), d2.top()], "Update Membership", "slate", src_id=p14.shape_id, dst_id=d2.shape_id)

    c.save(os.path.join(out_dir, "D07.svg"), os.path.join(out_dir, "D07.png"))


def make_d08(out_dir: str) -> None:
    c = SvgCanvas(1020, 580)
    c.add_header(
        "Figure D08. DFD Level 2: Process 7.0 Facilities, Tickets and Consultations",
        "Daily Peak Concurrent Stock Validation, Room Overlap Check, and Standing Escalation",
    )
    e_req = c.dfd_entity(24, 118, 160, 62, "Requester Unit or\nSpecialized Dept")
    e_off = c.dfd_entity(836, 118, 160, 62, "HSV Office\n(vphsv)")
    e_ldr = c.dfd_entity(836, 304, 160, 62, "Standing Leadership\n(VC / President)")

    p71 = c.dfd_process(256, 84, 206, 72, "7.1", "Peak Daily Stock\nCheck and Asset Loan")
    p72 = c.dfd_process(256, 240, 206, 72, "7.2", "Room Schedule\nOverlap Validation")
    p73 = c.dfd_process(548, 110, 206, 72, "7.3", "Handover, Return and\nPhysical Stock Guard")
    p74 = c.dfd_process(548, 286, 206, 72, "7.4", "Standing Consultation\nand Chair Escalation")

    d8 = c.dfd_store(238, 444, 240, 44, "D8", "Assets, Loans and Rooms")
    d9 = c.dfd_store(538, 444, 244, 44, "D9", "Ticket Thread and History")

    c.arrow([e_req.right(-10), p71.left()], "Loan Qty + Dates", "navy", src_id=e_req.shape_id, dst_id=p71.shape_id)
    c.arrow([e_req.right(14), (212, e_req.cy + 14), (212, p72.cy), p72.left()], "Room + Time Range", "blue", label_pos=(208, 224), src_id=e_req.shape_id, dst_id=p72.shape_id)
    # Route Consultation Brief cleanly below p72 via y=354 corridor
    c.arrow([e_req.bottom(), (e_req.cx, 354), (504, 354), (504, p74.cy + 14), p74.left(14)], "Consultation Brief", "gold", label_pos=(330, 354), src_id=e_req.shape_id, dst_id=p74.shape_id)
    c.arrow([p71.right(), p73.left(-8)], "Approved Loan", "green", src_id=p71.shape_id, dst_id=p73.shape_id)
    c.arrow([e_off.left(), p73.right()], "Approve / Handover", "navy", src_id=e_off.shape_id, dst_id=p73.shape_id)
    # Route Approve Room cleanly via y=212 middle horizontal corridor between rows
    c.arrow([e_off.bottom(), (e_off.cx, 212), (496, 212), (496, p72.cy - 10), p72.right(-10)], "Approve Room", "blue", label_pos=(660, 212), src_id=e_off.shape_id, dst_id=p72.shape_id)
    c.arrow([e_ldr.left(), p74.right()], "Opinion / Escalate", "crimson", src_id=e_ldr.shape_id, dst_id=p74.shape_id)

    c.arrow([p72.bottom(), d8.top()], "Lock and Persist", "slate", src_id=p72.shape_id, dst_id=d8.shape_id)
    c.arrow([p74.bottom(), d9.top()], "Append History", "slate", src_id=p74.shape_id, dst_id=d9.shape_id)

    c.save(os.path.join(out_dir, "D08.svg"), os.path.join(out_dir, "D08.png"))


def _uc_link(
    c: SvgCanvas,
    actor_box,
    oval_box,
    side: str,
    color: str,
    bus_x: float | None = None,
    dy: float = 0.0,
) -> None:
    color_key_map = {NAVY: "navy", BLUE: "blue", GOLD: "gold", CRIMSON: "crimson", GREEN: "green", DEEP_NAVY: "navy"}
    ckey = color_key_map.get(color, "navy")
    p1 = actor_box.right(dy) if side == "left" else actor_box.left(dy)
    if bus_x is not None:
        p2 = oval_box.left() if side == "left" else oval_box.right()
        c.arrow([p1, (bus_x, p1[1]), (bus_x, p2[1]), p2], "", color_key=ckey, marker="none", stroke_width=1.4, src_id=actor_box.shape_id, dst_id=oval_box.shape_id)
    else:
        p2 = oval_box.perimeter_toward(p1[0], p1[1])
        c.line(p1[0], p1[1], p2[0], p2[1], color=color, src_id=actor_box.shape_id, dst_id=oval_box.shape_id)


def _uc_dep(c: SvgCanvas, src_oval, dst_oval, stereo: str, color_key: str) -> None:
    p1 = src_oval.perimeter_toward(dst_oval.cx, dst_oval.cy)
    p2 = dst_oval.perimeter_toward(src_oval.cx, src_oval.cy)
    c.arrow([p1, p2], stereo, color_key=color_key, dashed=True, marker="vee", src_id=src_oval.shape_id, dst_id=dst_oval.shape_id)


def make_d09(out_dir: str) -> None:
    c = SvgCanvas(1140, 640)
    c.add_header(
        "Figure D09. General UML 2.5 Use Case Diagram",
        "External Human Actors Outside System Boundary with UML 2.5 Associations and Inheritance",
    )
    c.system_boundary(218, 68, 704, 542, "HSV EIU E-Portal and E-Office System")

    a_vis = c.actor(102, 118, "Public Visitor")
    a_mem = c.actor(102, 290, "Student Member\n(@eiu.edu.vn)")
    a_unt = c.actor(102, 492, "Grassroots Unit\n(Branch / Club)")

    a_dep = c.actor(1038, 140, "Specialized Dept\n(VP/TG/PT/TCXDH)")
    a_vc = c.actor(1038, 336, "Vice-Chair\n(pcttt / pct_tbkt)")
    a_ct = c.actor(1038, 514, "President\n(ct)")

    # Actor Generalization strictly vertical outside text bounds
    c.arrow([a_mem.top(), a_vis.bottom()], "", "navy", marker="gen", src_id=a_mem.shape_id, dst_id=a_vis.shape_id)
    c.arrow([a_ct.top(), a_vc.bottom()], "", "navy", marker="gen", src_id=a_ct.shape_id, dst_id=a_vc.shape_id)

    ucs = [
        c.usecase(570, 120, 198, 28, "UC-01: Explore Public Portal,\nDocuments and Verify GCN / Card"),
        c.usecase(570, 190, 198, 28, "UC-02: Authenticate, Onboard\nand Manage Unit Membership"),
        c.usecase(570, 260, 198, 28, "UC-03: Manage Personal Wall,\nDigital Card and SV5T Notebook"),
        c.usecase(570, 330, 198, 28, "UC-04: Author, Delegate, Approve\nand Publish Content and Notices"),
        c.usecase(570, 400, 198, 28, "UC-05: Manage Events, QR Check-In,\nCertificates and Activity Register"),
        c.usecase(570, 470, 198, 28, "UC-06: Participate in and Grade\nMulti-Format Online Contests"),
        c.usecase(570, 540, 198, 28, "UC-07: Handle Facilities, Reports,\nCalendar, Tasks and Moderation"),
    ]

    _uc_link(c, a_vis, ucs[0], "left", NAVY, bus_x=254)
    for idx in (1, 2, 4, 5):
        _uc_link(c, a_mem, ucs[idx], "left", BLUE, bus_x=292)
    for idx in (1, 6):
        _uc_link(c, a_unt, ucs[idx], "left", GOLD, bus_x=330)

    for idx in (3, 4, 5, 6):
        _uc_link(c, a_dep, ucs[idx], "right", BLUE, bus_x=886)
    for idx in (3, 4, 6):
        _uc_link(c, a_vc, ucs[idx], "right", CRIMSON, bus_x=848)
    for idx in (3, 4, 6):
        _uc_link(c, a_ct, ucs[idx], "right", DEEP_NAVY, bus_x=810)

    c.save(os.path.join(out_dir, "D09.svg"), os.path.join(out_dir, "D09.png"))


def make_d10(out_dir: str) -> None:
    c = SvgCanvas(1120, 580)
    c.add_header("Figure D10. Detailed Use Case: Public E-Portal Discovery and Verification")
    c.system_boundary(214, 68, 868, 482, "Subsystem 1: Public E-Portal and Verification")
    a_vis = c.actor(102, 298, "Public Visitor")

    u1 = c.usecase(418, 130, 134, 28, "Browse Home, About\nand Unit Directory")
    u1b = c.usecase(874, 130, 140, 28, "Filter 25 Branches\nand 30 Clubs/Teams")
    u2 = c.usecase(418, 214, 134, 28, "Read Published News\nand Official Documents")
    u2b = c.usecase(874, 214, 140, 28, "Filter by Doc Type,\nField and Issuing Body")
    u3 = c.usecase(418, 298, 134, 28, "Explore Events and\n5-Criteria SV5T Grid")
    u3b = c.usecase(874, 298, 140, 28, "Compute Live Event\nStatus and Deadline Badge")
    u4 = c.usecase(418, 382, 134, 28, "Lookup and Verify\nIssued Certificate (GCN)")
    u4b = c.usecase(874, 382, 140, 28, "Normalize Decision No.\nand Preview Appendix 2")
    u5 = c.usecase(418, 466, 134, 28, "Verify Digital Card\nand Shared Member Link")
    u5b = c.usecase(874, 466, 140, 28, "Validate HMAC-SHA256\nSignature and Tier Rank")

    for u in (u1, u2, u3, u4, u5):
        _uc_link(c, a_vis, u, "left", NAVY, bus_x=246)

    _uc_dep(c, u1b, u1, "<<extend>>", "blue")
    _uc_dep(c, u2b, u2, "<<extend>>", "blue")
    _uc_dep(c, u3, u3b, "<<include>>", "green")
    _uc_dep(c, u4, u4b, "<<include>>", "green")
    _uc_dep(c, u5, u5b, "<<include>>", "green")

    c.save(os.path.join(out_dir, "D10.svg"), os.path.join(out_dir, "D10.png"))


def make_d11(out_dir: str) -> None:
    c = SvgCanvas(1160, 620)
    c.add_header("Figure D11. Detailed Use Case: Authentication, Onboarding and Unit Membership")
    c.system_boundary(212, 68, 736, 522, "Subsystem 2: Identity, Onboarding and Unit Membership")

    a_mem = c.actor(98, 175, "Student Member")
    a_oas = c.actor(98, 415, "Google Workspace\nOAuth 2.0")
    a_br = c.actor(1062, 145, "Branch Account\n(ch_*)")
    a_clb = c.actor(1062, 315, "Club Account\n(clb_* / doi_*)")
    a_tc = c.actor(1062, 485, "Organization Dept\n(tcxdh)")

    u_reg = c.usecase(408, 128, 128, 28, "Register @eiu.edu.vn\nand Validate 10-Digit MSSV")
    u_rt = c.usecase(752, 128, 124, 28, "Auto-Route Waiting\nRequest to Branch 01")
    u_log = c.usecase(408, 214, 128, 28, "Dual-Portal Login\nand Password Recovery")
    u_brw = c.usecase(752, 214, 124, 28, "Review Branch Admission\n(Admit / Propose Reject)")
    u_join = c.usecase(408, 310, 128, 28, "Apply to Join Club\n(Open / Direct Link)")
    u_clbr = c.usecase(752, 310, 124, 28, "Review Club Application\n(Forward / Reject)")
    u_core = c.usecase(752, 410, 124, 28, "Nominate Core Member\nor Propose Transfer")
    u_app = c.usecase(752, 505, 124, 28, "Approve Roster Changes,\nCohorts and Units")

    _uc_link(c, a_mem, u_reg, "left", NAVY, bus_x=236)
    _uc_link(c, a_mem, u_log, "left", NAVY, bus_x=236)
    _uc_link(c, a_mem, u_join, "left", NAVY, bus_x=236)
    _uc_link(c, a_oas, u_log, "left", GOLD, bus_x=256)

    _uc_link(c, a_br, u_brw, "right", BLUE, bus_x=900)
    _uc_link(c, a_br, u_core, "right", BLUE, bus_x=900)
    _uc_link(c, a_clb, u_clbr, "right", BLUE, bus_x=918)
    _uc_link(c, a_tc, u_brw, "right", CRIMSON, bus_x=932)
    _uc_link(c, a_tc, u_clbr, "right", CRIMSON, bus_x=932)
    _uc_link(c, a_tc, u_core, "right", CRIMSON, bus_x=932)
    _uc_link(c, a_tc, u_app, "right", CRIMSON, bus_x=932)

    _uc_dep(c, u_reg, u_rt, "<<include>>", "green")
    _uc_dep(c, u_join, u_clbr, "<<include>>", "green")
    _uc_dep(c, u_core, u_app, "<<include>>", "green")

    c.save(os.path.join(out_dir, "D11.svg"), os.path.join(out_dir, "D11.png"))


def make_d12(out_dir: str) -> None:
    c = SvgCanvas(1160, 620)
    c.add_header("Figure D12. Detailed Use Case: Student Member Portal and SV5T Notebook")
    c.system_boundary(212, 68, 736, 522, "Subsystem 3: Student Member Portal (/portal)")

    a_mem = c.actor(98, 310, "Student Member")
    a_tc = c.actor(1062, 195, "Organization Dept\n(tcxdh)")
    a_mod = c.actor(1062, 425, "Propaganda / President\n(tg_tgpt / ct)")

    u_prf = c.usecase(408, 126, 128, 27, "Edit Profile, Avatar\nand Self Achievements")
    u_pos = c.usecase(408, 206, 128, 27, "Claim Organizational\nPosition in Unit")
    u_verpos = c.usecase(752, 206, 124, 27, "Verify and Approve\nPosition Claim")
    u_crd = c.usecase(408, 286, 128, 27, "Generate and View Digital\nCard (HSV-<MSSV>)")
    u_sig = c.usecase(752, 286, 124, 27, "Sign HMAC-SHA256\nand Compute Rank Tier")
    u_wall = c.usecase(408, 366, 128, 27, "Publish Wall Posts,\nPin and Hide Comments")
    u_priv = c.usecase(752, 366, 124, 27, "Configure Privacy\nand Rotate Share Token")
    u_rep = c.usecase(408, 446, 128, 27, "Report Violation on\nShared Post / Comment")
    u_hid = c.usecase(752, 446, 124, 27, "Hide / Restore Reported\nContent with Audit")
    u_sv = c.usecase(408, 526, 128, 27, "Manage Private SV5T\n5-Criteria Evidence")

    for u in (u_prf, u_pos, u_crd, u_wall, u_rep, u_sv):
        _uc_link(c, a_mem, u, "left", NAVY, bus_x=244)

    _uc_link(c, a_tc, u_verpos, "right", BLUE, bus_x=912)
    _uc_link(c, a_mod, u_hid, "right", CRIMSON, bus_x=912)

    _uc_dep(c, u_pos, u_verpos, "<<include>>", "green")
    _uc_dep(c, u_crd, u_sig, "<<include>>", "green")
    _uc_dep(c, u_priv, u_wall, "<<extend>>", "blue")
    _uc_dep(c, u_rep, u_hid, "<<include>>", "green")

    c.save(os.path.join(out_dir, "D12.svg"), os.path.join(out_dir, "D12.png"))


def make_d13(out_dir: str) -> None:
    c = SvgCanvas(1160, 580)
    c.add_header("Figure D13. Detailed Use Case: Content Editorial, Delegation and Publishing")
    c.system_boundary(212, 68, 736, 482, "Subsystem 4: Editorial, Delegation and Publication")

    a_vp = c.actor(98, 150, "Office (vphsv)")
    a_tg = c.actor(98, 305, "Propaganda (tg_tgpt)")
    a_pt = c.actor(98, 455, "Movement (pt_tgpt)")
    a_ct = c.actor(1062, 195, "President (ct)")
    a_vc = c.actor(1062, 405, "Vice-Chair\n(pcttt / pct_tbkt)")

    u_doc = c.usecase(408, 128, 128, 27, "Register Internal and\nPublic Official Docs")
    u_edt = c.usecase(408, 224, 128, 27, "Edit News, Events and\nContests (WYSIWYG)")
    u_qb = c.usecase(408, 320, 128, 27, "Compose Quick Member\nBroadcasts")
    u_unp = c.usecase(408, 416, 128, 27, "Unpublish, Restore or\nErase Public News")

    u_del = c.usecase(752, 174, 124, 27, "Configure Vice-Chair\nArea Delegation")
    u_rev = c.usecase(752, 294, 124, 27, "Review, Approve, Return\nor Reject Submission")
    u_pub = c.usecase(752, 414, 124, 27, "Publish Approved Item\nto Public Portal")

    _uc_link(c, a_vp, u_doc, "left", NAVY, bus_x=232)
    _uc_link(c, a_vp, u_edt, "left", NAVY, bus_x=232)
    _uc_link(c, a_tg, u_edt, "left", BLUE, bus_x=248)
    _uc_link(c, a_tg, u_qb, "left", BLUE, bus_x=248)
    _uc_link(c, a_tg, u_unp, "left", BLUE, bus_x=248)
    _uc_link(c, a_pt, u_edt, "left", GREEN, bus_x=264)
    _uc_link(c, a_pt, u_unp, "left", GREEN, bus_x=264)

    _uc_link(c, a_ct, u_del, "right", CRIMSON, bus_x=904)
    _uc_link(c, a_ct, u_rev, "right", CRIMSON, bus_x=904)
    _uc_link(c, a_ct, u_pub, "right", CRIMSON, bus_x=904)
    _uc_link(c, a_vc, u_rev, "right", GOLD, bus_x=924)

    _uc_dep(c, u_edt, u_rev, "<<include>>", "green")
    _uc_dep(c, u_pub, u_rev, "<<include>>", "green")

    c.save(os.path.join(out_dir, "D13.svg"), os.path.join(out_dir, "D13.png"))


def make_d14(out_dir: str) -> None:
    c = SvgCanvas(1160, 620)
    c.add_header("Figure D14. Detailed Use Case: Events, QR Check-In, Certificates and Register")
    c.system_boundary(212, 68, 736, 522, "Subsystem 5: Events, QR Attendance and Certificates")

    a_mem = c.actor(98, 170, "Student Member")
    a_mov = c.actor(98, 415, "Movement Wing\n(pt_tgpt)")
    a_off = c.actor(1062, 220, "Office (vphsv)")
    a_ldr = c.actor(1062, 430, "President / Delegated\nVice-Chair")

    u_reg = c.usecase(408, 128, 128, 27, "Register, Waitlist or\nCancel Event Seat")
    u_scn = c.usecase(408, 214, 128, 27, "Scan Timed QR\nfor Attendance")
    u_qr = c.usecase(408, 314, 128, 27, "Open / Close QR\nand Award HSVPoint")
    u_dos = c.usecase(408, 414, 128, 27, "Submit Certificate\nDossier (Sorted MSSV)")
    u_act = c.usecase(408, 514, 128, 27, "Maintain Internal\nActivity Register (.xlsx)")

    u_sla = c.usecase(752, 260, 124, 27, "Office Format and\n7-Day SLA Review")
    u_dec = c.usecase(752, 420, 124, 27, "Approve Dossier and\nRecord Signed Decision")

    _uc_link(c, a_mem, u_reg, "left", NAVY, bus_x=236)
    _uc_link(c, a_mem, u_scn, "left", NAVY, bus_x=236)
    _uc_link(c, a_mov, u_qr, "left", BLUE, bus_x=254)
    _uc_link(c, a_mov, u_dos, "left", BLUE, bus_x=254)
    _uc_link(c, a_mov, u_act, "left", BLUE, bus_x=254)

    _uc_link(c, a_off, u_sla, "right", GOLD, bus_x=912)
    _uc_link(c, a_ldr, u_dec, "right", CRIMSON, bus_x=912)

    _uc_dep(c, u_dos, u_sla, "<<include>>", "green")
    _uc_dep(c, u_dec, u_sla, "<<include>>", "green")

    c.save(os.path.join(out_dir, "D14.svg"), os.path.join(out_dir, "D14.png"))


def make_d15(out_dir: str) -> None:
    c = SvgCanvas(1140, 540)
    c.add_header("Figure D15. Detailed Use Case: Online Contests and Hybrid Assessment")
    c.system_boundary(212, 68, 716, 444, "Subsystem 6: Online Contests and Assessment")

    a_mem = c.actor(98, 250, "Student Member")
    a_mov = c.actor(1042, 310, "Movement Wing\n(pt_tgpt)")

    u_st = c.usecase(402, 130, 128, 27, "Start Timed Contest\n(Single Active Tab)")
    u_as = c.usecase(742, 130, 124, 27, "Auto-Save Answers\nand Enforce Max Attempts")
    u_sb = c.usecase(402, 232, 128, 27, "Submit Attempt or\nAuto-Submit on Timeout")
    u_og = c.usecase(742, 232, 124, 27, "Auto-Grade Objective\nQuestions (Server API)")
    u_vw = c.usecase(402, 338, 128, 27, "View Score, Best Mark\nand Save Pass to SV5T")
    u_ess = c.usecase(742, 338, 124, 27, "Manually Grade Essay\nItems (0-100 Scale)")
    u_bld = c.usecase(742, 440, 124, 27, "Build 4-Type Contest\nand Validate Questions")

    _uc_link(c, a_mem, u_st, "left", NAVY, bus_x=244)
    _uc_link(c, a_mem, u_sb, "left", NAVY, bus_x=244)
    _uc_link(c, a_mem, u_vw, "left", NAVY, bus_x=244)

    _uc_link(c, a_mov, u_bld, "right", BLUE, bus_x=898)
    _uc_link(c, a_mov, u_ess, "right", BLUE, bus_x=898)

    _uc_dep(c, u_st, u_as, "<<include>>", "green")
    _uc_dep(c, u_sb, u_og, "<<include>>", "green")
    _uc_dep(c, u_ess, u_og, "<<extend>>", "blue")

    c.save(os.path.join(out_dir, "D15.svg"), os.path.join(out_dir, "D15.png"))


def make_d16(out_dir: str) -> None:
    c = SvgCanvas(1160, 620)
    c.add_header("Figure D16. Detailed Use Case: E-Office Operations, Facilities and Reporting")
    c.system_boundary(212, 68, 736, 522, "Subsystem 7: E-Office Tasks, Facilities and Reporting")

    a_unt = c.actor(98, 175, "Grassroots Unit\n(Branch / Club)")
    a_dep = c.actor(98, 415, "Specialized Dept\n(TG / PT / TCXDH)")
    a_off = c.actor(1062, 175, "Office (vphsv)")
    a_ldr = c.actor(1062, 415, "President / Vice-Chair")

    u_cal = c.usecase(408, 124, 128, 26, "Manage Work Calendar\nand 3-Col Kanban Tasks")
    u_tkt = c.usecase(408, 206, 128, 26, "Send Inter-Unit Ticket\nand Direct Unit Notice")
    u_fac = c.usecase(408, 290, 128, 26, "Request Asset Loan\nor Room Booking")
    u_facr = c.usecase(752, 290, 124, 26, "Review, Handover and\nReturn Facilities")
    u_con = c.usecase(408, 374, 128, 26, "Submit Standing\nConsultation Request")
    u_conr = c.usecase(752, 374, 124, 26, "Respond or Escalate\nto President")
    u_pubrep = c.usecase(408, 456, 128, 26, "Publish Report Request\nand Extend / Return")
    u_subrep = c.usecase(408, 534, 128, 26, "Submit Dynamic or\nAd-Hoc Unit Report")
    u_mon = c.usecase(752, 496, 124, 26, "Monitor 6-Level Notices\nand Clean Orphan Files")

    for u in (u_cal, u_tkt, u_fac, u_subrep):
        _uc_link(c, a_unt, u, "left", NAVY, bus_x=236)
    for u in (u_cal, u_tkt, u_fac, u_con, u_pubrep):
        _uc_link(c, a_dep, u, "left", BLUE, bus_x=254)

    _uc_link(c, a_off, u_facr, "right", GOLD, bus_x=912)
    _uc_link(c, a_ldr, u_conr, "right", CRIMSON, bus_x=912)
    _uc_link(c, a_ldr, u_mon, "right", CRIMSON, bus_x=912)

    _uc_dep(c, u_fac, u_facr, "<<include>>", "green")
    _uc_dep(c, u_con, u_conr, "<<include>>", "green")
    _uc_dep(c, u_subrep, u_pubrep, "<<extend>>", "blue")

    c.save(os.path.join(out_dir, "D16.svg"), os.path.join(out_dir, "D16.png"))


def build_all_part1(out_dir: str) -> list[str]:
    makers = [
        make_d01, make_d02, make_d03, make_d04, make_d05, make_d06, make_d07, make_d08,
        make_d09, make_d10, make_d11, make_d12, make_d13, make_d14, make_d15, make_d16,
    ]
    names = []
    for i, fn in enumerate(makers, 1):
        fn(out_dir)
        names.append(f"D{i:02d}")
    return names
