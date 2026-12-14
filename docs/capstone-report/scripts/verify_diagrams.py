"""Strict automated geometric & text verification across all 48 diagrams (D01-D48)."""
from __future__ import annotations

import json
import math
import os
import re
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from diagram_primitives import segment_hits_bbox

DIAG_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "diagrams"))

FORBIDDEN_TEXT_PATTERNS = [
    (r"&amp;", "ampersand (&)"),
    (r"—", "em-dash (—)"),
    (r"\bQĐ\b", "QĐ code"),
    (r"\bTB\b", "TB code"),
    (r"\bDecision\s+(?:23|24|28|41)\b", "Decision number"),
    (r"\bNotice\s+04\b", "Notice number"),
]


def _rect_perimeter_dist(px: float, py: float, bbox: list[float]) -> float:
    x1, y1, x2, y2 = bbox
    dx = max(x1 - px, 0.0, px - x2)
    dy = max(y1 - py, 0.0, py - y2)
    if dx == 0.0 and dy == 0.0:
        return min(px - x1, x2 - px, py - y1, y2 - py)
    return math.hypot(dx, dy)


def point_to_shape_dist(px: float, py: float, shape: dict) -> float:
    kind = shape["kind"]
    if kind == "usecase" and "rx" in shape:
        cx, cy, rx, ry = shape["cx"], shape["cy"], shape["rx"], shape["ry"]
        val = math.hypot((px - cx) / rx, (py - cy) / ry)
        return abs(val - 1.0) * min(rx, ry)
    if kind == "actor" and "fig_bbox" in shape:
        return min(
            _rect_perimeter_dist(px, py, shape["fig_bbox"]),
            _rect_perimeter_dist(px, py, shape["bbox"]),
        )
    return _rect_perimeter_dist(px, py, shape["bbox"])


def bboxes_overlap(b1: list[float], b2: list[float], tol: float = -1.0) -> bool:
    return not (
        b1[2] + tol <= b2[0]
        or b2[2] + tol <= b1[0]
        or b1[3] + tol <= b2[1]
        or b2[3] + tol <= b1[1]
    )


