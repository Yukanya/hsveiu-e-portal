"""Generate D33-D48: Activity Diagrams (Part B), Sequence Diagrams, and Crow's Foot ERDs."""
from __future__ import annotations

import os
from diagram_primitives import (
    SvgCanvas, build_swimlane_activity, NAVY, DEEP_NAVY, BLUE, SKY, GOLD, AMBER_BG,
    AMBER_BORDER, GREEN, GREEN_BG, CRIMSON, CRIMSON_BG, SLATE, WHITE, esc,
)


def build_activities_part3(out_dir: str) -> list[str]:
    specs = [
        # D33
        (
            "D33",
            "Figure D33. Activity Diagram: Timed QR Attendance and HSVPoint Awarding",
            "QR Expiry Guard, Duplicate Prevention and Idempotent Single-Award Transaction",
            ["Movement Wing (pt_tgpt)", "Student Member", "Attendance and Points DB"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "op", "lane": 0, "row": 1, "label": "Open Timed QR Session\n(Generate Event Code and Expiry)"},
                {"id": "sc", "lane": 1, "row": 1, "label": "Scan QR via Camera\n(/portal?checkin=...)"},
                {"id": "d1", "lane": 2, "row": 2, "kind": "decision", "label": "Session Open and\nNot Expired?"},
                {"id": "ex", "lane": 1, "row": 2, "label": "Show Expired or Closed\nQR Error", "fill": CRIMSON_BG, "stroke": CRIMSON},
                {"id": "d2", "lane": 2, "row": 3, "kind": "decision", "label": "Registered and Not\nChecked In?"},
                {"id": "dp", "lane": 1, "row": 3, "label": "Block Duplicate or\nUnregistered Scan", "fill": AMBER_BG, "stroke": AMBER_BORDER},
                {"id": "mk", "lane": 2, "row": 4, "kind": "db", "label": "Set Registration = present and\nAward HSVPoint Once (TX)", "fill": GREEN_BG, "stroke": GREEN},
                {"id": "cl", "lane": 0, "row": 5, "label": "Close Session and Lock QR\n(Sorted by 10-Digit MSSV)"},
                {"id": "end", "lane": 0, "row": 6, "kind": "end"},
            ],
            [
                {"from": "s", "to": "op"},
                {"from": "op", "to": "sc"},
                {"from": "sc", "to": "d1"},
                {"from": "d1", "to": "ex", "label": "[Expired]", "color": "crimson"},
                {"from": "ex", "to": "end", "route": "loop_left"},
                {"from": "d1", "to": "d2", "label": "[Active]", "color": "green"},
                {"from": "d2", "to": "dp", "label": "[No]", "color": "gold"},
                {"from": "dp", "to": "end"},
                {"from": "d2", "to": "mk", "label": "[Yes]", "color": "green"},
                {"from": "mk", "to": "cl"},
                {"from": "cl", "to": "end"},
            ],
        ),
        # D34
        (
            "D34",
            "Figure D34. Activity Diagram: Multi-Stage Certificate Dossier Approval",
            "Movement Submission to Office SLA Review, VC/Chair Approval, and Decision Issuance",
            ["Movement (pt_tgpt)", "HSV Office (vphsv)", "Approver (VC / ct)"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "sub", "lane": 0, "row": 1, "label": "Seal Attendance (MSSV Sort)\nand Submit Dossier (expert->office)"},
                {"id": "of", "lane": 1, "row": 1, "label": "Review Appendix 1 Format\nand 7-Working-Day SLA"},
                {"id": "d1", "lane": 1, "row": 2, "kind": "decision", "label": "Office Approves\nor Returns?"},
                {"id": "ret", "lane": 0, "row": 2, "label": "Re-open QR if Needed and\nResubmit Updated Roster", "fill": AMBER_BG, "stroke": AMBER_BORDER},
                {"id": "ap", "lane": 2, "row": 3, "kind": "decision", "label": "Delegated VC / ct\nApproves Dossier?"},
                {"id": "dec", "lane": 2, "row": 4, "label": "President (ct) Records\nSigned Decision Number"},
                {"id": "iss", "lane": 1, "row": 5, "label": "Snapshot Issued GCN Codes\nand Publish to /tra-cuu-gcn", "fill": GREEN_BG, "stroke": GREEN},
                {"id": "end", "lane": 1, "row": 6, "kind": "end"},
            ],
            [
                {"from": "s", "to": "sub"},
                {"from": "sub", "to": "of"},
                {"from": "of", "to": "d1"},
                {"from": "d1", "to": "ret", "label": "[Return]", "color": "gold"},
                {"from": "ret", "to": "sub", "route": "loop_left"},
                {"from": "d1", "to": "ap", "label": "[Forward]", "color": "green"},
                {"from": "ap", "to": "ret", "label": "[Return]", "color": "crimson", "route": "loop_left"},
                {"from": "ap", "to": "dec", "label": "[Approve]", "color": "green"},
                {"from": "dec", "to": "iss"},
                {"from": "iss", "to": "end"},
            ],
        ),
        # D35
        (
            "D35",
            "Figure D35. Activity Diagram: Internal Activity Register and Excel Export",
            "Optimistic Concurrency Editing and Dual-Sheet .xlsx Workbook Generation",
            ["Movement / President", "Validation and Export Engine", "PostgreSQL Database"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "inp", "lane": 0, "row": 1, "label": "Enter Type, Scale, Dates, Budget,\n<=2 Metrics and HTTP Links"},
                {"id": "d1", "lane": 1, "row": 1, "kind": "decision", "label": "updatedAt Matches\nand Fields Valid?"},
                {"id": "err", "lane": 0, "row": 2, "label": "Display Field or Stale\nConflict Error", "fill": CRIMSON_BG, "stroke": CRIMSON},
                {"id": "sv", "lane": 2, "row": 2, "kind": "db", "label": "Save ActivityEntry with\nMonotonic updatedAt"},
                {"id": "flt", "lane": 0, "row": 3, "label": "Filter Register and Click\nExport .xlsx Workbook"},
                {"id": "exp", "lane": 1, "row": 4, "label": "Generate Dual-Sheet Excel\n(Activities and Code Legend)", "fill": GREEN_BG, "stroke": GREEN},
                {"id": "end", "lane": 0, "row": 5, "kind": "end"},
            ],
            [
                {"from": "s", "to": "inp"},
                {"from": "inp", "to": "d1"},
                {"from": "d1", "to": "err", "label": "[Invalid]", "color": "crimson"},
                {"from": "err", "to": "end", "route": "loop_left"},
                {"from": "d1", "to": "sv", "label": "[Valid]", "color": "green"},
                {"from": "sv", "to": "flt"},
                {"from": "flt", "to": "exp"},
                {"from": "exp", "to": "end"},
            ],
        ),
        # D36
        (
            "D36",
            "Figure D36. Activity Diagram: Timed Online Contest Attempt and Auto-Submit",
            "Active-Tab Guard, Incremental Answer Persistence and Forced-Close Recovery",
            ["Student Member", "Exam Runtime and Timer", "PostgreSQL Database"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "st", "lane": 0, "row": 1, "label": "Start Contest Attempt"},
                {"id": "d1", "lane": 1, "row": 1, "kind": "decision", "label": "Within Window and\nAttempts < Max?"},
                {"id": "blk", "lane": 0, "row": 2, "label": "Deny Start (Closed or\nMax Attempts Reached)", "fill": CRIMSON_BG, "stroke": CRIMSON},
                {"id": "crt", "lane": 2, "row": 2, "kind": "db", "label": "Create Attempt (ownerPage,\ndeadline, hsvPoints Snapshot)"},
                {"id": "ans", "lane": 0, "row": 3, "label": "Answer Questions ->\nAuto-Save per Selection"},
                {"id": "d2", "lane": 1, "row": 4, "kind": "decision", "label": "Manual Submit, Reload,\nor Timeout?"},
                {"id": "sub", "lane": 2, "row": 5, "kind": "db", "label": "Lock Attempt Once and\nRecord submittedAt", "fill": GREEN_BG, "stroke": GREEN},
                {"id": "end", "lane": 0, "row": 6, "kind": "end"},
            ],
            [
                {"from": "s", "to": "st"},
                {"from": "st", "to": "d1"},
                {"from": "d1", "to": "blk", "label": "[No]", "color": "crimson"},
                {"from": "blk", "to": "end", "route": "loop_left"},
                {"from": "d1", "to": "crt", "label": "[Yes]", "color": "green"},
                {"from": "crt", "to": "ans"},
                {"from": "ans", "to": "d2"},
                {"from": "d2", "to": "sub", "label": "[Finalize]", "color": "navy"},
                {"from": "sub", "to": "end"},
            ],
        ),
        # D37
        (
            "D37",
            "Figure D37. Activity Diagram: Hybrid Objective and Manual Essay Grading",
            "Equal-Weight Scoring Across 4 Question Types and Idempotent Point Award",
            ["Exam Grader / API", "Movement Wing (pt_tgpt)", "PostgreSQL and Member"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "obj", "lane": 0, "row": 1, "label": "Auto-Grade Single, Multiple\nand Boolean Questions"},
                {"id": "d1", "lane": 0, "row": 2, "kind": "decision", "label": "Contains Essay\nQuestions?"},
                {"id": "pnd", "lane": 1, "row": 2, "label": "Queue Pending Essays\nin Contest Grader"},
                {"id": "grd", "lane": 1, "row": 3, "label": "Score Each Essay (0-100)\nwith Equal Question Weight"},
                {"id": "fin", "lane": 0, "row": 4, "label": "Compute Final Score % and\nEvaluate >= passScore"},
                {"id": "d2", "lane": 2, "row": 4, "kind": "decision", "label": "Passed and Not\nYet Awarded?"},
                {"id": "awd", "lane": 2, "row": 5, "label": "Award HSVPoint Once and\nEnable SV5T Save", "fill": GREEN_BG, "stroke": GREEN},
                {"id": "end", "lane": 0, "row": 6, "kind": "end"},
            ],
            [
                {"from": "s", "to": "obj"},
                {"from": "obj", "to": "d1"},
                {"from": "d1", "to": "pnd", "label": "[Yes]", "color": "blue"},
                {"from": "d1", "to": "fin", "label": "[No]", "color": "green"},
                {"from": "pnd", "to": "grd"},
                {"from": "grd", "to": "fin"},
                {"from": "fin", "to": "d2"},
                {"from": "d2", "to": "awd", "label": "[Yes]", "color": "green"},
                {"from": "d2", "to": "end", "label": "[No]", "color": "slate", "route": "loop_right"},
                {"from": "awd", "to": "end"},
            ],
        ),
        # D38
        (
            "D38",
            "Figure D38. Activity Diagram: Asset Loan Concurrency and Handover Lifecycle",
            "Daily Peak Overlapping Quantity Validation and Physical Unreturned Stock Guard",
            ["Requester Unit", "Concurrency and Stock Guard", "HSV Office (vphsv)"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "req", "lane": 0, "row": 1, "label": "Select Asset, Qty and\nLoan/Return Date Range"},
                {"id": "pk", "lane": 1, "row": 1, "kind": "decision", "label": "Peak Daily Usage\n<= Inventory?"},
                {"id": "err", "lane": 0, "row": 2, "label": "Block Over-Allocation\nwith Remaining Max Qty", "fill": CRIMSON_BG, "stroke": CRIMSON},
                {"id": "crt", "lane": 1, "row": 2, "label": "Create Loan Ticket ->\nRoute to vphsv"},
                {"id": "ap", "lane": 2, "row": 3, "kind": "decision", "label": "Office Approves\nand Hands Over?"},
                {"id": "phy", "lane": 1, "row": 4, "kind": "decision", "label": "Physical Stock\nSufficient?"},
                {"id": "brw", "lane": 2, "row": 5, "label": "Set status = borrowed and\nLater Confirm Return (done)", "fill": GREEN_BG, "stroke": GREEN},
                {"id": "end", "lane": 0, "row": 6, "kind": "end"},
            ],
            [
                {"from": "s", "to": "req"},
                {"from": "req", "to": "pk"},
                {"from": "pk", "to": "err", "label": "[Exceeds]", "color": "crimson"},
                {"from": "err", "to": "end", "route": "loop_left"},
                {"from": "pk", "to": "crt", "label": "[OK]", "color": "green"},
                {"from": "crt", "to": "ap"},
                {"from": "ap", "to": "phy", "label": "[Handover]", "color": "blue"},
                {"from": "ap", "to": "end", "label": "[Reject]", "color": "crimson", "route": "loop_right"},
                {"from": "phy", "to": "brw", "label": "[Yes]", "color": "green"},
                {"from": "phy", "to": "end", "label": "[Short]", "color": "crimson"},
                {"from": "brw", "to": "end"},
            ],
        ),
        # D39
        (
            "D39",
            "Figure D39. Activity Diagram: Meeting Room Booking and Overlap Check",
            "Capacity Advisory and Overlapping Time-Window Conflict Detection for 4 EIU Rooms",
            ["Requester Unit", "Room Schedule Engine", "HSV Office (vphsv)"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "req", "lane": 0, "row": 1, "label": "Select Room, Start/End\nDatetime and Attendees"},
                {"id": "tm", "lane": 1, "row": 1, "kind": "decision", "label": "End > Start and\nValid Room?"},
                {"id": "ov", "lane": 1, "row": 2, "kind": "db", "label": "Detect Approved Overlapping\nRoom Bookings"},
                {"id": "rev", "lane": 2, "row": 3, "label": "Inspect Capacity vs.\nOverlapping Bookings"},
                {"id": "d2", "lane": 2, "row": 4, "kind": "decision", "label": "Approve, Return,\nor Reject?"},
                {"id": "ok", "lane": 1, "row": 5, "label": "Lock Room Slot (approved)\nand Notify Requester", "fill": GREEN_BG, "stroke": GREEN},
                {"id": "rj", "lane": 0, "row": 5, "label": "Return for Edit or\nMark Rejected", "fill": CRIMSON_BG, "stroke": CRIMSON},
                {"id": "end", "lane": 1, "row": 6, "kind": "end"},
            ],
            [
                {"from": "s", "to": "req"},
                {"from": "req", "to": "tm"},
                {"from": "tm", "to": "rj", "label": "[Invalid]", "color": "crimson", "route": "loop_left"},
                {"from": "tm", "to": "ov", "label": "[Valid]", "color": "green"},
                {"from": "ov", "to": "rev"},
                {"from": "rev", "to": "d2"},
                {"from": "d2", "to": "ok", "label": "[Approve]", "color": "green"},
                {"from": "d2", "to": "rj", "label": "[Return / Reject]", "color": "crimson"},
                {"from": "ok", "to": "end"},
                {"from": "rj", "to": "end"},
            ],
        ),
        # D40
        (
            "D40",
            "Figure D40. Activity Diagram: Standing Committee Consultation and Escalation",
            "Grant-Aware Reviewer Assignment, First-Responder Claim and Chair Escalation",
            ["Specialized Dept", "Delegated Vice-Chair(s)", "President (ct)"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "sub", "lane": 0, "row": 1, "label": "Submit Consultation Ticket\nfor Department Area"},
                {"id": "d1", "lane": 1, "row": 1, "kind": "decision", "label": "Area Has\nDelegated VC?"},
                {"id": "clm", "lane": 1, "row": 2, "label": "First Responder VC Claims\nTicket (assignedTo)"},
                {"id": "d2", "lane": 1, "row": 3, "kind": "decision", "label": "VC Responds or\nEscalate to ct?"},
                {"id": "ct", "lane": 2, "row": 3, "label": "President Reviews and\nProvides Opinion / Decision", "fill": AMBER_BG, "stroke": AMBER_BORDER},
                {"id": "fin", "lane": 0, "row": 4, "label": "Receive Final Consultation\nOutcome and Audit Trail", "fill": GREEN_BG, "stroke": GREEN},
                {"id": "end", "lane": 0, "row": 5, "kind": "end"},
            ],
            [
                {"from": "s", "to": "sub"},
                {"from": "sub", "to": "d1"},
                {"from": "d1", "to": "clm", "label": "[Yes]", "color": "blue"},
                {"from": "d1", "to": "ct", "label": "[None -> ct]", "color": "crimson", "route": "loop_right"},
                {"from": "clm", "to": "d2"},
                {"from": "d2", "to": "ct", "label": "[Escalate ct]", "color": "crimson"},
                {"from": "d2", "to": "fin", "label": "[VC Finalize]", "color": "green"},
                {"from": "ct", "to": "fin"},
                {"from": "fin", "to": "end"},
            ],
        ),
        # D41
        (
            "D41",
            "Figure D41. Activity Diagram: TCXDH Unit Provisioning and Safe Archival",
            "Auto-Generated Branch Accounts, MSSV Roster Linking and Dependency Archival Guard",
            ["TCXDH Dept (tcxdh)", "Organization Guard Service", "PostgreSQL Database"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "d1", "lane": 0, "row": 1, "kind": "decision", "label": "Cohort, Link MSSV,\nor Archive?"},
                {"id": "coh", "lane": 2, "row": 1, "kind": "db", "label": "Auto-Create 4 Branch 01\nUnits and ch_* Accounts"},
                {"id": "lk", "lane": 1, "row": 2, "label": "Exact 10-Digit MSSV Lookup\n(Reject Missing / Duplicate)"},
                {"id": "sv", "lane": 2, "row": 2, "kind": "db", "label": "Save Unit Membership and\nOfficial Role Reference"},
                {"id": "grd", "lane": 1, "row": 3, "kind": "decision", "label": "Zero Open Tickets\nand Room Slots?"},
                {"id": "blk", "lane": 0, "row": 4, "label": "Block Archival Until\nDependencies Resolve", "fill": CRIMSON_BG, "stroke": CRIMSON},
                {"id": "arc", "lane": 2, "row": 4, "kind": "db", "label": "Archive Unit and Lock Account\n(Keep Historical Audit)", "fill": AMBER_BG, "stroke": AMBER_BORDER},
                {"id": "end", "lane": 0, "row": 5, "kind": "end"},
            ],
            [
                {"from": "s", "to": "d1"},
                {"from": "d1", "to": "coh", "label": "[Cohort]", "color": "blue", "route": "loop_right"},
                {"from": "d1", "to": "lk", "label": "[Personnel]", "color": "navy"},
                {"from": "d1", "to": "grd", "label": "[Archive]", "color": "crimson"},
                {"from": "lk", "to": "sv"},
                {"from": "grd", "to": "blk", "label": "[Blocked]", "color": "crimson"},
                {"from": "grd", "to": "arc", "label": "[Clear]", "color": "green"},
                {"from": "coh", "to": "end", "route": "loop_right"},
                {"from": "sv", "to": "end", "route": "loop_right"},
                {"from": "blk", "to": "end"},
                {"from": "arc", "to": "end"},
            ],
        ),
        # D42
        (
            "D42",
            "Figure D42. Activity Diagram: Dynamic Report Request, Submission and Review",
            "6-Type Custom Schema Builder, Late-Flagged Versioning and Return-for-Revision",
            ["TCXDH Dept (tcxdh)", "Grassroots Unit", "PostgreSQL Database"],
            [
                {"id": "s", "lane": 0, "row": 0, "kind": "start"},
                {"id": "pub", "lane": 0, "row": 1, "label": "Build Report Request\n(6 Field Types, Target Units, Due)"},
                {"id": "sub", "lane": 1, "row": 1, "label": "Fill Form, Attach Files\nand Submit Report Version"},
                {"id": "db", "lane": 2, "row": 2, "kind": "db", "label": "Store Version Snapshot and\nCompute Late Flag vs. Due"},
                {"id": "d1", "lane": 0, "row": 3, "kind": "decision", "label": "TCXDH Approves\nor Returns?"},
                {"id": "ret", "lane": 1, "row": 3, "label": "Edit and Resubmit New\nReport Version", "fill": AMBER_BG, "stroke": AMBER_BORDER},
                {"id": "ap", "lane": 2, "row": 4, "kind": "db", "label": "Mark Report Approved and\nRetain All Versions", "fill": GREEN_BG, "stroke": GREEN},
                {"id": "end", "lane": 0, "row": 5, "kind": "end"},
            ],
            [
                {"from": "s", "to": "pub"},
                {"from": "pub", "to": "sub"},
                {"from": "sub", "to": "db"},
                {"from": "db", "to": "d1"},
                {"from": "d1", "to": "ret", "label": "[Return]", "color": "gold"},
                {"from": "ret", "to": "db"},
                {"from": "d1", "to": "ap", "label": "[Approve]", "color": "green"},
                {"from": "ap", "to": "end"},
            ],
        ),
    ]

    names = []
    for code, title, subtitle, lanes, nodes, edges in specs:
        c = build_swimlane_activity(title, subtitle, lanes, nodes, edges)
        c.save(os.path.join(out_dir, f"{code}.svg"), os.path.join(out_dir, f"{code}.png"))
        names.append(code)
    return names


def draw_sequence(
    c: SvgCanvas,
    lifelines: list[tuple[str, str]],
    messages: list[dict],
    height: int,
) -> None:
    pad_x = 120.0
    step = (c.width - 2.0 * pad_x) / (len(lifelines) - 1)
    xs = [pad_x + i * step for i in range(len(lifelines))]
    top_y = 68.0
    bot_y = height - 26.0

    for i, (title, sub) in enumerate(lifelines):
        x = xs[i]
        c.rect_box(x - 84, top_y, 168, 44, f"{title}\n{sub}", fill=NAVY, stroke=DEEP_NAVY, text_color=WHITE, font_size=9.5, bold=True, rx=4, shape_id=f"ll_{i}")
        c.line(x, top_y + 44, x, bot_y, color=SLATE, width=1.2, dashed=True, src_id=f"ll_{i}", dst_id=f"ll_bot_{i}")
        c.rect_box(x - 6, top_y + 54, 12, bot_y - top_y - 72, "", fill=SKY, stroke=BLUE, rx=2, stroke_width=1.0, record=False)

    y = top_y + 84.0
    for msg in messages:
        if msg.get("kind") == "alt":
            ay = y - 14.0
            ah = msg["h"]
            bx = pad_x - 86.0
            bw = c.width - 2.0 * (pad_x - 86.0)
            c.bg_items.append(
                f'<rect x="{bx:.1f}" y="{ay:.1f}" width="{bw:.1f}" height="{ah:.1f}" fill="#FAFBFD" stroke="{GOLD}" stroke-width="1.4" stroke-dasharray="5,3"/>'
            )
            c.bg_items.append(
                f'<rect x="{bx:.1f}" y="{ay:.1f}" width="42" height="18" fill="{GOLD}"/>'
            )
            c.fg_items.append(
                f'<text x="{bx + 21:.1f}" y="{ay + 13:.1f}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="9.5" font-weight="bold" fill="{WHITE}">{esc(msg["tag"])}</text>'
            )
            cond_x = xs[0] + 14.0
            cond_w = min(xs[1] - xs[0] - 28.0, len(msg["cond"]) * 5.2 + 12.0)
            c.fg_items.append(
                f'<rect x="{cond_x:.1f}" y="{ay + 2:.1f}" width="{cond_w:.1f}" height="15" rx="2" fill="{WHITE}"/>'
            )
            c.fg_items.append(
                f'<text x="{cond_x + 5:.1f}" y="{ay + 13:.1f}" font-family="Helvetica, Arial, sans-serif" font-size="9.0" font-weight="bold" fill="{DEEP_NAVY}">{esc(msg["cond"])}</text>'
            )
            y += 28.0
            continue
        sx = xs[msg["from"]]
        tx = xs[msg["to"]]
        dashed = msg.get("dashed", False)
        marker = "vee" if dashed else "arr"
        ckey = msg.get("color", "navy")
        if sx == tx:
            if msg["from"] == len(lifelines) - 1:
                pts = [(sx - 6, y), (sx - 50, y), (sx - 50, y + 20), (sx - 6, y + 20)]
                c.arrow(pts, msg["label"], color_key=ckey, dashed=dashed, marker=marker, label_pos=(sx - 150, y + 10))
            else:
                pts = [(sx + 6, y), (sx + 50, y), (sx + 50, y + 20), (sx + 6, y + 20)]
                c.arrow(pts, msg["label"], color_key=ckey, dashed=dashed, marker=marker, label_pos=(sx + 150, y + 10))
            y += 58.0
        else:
            offset_s = 6.0 if tx > sx else -6.0
            offset_t = -6.0 if tx > sx else 6.0
            c.arrow([(sx + offset_s, y), (tx + offset_t, y)], msg["label"], color_key=ckey, dashed=dashed, marker=marker, label_pos=((sx + tx) / 2.0, y - 14.0))
            y += 40.0