def verify_one(code: str) -> list[str]:
    errs: list[str] = []
    svg_path = os.path.join(DIAG_DIR, f"{code}.svg")
    meta_path = os.path.join(DIAG_DIR, f"{code}.meta.json")
    if not os.path.exists(svg_path) or not os.path.exists(meta_path):
        return [f"{code}: missing SVG or meta JSON"]

    svg_txt = open(svg_path, encoding="utf-8").read()
    for pat, desc in FORBIDDEN_TEXT_PATTERNS:
        m = re.search(pat, svg_txt)
        if m:
            errs.append(f"{code}: forbidden {desc} near '{svg_txt[max(0, m.start()-15):m.end()+15]}'")

    meta = json.load(open(meta_path, encoding="utf-8"))
    w, h = meta["width"], meta["height"]
    shapes = meta["shapes"]
    edges = meta["edges"]
    by_id = {s["id"]: s for s in shapes}

    # 1. Text overflow & canvas bounds
    for s in shapes:
        if s["text_overflow"]:
            errs.append(f"{code}: text overflow in {s['kind']} '{s['id']}' label={s['label']!r}")
        x1, y1, x2, y2 = s["bbox"]
        if x1 < 4 or x2 > w - 4 or y1 < 50 or y2 > h - 4:
            errs.append(f"{code}: shape '{s['id']}' out of bounds {s['bbox']} vs ({w},{h})")

    # 2. Overlapping primary shapes
    for i in range(len(shapes)):
        for j in range(i + 1, len(shapes)):
            if bboxes_overlap(shapes[i]["bbox"], shapes[j]["bbox"], tol=-1.0):
                errs.append(f"{code}: overlapping shapes '{shapes[i]['id']}' and '{shapes[j]['id']}'")

    # 3. Edges: length, boundary touch, obstacle crossings
    connected_ids: set[str] = set()
    for idx, e in enumerate(edges):
        pts = e["pts"]
        if len(pts) < 2:
            errs.append(f"{code}: edge #{idx} has <2 points")
            continue
        tot_len = sum(math.hypot(pts[k+1][0] - pts[k][0], pts[k+1][1] - pts[k][1]) for k in range(len(pts) - 1))
        if e["marker"] != "line" and tot_len < 18.0:
            errs.append(f"{code}: edge #{idx} ({e['src_id']}->{e['dst_id']}) too short ({tot_len:.1f}px)")

        src, dst = e.get("src_id", ""), e.get("dst_id", "")
        if src:
            connected_ids.add(src)
        if dst:
            connected_ids.add(dst)

        if src in by_id:
            d0 = point_to_shape_dist(pts[0][0], pts[0][1], by_id[src])
            if d0 > 5.0:
                errs.append(f"{code}: edge #{idx} start detached ({d0:.1f}px) from '{src}'")
        if dst in by_id:
            d1 = point_to_shape_dist(pts[-1][0], pts[-1][1], by_id[dst])
            if d1 > 5.0:
                errs.append(f"{code}: edge #{idx} end detached ({d1:.1f}px) from '{dst}'")

        # Skip lifeline dashed lines for crossing check in Sequence Diagrams (D43-D45)
        if code in ("D43", "D44", "D45") and e.get("marker") == "line":
            continue

        ignore = {src, dst}
        for k in range(len(pts) - 1):
            p1, p2 = tuple(pts[k]), tuple(pts[k + 1])
            for s in shapes:
                if s["id"] in ignore:
                    continue
                # In Sequence diagrams actors/ll headers are at top, skip unrelated top header check for bottom lines
                if segment_hits_bbox(p1, p2, tuple(s["bbox"]), pad=5.0):
                    errs.append(f"{code}: edge #{idx} ({src}->{dst} '{e['label']}') crosses shape '{s['id']}' ({s['label']!r})")

    # 4. Connectivity completeness check
    if code in ("D46", "D47", "D48", "D03", "D04", "D05", "D06", "D07", "D08"):
        for s in shapes:
            if s["id"] not in connected_ids:
                errs.append(f"{code}: unconnected node '{s['id']}' ({s['label']!r})")

    if code in [f"D{i:02d}" for i in range(17, 43)]:
        out_deg = {s["id"]: 0 for s in shapes}
        in_deg = {s["id"]: 0 for s in shapes}
        for e in edges:
            if e["src_id"] in out_deg:
                out_deg[e["src_id"]] += 1
            if e["dst_id"] in in_deg:
                in_deg[e["dst_id"]] += 1
        for s in shapes:
            if s["kind"] == "start" and out_deg[s["id"]] == 0:
                errs.append(f"{code}: start node has no outgoing edge")
            elif s["kind"] == "end" and in_deg[s["id"]] == 0:
                errs.append(f"{code}: end node has no incoming edge")
            elif s["kind"] not in ("start", "end"):
                if in_deg[s["id"]] == 0:
                    errs.append(f"{code}: unreachable node '{s['id']}'")
                if out_deg[s["id"]] == 0:
                    errs.append(f"{code}: dead-end node '{s['id']}'")

    return errs


def main() -> int:
    all_errs: list[str] = []
    for i in range(1, 49):
        code = f"D{i:02d}"
        errs = verify_one(code)
        all_errs.extend(errs)
    if all_errs:
        print(f"FAIL: {len(all_errs)} geometric/text defect(s) found across D01-D48:")
        for e in all_errs[:50]:
            print("  -", e)
        if len(all_errs) > 50:
            print(f"  ... (+{len(all_errs)-50} more)")
        return 1
    print("PASS: 48/48 diagrams (D01-D48) passed all geometric, connectivity, boundary, and text hygiene checks.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