def build_sequences(out_dir: str) -> list[str]:
    # D43
    c43 = SvgCanvas(1060, 580)
    c43.add_header(
        "Figure D43. Sequence Diagram: HMAC-SHA256 Digital Member Card Issuance and Verification",
        "Stateless Base64URL Payload and Constant-Time Signature Check (/api/member-card and /the-hoi-vien/[token])",
    )
    draw_sequence(
        c43,
        [("Student Member", "(Browser /portal)"), ("Next.js API", "(/api/member-card)"), ("PostgreSQL", "(Memberships and Points)"), ("Crypto Verifier", "(/the-hoi-vien/[tok])")],
        [
            {"from": 0, "to": 1, "label": "1. POST /api/member-card (memberId)"},
            {"from": 1, "to": 2, "label": "2. Fetch Active Branch and Lifetime Points"},
            {"from": 2, "to": 1, "label": "3. branch + 10-digit MSSV + pointSum", "dashed": True, "color": "blue"},
            {"kind": "alt", "tag": "alt", "cond": "[1 Active Branch and Valid 10-Digit MSSV]", "h": 124},
            {"from": 1, "to": 1, "label": "4. Compute Tier Rank and Sign HMAC-SHA256", "color": "green"},
            {"from": 1, "to": 0, "label": "5. Return Signed QR URL (HSV-<MSSV>)", "dashed": True, "color": "green"},
            {"from": 0, "to": 3, "label": "6. Verifier Scans QR -> GET /the-hoi-vien/[tok]"},
            {"from": 3, "to": 3, "label": "7. Recompute HMAC + timingSafeEqual()", "color": "crimson"},
            {"from": 3, "to": 0, "label": "8. Render Verified Card Snapshot", "dashed": True, "color": "green"},
        ],
        580,
    )
    c43.save(os.path.join(out_dir, "D43.svg"), os.path.join(out_dir, "D43.png"))

    # D44
    c44 = SvgCanvas(1060, 595)
    c44.add_header(
        "Figure D44. Sequence Diagram: Event QR Check-In and Transactional HSVPoint Award",
        "Time-Bounded QR Validation, Duplicate Guard and Idempotent Point Ledger Insert",
    )
    draw_sequence(
        c44,
        [("Movement Wing", "(pt_tgpt)"), ("Student Member", "(/portal?checkin=...)"), ("Check-In API", "(Next.js Server)"), ("PostgreSQL TX", "(Checkins / Awards)")],
        [
            {"from": 0, "to": 2, "label": "1. Open Timed QR Session (code + expiresAt)"},
            {"from": 2, "to": 3, "label": "2. Persist Open Check-In Session"},
            {"from": 1, "to": 2, "label": "3. Submit Scanned QR Token + Member Session"},
            {"from": 2, "to": 3, "label": "4. BEGIN TX: Lock Session and Registration Row"},
            {"kind": "alt", "tag": "alt", "cond": "[Open, Unexpired, Registered, Not Present]", "h": 176},
            {"from": 3, "to": 3, "label": "5. Update status = 'present'", "color": "green"},
            {"from": 3, "to": 3, "label": "6. INSERT pointAwards ON CONFLICT DO NOTHING", "color": "green"},
            {"from": 3, "to": 2, "label": "7. COMMIT TX (Present + Awarded Points)", "dashed": True, "color": "green"},
            {"from": 2, "to": 1, "label": "8. Show Attendance Confirmed + New HSVPoint", "dashed": True, "color": "blue"},
        ],
        595,
    )
    c44.save(os.path.join(out_dir, "D44.svg"), os.path.join(out_dir, "D44.png"))

    # D45
    c45 = SvgCanvas(1060, 575)
    c45.add_header(
        "Figure D45. Sequence Diagram: Contest Exam Execution and Hybrid Server Grading",
        "Answer Auto-Save, Server Objective Grading (/api/contests/grade) and Manual Essay Scoring",
    )
    draw_sequence(
        c45,
        [("Student Member", "(/portal / /cuoc-thi)"), ("Exam Service", "(Next.js App)"), ("Grading API", "(/api/contests/grade)"), ("Movement Wing", "(pt_tgpt Grader)")],
        [
            {"from": 0, "to": 1, "label": "1. Start Contest -> Check Attempts and Snapshot"},
            {"from": 1, "to": 0, "label": "2. Return Question Order and Deadline", "dashed": True, "color": "blue"},
            {"from": 0, "to": 1, "label": "3. Save Answer Selection (Incremental Auto-Save)"},
            {"from": 0, "to": 1, "label": "4. Submit Attempt (or Auto-Submit on Timeout)"},
            {"from": 1, "to": 2, "label": "5. POST /api/contests/grade (Objective Key Check)"},
            {"from": 2, "to": 1, "label": "6. Return Objective Score and Explanations", "dashed": True, "color": "green"},
            {"kind": "alt", "tag": "opt", "cond": "[Attempt Contains Essay Items]", "h": 116},
            {"from": 3, "to": 1, "label": "7. Submit Manual Essay Scores (0-100 / Question)", "color": "gold"},
            {"from": 1, "to": 0, "label": "8. Publish Final Score, Pass Flag and Point Award", "dashed": True, "color": "green"},
        ],
        575,
    )
    c45.save(os.path.join(out_dir, "D45.svg"), os.path.join(out_dir, "D45.png"))
    return ["D43", "D44", "D45"]


def build_erds(out_dir: str) -> list[str]:
    # D46: ERD Part 1 — Identity, Units, Memberships, Social and SV5T (All 11 boxes connected)
    c46 = SvgCanvas(1170, 740)
    c46.add_header(
        "Figure D46. Entity-Relationship Diagram (Part 1): Identity, Units, Social and SV5T",
        "Normalized Relational Schema (3NF) with Crow's Foot Primary and Foreign Key Cardinalities",
    )
    t_mem = c46.erd_table(46, 74, 252, "members", [
        ("PK", "id", "uuid"),
        ("UQ", "email", "varchar(255)"),
        ("UQ", "student_id", "char(10)"),
        ("", "full_name", "varchar(160)"),
        ("", "cohort / faculty", "smallint / enum"),
        ("", "password_hash", "text"),
    ], NAVY)
    t_prof = c46.erd_table(46, 260, 252, "member_profiles", [
        ("PK/FK", "member_id", "uuid -> members"),
        ("", "avatar / cover_url", "text"),
        ("", "bio / interests", "text"),
        ("", "achievements", "jsonb"),
        ("UQ", "share_token", "uuid NULL"),
        ("", "shared_fields", "text[]"),
    ], BLUE)
    t_evid = c46.erd_table(46, 444, 252, "private_evidences", [
        ("PK", "id", "uuid"),
        ("FK", "member_id", "uuid -> members"),
        ("", "academic_year", "smallint"),
        ("", "sv5t_criterion", "enum(5)"),
        ("", "title / note / files", "text / jsonb"),
        ("UQ", "result_id", "uuid NULL"),
    ], GREEN)

    t_unit = c46.erd_table(436, 74, 252, "units", [
        ("PK", "id", "uuid"),
        ("UQ", "code", "varchar(32)"),
        ("", "name", "varchar(160)"),
        ("", "kind / sub_type", "enum"),
        ("", "cohort / faculty", "smallint / enum"),
        ("", "archived", "boolean"),
    ], NAVY)
    t_mship = c46.erd_table(436, 260, 252, "memberships", [
        ("PK", "id", "uuid"),
        ("FK", "member_id", "uuid -> members"),
        ("FK", "unit_id", "uuid -> units"),
        ("", "role_title", "varchar(80)"),
        ("", "member_group", "enum(board|core|reg)"),
        ("", "reference_doc", "varchar(64)"),
    ], BLUE)
    t_req = c46.erd_table(436, 444, 252, "unit_requests and applications", [
        ("PK", "id", "uuid"),
        ("FK", "unit_id", "uuid -> units"),
        ("FK", "member_id", "uuid -> members"),
        ("", "request_kind", "enum(adm|core|join|rm)"),
        ("", "status", "enum(wait|rev|app|rej)"),
        ("", "history", "jsonb"),
    ], GOLD)
    t_pos = c46.erd_table(436, 608, 252, "member_positions", [
        ("PK", "id", "uuid"),
        ("FK", "member_id", "uuid"),
        ("FK", "unit_id", "uuid"),
        ("", "role / status", "text / enum"),
    ], SLATE)

    t_off = c46.erd_table(826, 74, 252, "office_accounts and grants", [
        ("PK", "id", "varchar(32)"),
        ("FK", "unit_id", "uuid NULL -> units"),
        ("", "display_name / area", "text / enum"),
        ("", "delegated_areas", "area[] (ct->VC)"),
    ], CRIMSON)
    t_wall = c46.erd_table(826, 260, 252, "wall_posts and comments", [
        ("PK", "id", "uuid"),
        ("FK", "author_id", "uuid -> members"),
        ("", "text / images / shared", "text / jsonb / bool"),
        ("", "pinned / hidden", "boolean"),
        ("", "likes / comments", "jsonb / child_table"),
    ], BLUE)
    t_rep = c46.erd_table(826, 444, 252, "violation_reports", [
        ("PK", "id", "uuid"),
        ("FK", "reporter_id", "uuid -> members"),
        ("FK", "post_id / comment_id", "uuid"),
        ("", "reason / snapshot", "text / jsonb"),
        ("", "history", "jsonb"),
    ], CRIMSON)
    t_msg = c46.erd_table(826, 608, 252, "member_messages", [
        ("PK", "id", "uuid"),
        ("FK", "sender_account", "varchar(32)"),
        ("", "member_ids / status", "uuid[] / enum"),
        ("", "reviewed_by / reason", "varchar / text"),
    ], GOLD)

    # Exact guttered Crow's Foot links with staggered label pills
    c46.crows_foot_link(t_mem, "bottom", 0, t_prof, "top", 0, "1", "1", "blue")
    c46.crows_foot_link(
        t_mem, "left", 0, t_evid, "left", 0, "1", "0..*", "green",
        via_pts=[(20, t_mem.cy), (20, t_evid.cy)], label_pos=(20, 412),
    )
    c46.crows_foot_link(
        t_mem, "right", 0, t_mship, "left", -16, "1", "0..*", "navy",
        via_pts=[(366, t_mem.cy), (366, t_mship.cy - 16)], label_pos=(366, 206),
    )
    c46.crows_foot_link(
        t_mem, "right", 34, t_wall, "left", -20, "1", "0..*", "blue",
        via_pts=[(342, t_mem.cy + 34), (342, 232), (766, 232), (766, t_wall.cy - 20)],
        label_pos=(656, 232),
    )
    c46.crows_foot_link(
        t_mem, "right", -28, t_pos, "left", 0, "1", "0..*", "slate",
        via_pts=[(318, t_mem.cy - 28), (318, t_pos.cy)], label_pos=(318, 540),
    )
    c46.crows_foot_link(t_unit, "bottom", 0, t_mship, "top", 0, "1", "0..*", "navy", label_pos=(562, 224))
    c46.crows_foot_link(
        t_unit, "left", 0, t_req, "left", 0, "1", "0..*", "gold",
        via_pts=[(392, t_unit.cy), (392, t_req.cy)], label_pos=(392, 412),
    )
    c46.crows_foot_link(
        t_unit, "right", 28, t_pos, "right", 0, "1", "0..*", "slate",
        via_pts=[(736, t_unit.cy + 28), (736, t_pos.cy)], label_pos=(736, 424),
    )
    c46.crows_foot_link(t_unit, "right", -12, t_off, "left", -12, "0..1", "0..1", "crimson")
    c46.crows_foot_link(t_wall, "bottom", 0, t_rep, "top", 0, "1", "0..*", "crimson")
    c46.crows_foot_link(
        t_off, "right", 0, t_msg, "right", 0, "1", "0..*", "gold",
        via_pts=[(1126, t_off.cy), (1126, t_msg.cy)], label_pos=(1126, 360),
    )

    c46.save(os.path.join(out_dir, "D46.svg"), os.path.join(out_dir, "D46.png"))

    # D47: ERD Part 2 — Content, Events, Contests and Certificates (All 10 tables connected)
    c47 = SvgCanvas(1170, 740)
    c47.add_header(
        "Figure D47. Entity-Relationship Diagram (Part 2): Content, Events, Contests and Certificates",
        "Normalized Relational Schema (3NF): Engagement, Assessment and Certificate Issuance Tables",
    )
    t_cnt = c47.erd_table(46, 82, 252, "contents (polymorphic)", [
        ("PK", "id", "uuid"),
        ("", "kind", "enum(doc|news|ev|cnt)"),
        ("", "title / status / vis", "text / enum / enum"),
        ("", "hsv_points / deadline", "int / timestamptz"),
        ("", "doc_num / issuing_body", "varchar / text"),
        ("", "volunteer_days / sv5t", "numeric / enum"),
        ("", "blocks / html / history", "jsonb / text"),
    ], NAVY)
    t_pub = c47.erd_table(46, 304, 252, "publication_controls", [
        ("PK/FK", "content_id", "uuid -> contents"),
        ("", "is_withdrawn", "boolean"),
        ("", "permanently_erased", "boolean"),
        ("", "publication_history", "jsonb"),
    ], SLATE)
    t_pts = c47.erd_table(46, 466, 252, "point_awards", [
        ("PK", "id", "uuid"),
        ("FK+UQ", "member_id", "uuid -> members"),
        ("FK+UQ", "content_id", "uuid -> contents"),
        ("", "points / awarded_at", "int / timestamptz"),
    ], GREEN)

    t_reg = c47.erd_table(436, 82, 252, "event_registrations", [
        ("PK", "id", "uuid"),
        ("FK+UQ", "event_id", "uuid -> contents"),
        ("FK+UQ", "member_id", "uuid -> members"),
        ("", "status", "enum(reg|wait|present)"),
        ("", "registered_at", "timestamptz"),
    ], BLUE)
    t_qr = c47.erd_table(436, 236, 252, "event_checkin_sessions", [
        ("PK/FK", "event_id", "uuid -> contents"),
        ("", "qr_code", "varchar(128)"),
        ("", "expires_at", "bigint"),
        ("", "closed", "boolean"),
    ], GOLD)
    t_dos = c47.erd_table(436, 384, 252, "certificate_dossiers", [
        ("PK", "id", "uuid"),
        ("", "kind", "enum(cert|sv5t|award)"),
        ("FK", "event_id / unit_id", "uuid"),
        ("", "status", "enum(base..issued)"),
        ("", "decision_number", "varchar(32)"),
        ("", "history", "jsonb"),
    ], CRIMSON)
    t_gcn = c47.erd_table(436, 560, 252, "issued_certificates", [
        ("PK", "id", "uuid"),
        ("FK", "dossier_id / member_id", "uuid"),
        ("UQ", "cert_code", "varchar(32)"),
        ("", "serial_no / student_id", "int / char(10)"),
        ("", "multiplier / vol_days", "smallint / numeric"),
    ], NAVY)

    t_qst = c47.erd_table(826, 82, 252, "contest_questions", [
        ("PK", "id", "uuid"),
        ("FK", "contest_id", "uuid -> contents"),
        ("", "question_type", "enum(4 types)"),
        ("", "prompt / options", "text / jsonb"),
        ("", "correct_indexes", "int[]"),
        ("", "essay_guideline", "text"),
    ], BLUE)
    t_att = c47.erd_table(826, 274, 252, "contest_attempts", [
        ("PK", "id", "uuid"),
        ("FK", "contest_id / member_id", "uuid"),
        ("", "question_ids / answers", "uuid[] / jsonb"),
        ("", "started_at / deadline", "timestamptz"),
        ("", "essay_scores / score", "jsonb / numeric"),
        ("", "passed / hsv_points", "bool / int"),
    ], GREEN)
    t_bst = c47.erd_table(826, 474, 252, "contest_best_results", [
        ("PK", "id", "uuid"),
        ("FK+UQ", "contest_id / member_id", "uuid"),
        ("", "best_score / ever_passed", "numeric / bool"),
        ("", "latest_answers", "jsonb"),
    ], GOLD)

    c47.crows_foot_link(t_cnt, "bottom", 0, t_pub, "top", 0, "1", "0..1", "slate")
    c47.crows_foot_link(
        t_cnt, "left", 0, t_pts, "left", 0, "1", "0..*", "green",
        via_pts=[(20, t_cnt.cy), (20, t_pts.cy)], label_pos=(20, 444),
    )
    c47.crows_foot_link(t_cnt, "right", -24, t_reg, "left", 0, "1", "0..*", "blue")
    c47.crows_foot_link(
        t_cnt, "right", 14, t_qr, "left", 0, "1", "0..1", "gold",
        via_pts=[(366, t_cnt.cy + 14), (366, t_qr.cy)], label_pos=(366, 224),
    )
    c47.crows_foot_link(
        t_cnt, "right", 44, t_dos, "left", 0, "1", "0..*", "crimson",
        via_pts=[(340, t_cnt.cy + 44), (340, t_dos.cy)], label_pos=(340, 344),
    )
    c47.crows_foot_link(t_dos, "bottom", 0, t_gcn, "top", 0, "1", "1..*", "navy")
    c47.crows_foot_link(
        t_cnt, "top", 0, t_qst, "top", 0, "1", "1..*", "blue",
        via_pts=[(t_cnt.cx, 62), (t_qst.cx, 62)], label_pos=(560, 62),
    )
    c47.crows_foot_link(t_qst, "bottom", 0, t_att, "top", 0, "1", "0..*", "green")
    c47.crows_foot_link(t_att, "bottom", 0, t_bst, "top", 0, "1..*", "0..1", "gold")

    c47.save(os.path.join(out_dir, "D47.svg"), os.path.join(out_dir, "D47.png"))

    # D48: ERD Part 3 — Operations, Facilities, Reporting and Audit (All 9 tables connected)
    c48 = SvgCanvas(1170, 720)
    c48.add_header(
        "Figure D48. Entity-Relationship Diagram (Part 3): Operations, Facilities, Reports and Audit",
        "Normalized Relational Schema (3NF): E-Office Coordination, Inventory and Audit Tables",
    )
    t_tkt = c48.erd_table(46, 78, 252, "tickets", [
        ("PK", "id", "uuid"),
        ("", "kind", "enum(10 kinds)"),
        ("FK", "owner_account", "varchar(32)"),
        ("FK", "target_account", "varchar(32)"),
        ("FK", "asset_id / unit_id", "uuid NULL"),
        ("", "room_code / start / end", "varchar / ts"),
        ("", "status / consultation", "enum / jsonb"),
        ("", "history", "jsonb"),
    ], NAVY)
    t_ast = c48.erd_table(46, 304, 252, "assets", [
        ("PK", "id", "uuid"),
        ("UQ", "code", "varchar(32)"),
        ("", "name", "varchar(160)"),
        ("", "total_quantity", "int >= 0"),
    ], GOLD)
    t_rm = c48.erd_table(46, 476, 252, "meeting_rooms", [
        ("PK", "code", "varchar(16)"),
        ("", "name", "varchar(120)"),
        ("", "capacity", "int"),
    ], SLATE)

    t_tsk = c48.erd_table(436, 78, 252, "tasks and appointments", [
        ("PK", "id", "uuid"),
        ("FK", "owner_account", "varchar(32)"),
        ("", "title / description", "text"),
        ("", "due_date / status", "date / enum"),
        ("", "category / scope", "enum / own|all"),
        ("", "attachments / history", "jsonb"),
    ], BLUE)
    t_rreq = c48.erd_table(436, 276, 252, "report_requests", [
        ("PK", "id", "uuid"),
        ("", "title / description", "text"),
        ("", "deadline", "timestamptz"),
        ("", "target_unit_ids", "uuid[]"),
        ("", "questions_schema", "jsonb (6 kinds)"),
        ("", "history", "jsonb"),
    ], CRIMSON)
    t_srep = c48.erd_table(436, 476, 252, "submitted_reports", [
        ("PK", "id", "uuid"),
        ("FK+UQ", "request_id", "uuid NULL"),
        ("FK+UQ", "unit_id", "uuid -> units"),
        ("", "status", "enum(sub|ret|app)"),
        ("", "versions / history", "jsonb"),
    ], GREEN)

    t_reg = c48.erd_table(826, 78, 252, "activity_register", [
        ("PK", "id", "uuid"),
        ("", "type_code / scale_code", "smallint"),
        ("", "title / organizer", "text"),
        ("", "start_date / end_date", "date"),
        ("", "participants / budget", "int / bigint"),
        ("", "metrics (<=2) / links", "jsonb"),
        ("", "updated_at", "timestamptz"),
    ], NAVY)
    t_brd = c48.erd_table(826, 290, 252, "broadcasts and member_reads", [
        ("PK", "id", "uuid"),
        ("FK", "sender_account", "varchar(32)"),
        ("", "priority / target_units", "enum / uuid[]"),
        ("", "read_notice_ids", "text[]"),
    ], BLUE)
    t_aud = c48.erd_table(826, 476, 252, "attachments and audit_logs", [
        ("PK", "id", "uuid"),
        ("", "storage_key / mime", "text / varchar"),
        ("", "byte_size / owner", "bigint / varchar"),
        ("", "actor / action / at", "varchar / text / ts"),
    ], GOLD)

    c48.crows_foot_link(t_ast, "top", 0, t_tkt, "bottom", 0, "0..1", "0..*", "gold")
    c48.crows_foot_link(
        t_rm, "left", 0, t_tkt, "left", 0, "0..1", "0..*", "slate",
        via_pts=[(20, t_rm.cy), (20, t_tkt.cy)], label_pos=(26, 444),
    )
    c48.crows_foot_link(
        t_tkt, "right", 52, t_aud, "left", -24, "1", "0..*", "navy",
        via_pts=[(366, t_tkt.cy + 52), (366, 256), (756, 256), (756, t_aud.cy - 24)],
        label_pos=(562, 256),
    )
    c48.crows_foot_link(
        t_tsk, "right", 0, t_aud, "left", 20, "1", "0..*", "blue",
        via_pts=[(732, t_tsk.cy), (732, t_aud.cy + 20)], label_pos=(732, 344),
    )
    c48.crows_foot_link(t_rreq, "bottom", 0, t_srep, "top", 0, "1", "0..*", "crimson")
    c48.crows_foot_link(t_srep, "right", 0, t_aud, "left", 0, "1", "0..*", "green")
    c48.crows_foot_link(t_brd, "bottom", 0, t_aud, "top", 0, "1", "0..*", "blue")
    c48.crows_foot_link(
        t_reg, "right", 0, t_aud, "right", 0, "1", "0..*", "navy",
        via_pts=[(1126, t_reg.cy), (1126, t_aud.cy)], label_pos=(1126, 360),
    )

    c48.save(os.path.join(out_dir, "D48.svg"), os.path.join(out_dir, "D48.png"))
    return ["D46", "D47", "D48"]


def build_all_part3(out_dir: str) -> list[str]:
    return build_activities_part3(out_dir) + build_sequences(out_dir) + build_erds(out_dir)
