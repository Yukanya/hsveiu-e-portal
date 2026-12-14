"""SVG diagram builder, geometry primitives, obstacle-aware router, and 240-DPI PNG rasterizer."""
from __future__ import annotations

import html
import json
import math
import os
import re
import textwrap
from dataclasses import dataclass
import pymupdf

NAVY = "#133F68"
DEEP_NAVY = "#02294E"
BLUE = "#0054A6"
SKY = "#EBF3FA"
SKY_BORDER = "#7FB3E0"
GOLD = "#A68556"
AMBER_BG = "#FEF3C7"
AMBER_BORDER = "#D97706"
GREEN = "#1E6F5C"
GREEN_BG = "#ECFDF5"
CRIMSON = "#C10230"
CRIMSON_BG = "#FFF1F2"
SLATE = "#334155"
SLATE_LIGHT = "#F8FAFC"
BORDER_GRAY = "#CBD5E1"
WHITE = "#FFFFFF"


def esc(text: str) -> str:
    return html.escape(str(text), quote=True)


def wrap_lines(text: str, max_chars: int) -> list[str]:
    out: list[str] = []
    for raw_line in str(text).split("\n"):
        if not raw_line.strip():
            out.append("")
            continue
        wrapped = textwrap.wrap(
            raw_line.strip(),
            width=max_chars,
            break_long_words=False,
            break_on_hyphens=False,
        )
        out.extend(wrapped or [raw_line.strip()])
    return out


@dataclass
class RectBox:
    x: float
    y: float
    w: float
    h: float
    shape_id: str = ""

    @property
    def cx(self) -> float:
        return self.x + self.w / 2.0

    @property
    def cy(self) -> float:
        return self.y + self.h / 2.0

    @property
    def right_x(self) -> float:
        return self.x + self.w

    @property
    def bottom_y(self) -> float:
        return self.y + self.h

    @property
    def bbox(self) -> tuple[float, float, float, float]:
        return (self.x, self.y, self.x + self.w, self.y + self.h)

    def left(self, dy: float = 0.0) -> tuple[float, float]:
        return (self.x, max(self.y + 4, min(self.bottom_y - 4, self.cy + dy)))

    def right(self, dy: float = 0.0) -> tuple[float, float]:
        return (self.right_x, max(self.y + 4, min(self.bottom_y - 4, self.cy + dy)))

    def top(self, dx: float = 0.0) -> tuple[float, float]:
        return (max(self.x + 6, min(self.right_x - 6, self.cx + dx)), self.y)

    def bottom(self, dx: float = 0.0) -> tuple[float, float]:
        return (max(self.x + 6, min(self.right_x - 6, self.cx + dx)), self.bottom_y)

    def perimeter_toward(self, tx: float, ty: float) -> tuple[float, float]:
        dx = tx - self.cx
        dy = ty - self.cy
        if abs(dx) < 1e-6 and abs(dy) < 1e-6:
            return (self.cx, self.cy)
        sx = (self.w / 2.0) / abs(dx) if abs(dx) > 1e-6 else 1e9
        sy = (self.h / 2.0) / abs(dy) if abs(dy) > 1e-6 else 1e9
        t = min(sx, sy)
        return (self.cx + dx * t, self.cy + dy * t)


@dataclass
class OvalBox:
    cx: float
    cy: float
    rx: float
    ry: float
    shape_id: str = ""

    @property
    def bbox(self) -> tuple[float, float, float, float]:
        return (self.cx - self.rx, self.cy - self.ry, self.cx + self.rx, self.cy + self.ry)

    def left(self) -> tuple[float, float]:
        return (self.cx - self.rx, self.cy)

    def right(self) -> tuple[float, float]:
        return (self.cx + self.rx, self.cy)

    def top(self) -> tuple[float, float]:
        return (self.cx, self.cy - self.ry)

    def bottom(self) -> tuple[float, float]:
        return (self.cx, self.cy + self.ry)

    def perimeter_toward(self, tx: float, ty: float) -> tuple[float, float]:
        dx = tx - self.cx
        dy = ty - self.cy
        denom = math.hypot(dx / self.rx, dy / self.ry)
        if denom < 1e-6:
            return (self.cx, self.cy)
        t = 1.0 / denom
        return (self.cx + dx * t, self.cy + dy * t)


@dataclass
class DiamondBox:
    cx: float
    cy: float
    w: float
    h: float
    shape_id: str = ""

    @property
    def hw(self) -> float:
        return self.w / 2.0

    @property
    def hh(self) -> float:
        return self.h / 2.0

    @property
    def bbox(self) -> tuple[float, float, float, float]:
        return (self.cx - self.hw, self.cy - self.hh, self.cx + self.hw, self.cy + self.hh)

    def left(self) -> tuple[float, float]:
        return (self.cx - self.hw, self.cy)

    def right(self) -> tuple[float, float]:
        return (self.cx + self.hw, self.cy)

    def top(self) -> tuple[float, float]:
        return (self.cx, self.cy - self.hh)

    def bottom(self) -> tuple[float, float]:
        return (self.cx, self.cy + self.hh)

    def perimeter_toward(self, tx: float, ty: float) -> tuple[float, float]:
        dx = tx - self.cx
        dy = ty - self.cy
        denom = abs(dx) / self.hw + abs(dy) / self.hh
        if denom < 1e-6:
            return (self.cx, self.cy)
        t = 1.0 / denom
        return (self.cx + dx * t, self.cy + dy * t)


@dataclass
class CircleBox:
    cx: float
    cy: float
    r: float
    shape_id: str = ""

    @property
    def w(self) -> float:
        return self.r * 2.0

    @property
    def h(self) -> float:
        return self.r * 2.0

    @property
    def bbox(self) -> tuple[float, float, float, float]:
        return (self.cx - self.r, self.cy - self.r, self.cx + self.r, self.cy + self.r)

    def left(self) -> tuple[float, float]:
        return (self.cx - self.r, self.cy)

    def right(self) -> tuple[float, float]:
        return (self.cx + self.r, self.cy)

    def top(self) -> tuple[float, float]:
        return (self.cx, self.cy - self.r)

    def bottom(self) -> tuple[float, float]:
        return (self.cx, self.cy + self.r)


@dataclass
class ActorBox:
    cx: float
    cy: float
    label_bottom: float
    shape_id: str = ""

    @property
    def bbox(self) -> tuple[float, float, float, float]:
        return (self.cx - 48, self.cy - 32, self.cx + 48, self.label_bottom)

    def left(self, dy: float = 0.0) -> tuple[float, float]:
        return (self.cx - 18.0, self.cy + dy)

    def right(self, dy: float = 0.0) -> tuple[float, float]:
        return (self.cx + 18.0, self.cy + dy)

    def top(self) -> tuple[float, float]:
        return (self.cx, self.cy - 32.0)

    def bottom(self) -> tuple[float, float]:
        return (self.cx, self.label_bottom + 4.0)


def segment_hits_bbox(
    p1: tuple[float, float],
    p2: tuple[float, float],
    bbox: tuple[float, float, float, float],
    pad: float = 3.0,
) -> bool:
    """Return True if orthogonal or diagonal segment p1->p2 passes through shrunk interior of bbox."""
    bx1, by1, bx2, by2 = bbox
    ix1, iy1, ix2, iy2 = bx1 + pad, by1 + pad, bx2 - pad, by2 - pad
    if ix1 >= ix2 or iy1 >= iy2:
        return False
    x1, y1 = p1
    x2, y2 = p2
    # Quick AABB reject
    if max(x1, x2) <= ix1 or min(x1, x2) >= ix2 or max(y1, y2) <= iy1 or min(y1, y2) >= iy2:
        return False
    # Liang-Barsky clip
    dx, dy = x2 - x1, y2 - y1
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, x1 - ix1), (dx, ix2 - x1), (-dy, y1 - iy1), (dy, iy2 - y1)):
        if abs(p) < 1e-9:
            if q < 0:
                return False
        else:
            r = q / p
            if p < 0:
                if r > t1:
                    return False
                t0 = max(t0, r)
            else:
                if r < t0:
                    return False
                t1 = min(t1, r)
    return t0 < t1 - 1e-4


class SvgCanvas:
    """Composable SVG builder with geometric tracking and PyMuPDF rasterization."""

    def __init__(self, width: int, height: int, title: str = ""):
        self.width = width
        self.height = height
        self.title = title
        self.defs: list[str] = []
        self.bg_items: list[str] = []
        self.items: list[str] = []
        self.edge_items: list[str] = []
        self.fg_items: list[str] = []
        self.shapes: list[dict] = []
        self.edges: list[dict] = []
        self._shape_seq = 0
        self._init_markers()

    def _next_id(self, prefix: str) -> str:
        self._shape_seq += 1
        return f"{prefix}_{self._shape_seq}"

    def _register_shape(
        self,
        shape_id: str,
        kind: str,
        bbox: tuple[float, float, float, float],
        label: str = "",
        overflow: bool = False,
        extra: dict | None = None,
    ) -> None:
        rec = {
            "id": shape_id,
            "kind": kind,
            "bbox": [round(v, 2) for v in bbox],
            "label": label,
            "text_overflow": overflow,
        }
        if extra:
            rec.update(extra)
        self.shapes.append(rec)

    def _init_markers(self) -> None:
        colors = {
            "navy": NAVY,
            "blue": BLUE,
            "slate": SLATE,
            "crimson": CRIMSON,
            "green": GREEN,
            "gold": GOLD,
        }
        for name, col in colors.items():
            self.defs.append(
                f'<marker id="arr-{name}" viewBox="0 0 10 10" refX="9" refY="5" '
                f'markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
                f'<path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="{col}"/></marker>'
            )
            self.defs.append(
                f'<marker id="vee-{name}" viewBox="0 0 10 10" refX="9" refY="5" '
                f'markerWidth="8" markerHeight="8" orient="auto-start-reverse">'
                f'<path d="M 1 1.5 L 9 5 L 1 8.5" fill="none" stroke="{col}" stroke-width="1.6"/></marker>'
            )
            self.defs.append(
                f'<marker id="gen-{name}" viewBox="0 0 12 12" refX="11" refY="6" '
                f'markerWidth="9" markerHeight="9" orient="auto-start-reverse">'
                f'<path d="M 1 1.5 L 11 6 L 1 10.5 z" fill="{WHITE}" stroke="{col}" stroke-width="1.5"/></marker>'
            )

    def add_header(self, title: str, subtitle: str = "") -> None:
        clean_title = re.sub(r"^Figure\s+D\d+\.\s*", "", title).strip()
        self.bg_items.append(
            f'<rect x="0" y="0" width="{self.width}" height="{self.height}" fill="{WHITE}"/>'
        )
        self.bg_items.append(
            f'<rect x="0" y="0" width="{self.width}" height="48" fill="{DEEP_NAVY}"/>'
        )
        self.bg_items.append(
            f'<rect x="0" y="48" width="{self.width}" height="3" fill="{GOLD}"/>'
        )
        title_y = 22 if subtitle else 30
        self.fg_items.append(
            f'<text x="{self.width/2}" y="{title_y}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" '
            f'font-size="14" font-weight="bold" fill="{WHITE}">{esc(clean_title)}</text>'
        )
        if subtitle:
            self.fg_items.append(
                f'<text x="{self.width/2}" y="40" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" '
                f'font-size="10.2" fill="#DED1BE">{esc(subtitle)}</text>'
            )

    def text_block(
        self,
        cx: float,
        cy: float,
        text: str,
        max_chars: int = 26,
        font_size: float = 11,
        color: str = SLATE,
        bold: bool = False,
        anchor: str = "middle",
        line_height: float | None = None,
        layer: str = "fg",
    ) -> tuple[float, float, int]:
        lines = wrap_lines(text, max_chars)
        lh = line_height or (font_size * 1.26)
        total_h = len(lines) * lh
        start_y = cy - total_h / 2 + font_size * 0.85
        fw = ' font-weight="bold"' if bold else ""
        target = self.fg_items if layer == "fg" else self.items
        tspans = []
        max_len = 0
        for idx, line in enumerate(lines):
            y = start_y + idx * lh
            max_len = max(max_len, len(line))
            tspans.append(f'<tspan x="{cx:.1f}" y="{y:.1f}">{esc(line)}</tspan>')
        target.append(
            f'<text text-anchor="{anchor}" font-family="Helvetica, Arial, sans-serif" '
            f'font-size="{font_size}"{fw} fill="{color}">{"".join(tspans)}</text>'
        )
        est_w = max_len * font_size * 0.54
        return (est_w, total_h, len(lines))

    def rect_box(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        label: str,
        fill: str = SKY,
        stroke: str = BLUE,
        text_color: str = DEEP_NAVY,
        rx: float = 6,
        font_size: float = 10.5,
        bold: bool = False,
        max_chars: int | None = None,
        stroke_width: float = 1.6,
        dashed: bool = False,
        record: bool = True,
        shape_id: str = "",
    ) -> RectBox:
        dash = ' stroke-dasharray="5,4"' if dashed else ""
        self.items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{rx}" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="{stroke_width}"{dash}/>'
        )
        mc = max_chars or max(10, int((w - 14) / (font_size * 0.56)))
        overflow = False
        if label:
            est_w, total_h, _ = self.text_block(
                x + w / 2, y + h / 2, label, max_chars=mc, font_size=font_size, color=text_color, bold=bold
            )
            overflow = (est_w > w - 4) or (total_h > h - 4)
        sid = shape_id or self._next_id("rect")
        box = RectBox(x, y, w, h, sid)
        if record:
            self._register_shape(sid, "rect", box.bbox, label, overflow)
        return box

    def zone_box(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        title: str,
        fill: str = SLATE_LIGHT,
        stroke: str = BORDER_GRAY,
        header_fill: str = NAVY,
        dashed: bool = False,
        left_strip: bool = False,
    ) -> None:
        dash = ' stroke-dasharray="6,4"' if dashed else ""
        self.bg_items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="6" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="1.5"{dash}/>'
        )
        if left_strip:
            strip_w = 28
            self.bg_items.append(
                f'<rect x="{x:.1f}" y="{y:.1f}" width="{strip_w}" height="{h:.1f}" rx="4" fill="{header_fill}"/>'
            )
            tx = x + strip_w / 2 + 4
            ty = y + h / 2
            self.fg_items.append(
                f'<text x="{tx:.1f}" y="{ty:.1f}" text-anchor="middle" '
                f'transform="rotate(-90 {tx:.1f} {ty:.1f})" '
                f'font-family="Helvetica, Arial, sans-serif" font-size="10.2" font-weight="bold" fill="{WHITE}">{esc(title)}</text>'
            )
        else:
            self.bg_items.append(
                f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="24" rx="4" fill="{header_fill}"/>'
            )
            self.fg_items.append(
                f'<text x="{x + 12:.1f}" y="{y + 16:.1f}" font-family="Helvetica, Arial, sans-serif" '
                f'font-size="10.8" font-weight="bold" fill="{WHITE}">{esc(title)}</text>'
            )

    def dfd_entity(self, x: float, y: float, w: float, h: float, label: str, shape_id: str = "") -> RectBox:
        self.items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="#E2E8F0" stroke="{DEEP_NAVY}" stroke-width="1.8"/>'
        )
        self.items.append(
            f'<line x1="{x + 8:.1f}" y1="{y:.1f}" x2="{x + 8:.1f}" y2="{y + h:.1f}" stroke="{DEEP_NAVY}" stroke-width="1.6"/>'
        )
        mc = max(10, int((w - 18) / 6.0))
        est_w, total_h, _ = self.text_block(
            x + 4 + (w - 4) / 2, y + h / 2, label, max_chars=mc, font_size=10.2, color=DEEP_NAVY, bold=True
        )
        sid = shape_id or self._next_id("ent")
        box = RectBox(x, y, w, h, sid)
        self._register_shape(sid, "dfd_entity", box.bbox, label, (est_w > w - 10) or (total_h > h - 4))
        return box

    def dfd_process(self, x: float, y: float, w: float, h: float, num: str, label: str, shape_id: str = "") -> RectBox:
        self.items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="10" fill="{SKY}" stroke="{BLUE}" stroke-width="1.8"/>'
        )
        self.items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="20" rx="6" fill="{BLUE}"/>'
        )
        self.items.append(
            f'<rect x="{x:.1f}" y="{y + 12:.1f}" width="{w:.1f}" height="8" fill="{BLUE}"/>'
        )
        self.fg_items.append(
            f'<text x="{x + w / 2:.1f}" y="{y + 14:.1f}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" '
            f'font-size="10" font-weight="bold" fill="{WHITE}">{esc(num)}</text>'
        )
        mc = max(12, int((w - 14) / 5.9))
        est_w, total_h, _ = self.text_block(
            x + w / 2, y + 20 + (h - 20) / 2, label, max_chars=mc, font_size=10.2, color=DEEP_NAVY, bold=True
        )
        sid = shape_id or self._next_id("proc")
        box = RectBox(x, y, w, h, sid)
        self._register_shape(sid, "dfd_process", box.bbox, f"{num} {label}", (est_w > w - 6) or (total_h > h - 22))
        return box

    def dfd_store(self, x: float, y: float, w: float, h: float, code: str, label: str, shape_id: str = "") -> RectBox:
        self.items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{AMBER_BG}" stroke="none"/>'
        )
        self.items.append(f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{x + w:.1f}" y2="{y:.1f}" stroke="{GOLD}" stroke-width="1.8"/>')
        self.items.append(f'<line x1="{x:.1f}" y1="{y + h:.1f}" x2="{x + w:.1f}" y2="{y + h:.1f}" stroke="{GOLD}" stroke-width="1.8"/>')
        self.items.append(f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{x:.1f}" y2="{y + h:.1f}" stroke="{GOLD}" stroke-width="1.8"/>')
        self.items.append(f'<line x1="{x + 34:.1f}" y1="{y:.1f}" x2="{x + 34:.1f}" y2="{y + h:.1f}" stroke="{GOLD}" stroke-width="1.5"/>')
        self.fg_items.append(
            f'<text x="{x + 17:.1f}" y="{y + h / 2 + 4:.1f}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" '
            f'font-size="10.2" font-weight="bold" fill="{DEEP_NAVY}">{esc(code)}</text>'
        )
        mc = max(12, int((w - 44) / 5.7))
        est_w, total_h, _ = self.text_block(
            x + 34 + (w - 34) / 2, y + h / 2, label, max_chars=mc, font_size=9.8, color=DEEP_NAVY, bold=False
        )
        sid = shape_id or self._next_id("store")
        box = RectBox(x, y, w, h, sid)
        self._register_shape(sid, "dfd_store", box.bbox, f"{code} {label}", (est_w > w - 38) or (total_h > h - 4))
        return box

    def actor(self, cx: float, cy: float, label: str, color: str = DEEP_NAVY, shape_id: str = "") -> ActorBox:
        self.items.append(f'<circle cx="{cx:.1f}" cy="{cy - 22:.1f}" r="8" fill="{SKY}" stroke="{color}" stroke-width="2"/>')
        self.items.append(f'<line x1="{cx:.1f}" y1="{cy - 14:.1f}" x2="{cx:.1f}" y2="{cy + 6:.1f}" stroke="{color}" stroke-width="2"/>')
        self.items.append(f'<line x1="{cx - 13:.1f}" y1="{cy - 6:.1f}" x2="{cx + 13:.1f}" y2="{cy - 6:.1f}" stroke="{color}" stroke-width="2"/>')
        self.items.append(f'<line x1="{cx:.1f}" y1="{cy + 6:.1f}" x2="{cx - 10:.1f}" y2="{cy + 20:.1f}" stroke="{color}" stroke-width="2"/>')
        self.items.append(f'<line x1="{cx:.1f}" y1="{cy + 6:.1f}" x2="{cx + 10:.1f}" y2="{cy + 20:.1f}" stroke="{color}" stroke-width="2"/>')
        _, total_h, nlines = self.text_block(cx, cy + 38, label, max_chars=20, font_size=9.8, color=color, bold=True)
        label_bot = cy + 38 + total_h / 2 + 2
        sid = shape_id or self._next_id("actor")
        abox = ActorBox(cx, cy, label_bot, sid)
        self._register_shape(
            sid,
            "actor",
            abox.bbox,
            label,
            False,
            extra={"cx": round(cx, 2), "cy": round(cy, 2), "fig_bbox": [cx - 18.0, cy - 32.0, cx + 18.0, cy + 22.0]},
        )
        return abox

    def usecase(
        self,
        cx: float,
        cy: float,
        rx: float,
        ry: float,
        label: str,
        fill: str = SKY,
        stroke: str = BLUE,
        shape_id: str = "",
    ) -> OvalBox:
        self.items.append(
            f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="1.6"/>'
        )
        mc = max(14, int((rx * 1.62) / 5.6))
        est_w, total_h, _ = self.text_block(cx, cy, label, max_chars=mc, font_size=9.8, color=DEEP_NAVY, bold=False)
        # Inside ellipse inscribed bound ~ (rx*sqrt(2), ry*sqrt(2)) -> check conservative fraction
        overflow = (est_w > rx * 1.78) or (total_h > ry * 1.72)
        sid = shape_id or self._next_id("uc")
        obox = OvalBox(cx, cy, rx, ry, sid)
        self._register_shape(
            sid,
            "usecase",
            obox.bbox,
            label,
            overflow,
            extra={"cx": round(cx, 2), "cy": round(cy, 2), "rx": round(rx, 2), "ry": round(ry, 2)},
        )
        return obox

    def system_boundary(self, x: float, y: float, w: float, h: float, label: str) -> None:
        self.bg_items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="4" fill="#FAFBFD" stroke="{NAVY}" stroke-width="2"/>'
        )
        self.bg_items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="26" fill="{NAVY}"/>'
        )
        self.fg_items.append(
            f'<text x="{x + w / 2:.1f}" y="{y + 17:.1f}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" '
            f'font-size="11.2" font-weight="bold" fill="{WHITE}">{esc(label)}</text>'
        )

    def start_node(self, cx: float, cy: float, shape_id: str = "") -> CircleBox:
        self.items.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="10" fill="{DEEP_NAVY}"/>')
        sid = shape_id or self._next_id("start")
        cbox = CircleBox(cx, cy, 10.0, sid)
        self._register_shape(sid, "start", cbox.bbox, "start", False)
        return cbox

    def end_node(self, cx: float, cy: float, shape_id: str = "") -> CircleBox:
        self.items.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="12" fill="{WHITE}" stroke="{DEEP_NAVY}" stroke-width="2"/>')
        self.items.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="7.5" fill="{DEEP_NAVY}"/>')
        sid = shape_id or self._next_id("end")
        cbox = CircleBox(cx, cy, 12.0, sid)
        self._register_shape(sid, "end", cbox.bbox, "end", False)
        return cbox

    def decision(self, cx: float, cy: float, w: float, h: float, label: str, shape_id: str = "") -> DiamondBox:
        hw, hh = w / 2, h / 2
        pts = f"{cx:.1f},{cy - hh:.1f} {cx + hw:.1f},{cy:.1f} {cx:.1f},{cy + hh:.1f} {cx - hw:.1f},{cy:.1f}"
        self.items.append(
            f'<polygon points="{pts}" fill="{AMBER_BG}" stroke="{AMBER_BORDER}" stroke-width="1.8"/>'
        )
        mc = max(12, int((w * 0.56) / 5.4))
        est_w, total_h, _ = self.text_block(cx, cy, label, max_chars=mc, font_size=9.2, color=DEEP_NAVY, bold=True, line_height=11.4)
        # Corner of text box lies inside diamond iff (est_w / w) + (total_h / h) <= 1.0
        overflow = (est_w / w + total_h / h) > 0.96
        sid = shape_id or self._next_id("dec")
        dbox = DiamondBox(cx, cy, w, h, sid)
        self._register_shape(sid, "decision", dbox.bbox, label, overflow)
        return dbox

    def db_cylinder(
        self,
        x: float,
        y: float,
        w: float,
        h: float,
        label: str,
        fill: str = "#E0F2FE",
        stroke: str = NAVY,
        font_size: float = 9.6,
        shape_id: str = "",
    ) -> RectBox:
        ry = 7
        self.items.append(
            f'<path d="M {x:.1f} {y + ry:.1f} L {x:.1f} {y + h - ry:.1f} A {w/2:.1f} {ry} 0 0 0 {x + w:.1f} {y + h - ry:.1f} L {x + w:.1f} {y + ry:.1f} Z" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="1.6"/>'
        )
        self.items.append(
            f'<ellipse cx="{x + w/2:.1f}" cy="{y + ry:.1f}" rx="{w/2:.1f}" ry="{ry}" fill="#BAE6FD" stroke="{stroke}" stroke-width="1.6"/>'
        )
        mc = max(10, int((w - 14) / (font_size * 0.56)))
        est_w, total_h, _ = self.text_block(
            x + w / 2, y + ry + (h - ry) / 2, label, max_chars=mc, font_size=font_size, color=DEEP_NAVY, bold=False
        )
        sid = shape_id or self._next_id("db")
        box = RectBox(x, y, w, h, sid)
        self._register_shape(sid, "db", box.bbox, label, (est_w > w - 6) or (total_h > h - ry - 4))
        return box

    def _draw_arrowhead(
        self,
        p_prev: tuple[float, float],
        p_tip: tuple[float, float],
        marker: str,
        col: str,
    ) -> None:
        """Render explicit SVG arrowhead geometry so all renderers (including MuPDF) show crisp tips."""
        dx = p_tip[0] - p_prev[0]
        dy = p_tip[1] - p_prev[1]
        seg_len = math.hypot(dx, dy)
        if seg_len < 1e-6:
            return
        ux, uy = dx / seg_len, dy / seg_len
        nx, ny = -uy, ux
        tx, ty = p_tip

        if marker == "arr":
            length, half_w = 8.5, 3.8
            bx, by = tx - ux * length, ty - uy * length
            p1 = (bx + nx * half_w, by + ny * half_w)
            p2 = (bx - nx * half_w, by - ny * half_w)
            self.edge_items.append(
                f'<polygon points="{tx:.1f},{ty:.1f} {p1[0]:.1f},{p1[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}" fill="{col}"/>'
            )
        elif marker == "vee":
            length, half_w = 8.5, 4.2
            bx, by = tx - ux * length, ty - uy * length
            p1 = (bx + nx * half_w, by + ny * half_w)
            p2 = (bx - nx * half_w, by - ny * half_w)
            self.edge_items.append(
                f'<polyline points="{p1[0]:.1f},{p1[1]:.1f} {tx:.1f},{ty:.1f} {p2[0]:.1f},{p2[1]:.1f}" '
                f'fill="none" stroke="{col}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'
            )
        elif marker == "gen":
            length, half_w = 11.5, 5.5
            bx, by = tx - ux * length, ty - uy * length
            p1 = (bx + nx * half_w, by + ny * half_w)
            p2 = (bx - nx * half_w, by - ny * half_w)
            self.edge_items.append(
                f'<polygon points="{tx:.1f},{ty:.1f} {p1[0]:.1f},{p1[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}" '
                f'fill="{WHITE}" stroke="{col}" stroke-width="1.6"/>'
            )

    def arrow(
        self,
        pts: list[tuple[float, float]],
        label: str = "",
        color_key: str = "navy",
        dashed: bool = False,
        marker: str = "arr",
        label_pos: tuple[float, float] | None = None,
        stroke_width: float = 1.5,
        label_max_chars: int = 24,
        src_id: str = "",
        dst_id: str = "",
    ) -> None:
        color_map = {
            "navy": NAVY,
            "blue": BLUE,
            "slate": SLATE,
            "crimson": CRIMSON,
            "green": GREEN,
            "gold": GOLD,
        }
        col = color_map.get(color_key, NAVY)
        draw_pts = list(pts)
        # Trim line slightly back from solid/hollow triangle tip so square linecap never pokes past tip
        if marker in ("arr", "gen") and len(draw_pts) >= 2:
            p_prev, p_tip = draw_pts[-2], draw_pts[-1]
            dx, dy = p_tip[0] - p_prev[0], p_tip[1] - p_prev[1]
            seg_len = math.hypot(dx, dy)
            trim = 5.5 if marker == "arr" else 9.0
            if seg_len > trim + 2.0:
                ux, uy = dx / seg_len, dy / seg_len
                draw_pts[-1] = (p_tip[0] - ux * trim, p_tip[1] - uy * trim)
        d = "M " + " L ".join(f"{px:.1f} {py:.1f}" for px, py in draw_pts)
        dash = ' stroke-dasharray="6,4"' if dashed else ""
        self.edge_items.append(
            f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{stroke_width}"{dash}/>'
        )
        if marker != "none" and len(pts) >= 2:
            self._draw_arrowhead(pts[-2], pts[-1], marker, col)
        lbox = None
        if label:
            if label_pos is None:
                # Pick longest segment midpoint
                best_len = -1.0
                lx, ly = (pts[0][0] + pts[-1][0]) / 2, (pts[0][1] + pts[-1][1]) / 2
                for k in range(len(pts) - 1):
                    seg_l = math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1])
                    if seg_l > best_len:
                        best_len = seg_l
                        lx = (pts[k][0] + pts[k + 1][0]) / 2
                        ly = (pts[k][1] + pts[k + 1][1]) / 2
            else:
                lx, ly = label_pos
            lines = wrap_lines(label, label_max_chars)
            bw = max(len(line) for line in lines) * 5.4 + 10
            bh = len(lines) * 11.2 + 5
            lx = max(bw / 2 + 4, min(self.width - bw / 2 - 4, lx))
            ly = max(52 + bh / 2, min(self.height - bh / 2 - 4, ly))
            self.fg_items.append(
                f'<rect x="{lx - bw/2:.1f}" y="{ly - bh/2:.1f}" width="{bw:.1f}" height="{bh:.1f}" '
                f'rx="3" fill="{WHITE}" fill-opacity="0.95" stroke="{BORDER_GRAY}" stroke-width="0.7"/>'
            )
            self.text_block(lx, ly, label, max_chars=label_max_chars, font_size=9.0, color=col, bold=True, line_height=11.2)
            lbox = [round(lx - bw / 2, 2), round(ly - bh / 2, 2), round(lx + bw / 2, 2), round(ly + bh / 2, 2)]
        self.edges.append(
            {
                "pts": [[round(x, 2), round(y, 2)] for x, y in pts],
                "label": label,
                "label_bbox": lbox,
                "marker": marker,
                "src_id": src_id,
                "dst_id": dst_id,
            }
        )

    def line(
        self,
        x1: float,
        y1: float,
        x2: float,
        y2: float,
        color: str = NAVY,
        width: float = 1.4,
        dashed: bool = False,
        src_id: str = "",
        dst_id: str = "",
    ) -> None:
        dash = ' stroke-dasharray="5,4"' if dashed else ""
        self.edge_items.append(
            f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="{width}"{dash}/>'
        )
        self.edges.append(
            {
                "pts": [[round(x1, 2), round(y1, 2)], [round(x2, 2), round(y2, 2)]],
                "label": "",
                "label_bbox": None,
                "marker": "line",
                "src_id": src_id,
                "dst_id": dst_id,
            }
        )

    def erd_table(
        self,
        x: float,
        y: float,
        w: float,
        title: str,
        rows: list[tuple[str, str, str]],
        header_color: str = NAVY,
        shape_id: str = "",
    ) -> RectBox:
        row_h = 17
        hdr_h = 24
        h = hdr_h + len(rows) * row_h + 6
        self.items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="3" fill="{WHITE}" stroke="{header_color}" stroke-width="1.6"/>'
        )
        self.items.append(
            f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{hdr_h}" fill="{header_color}"/>'
        )
        self.fg_items.append(
            f'<text x="{x + w/2:.1f}" y="{y + 16:.1f}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" '
            f'font-size="10.2" font-weight="bold" fill="{WHITE}">{esc(title)}</text>'
        )
        for idx, (tag, col_name, col_type) in enumerate(rows):
            ry = y + hdr_h + idx * row_h
            if idx % 2 == 1:
                self.items.append(f'<rect x="{x + 1:.1f}" y="{ry:.1f}" width="{w - 2:.1f}" height="{row_h}" fill="#F8FAFC"/>')
            tag_col = CRIMSON if "PK" in tag else (BLUE if "FK" in tag else SLATE)
            if tag:
                self.fg_items.append(
                    f'<text x="{x + 6:.1f}" y="{ry + 12:.1f}" font-family="Helvetica, Arial, sans-serif" '
                    f'font-size="8.2" font-weight="bold" fill="{tag_col}">{esc(tag)}</text>'
                )
            self.fg_items.append(
                f'<text x="{x + 44:.1f}" y="{ry + 12:.1f}" font-family="Helvetica, Arial, sans-serif" '
                f'font-size="9.0" font-weight="bold" fill="{DEEP_NAVY}">{esc(col_name)}</text>'
            )
            self.fg_items.append(
                f'<text x="{x + w - 6:.1f}" y="{ry + 12:.1f}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" '
                f'font-size="8.2" fill="{SLATE}">{esc(col_type)}</text>'
            )
        sid = shape_id or self._next_id("erd")
        box = RectBox(x, y, w, h, sid)
        self._register_shape(sid, "erd_table", box.bbox, title, False)
        return box

    def _draw_crows_foot_glyph(
        self,
        pt: tuple[float, float],
        prev_pt: tuple[float, float],
        card: str,
        col: str,
    ) -> None:
        """Draw authentic Crow's Foot notation anchored cleanly at exact table border `pt`."""
        px, py = pt
        qx, qy = prev_pt
        vx, vy = qx - px, qy - py
        vlen = math.hypot(vx, vy)
        if vlen < 1e-6:
            return
        ux, uy = vx / vlen, vy / vlen  # unit vector pointing AWAY from table box along edge
        nx, ny = -uy, ux               # unit perpendicular

        def tick(dist: float, half_len: float = 5.5) -> None:
            tx, ty = px + ux * dist, py + uy * dist
            self.edge_items.append(
                f'<line x1="{tx - nx*half_len:.1f}" y1="{ty - ny*half_len:.1f}" '
                f'x2="{tx + nx*half_len:.1f}" y2="{ty + ny*half_len:.1f}" stroke="{col}" stroke-width="1.6"/>'
            )

        def circle(dist: float, rad: float = 3.5) -> None:
            cx, cy = px + ux * dist, py + uy * dist
            self.edge_items.append(
                f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{rad}" fill="{WHITE}" stroke="{col}" stroke-width="1.5"/>'
            )

        def crow(spread_dist: float = 11.0, half_len: float = 6.0) -> None:
            bx, by = px + ux * spread_dist, py + uy * spread_dist
            self.edge_items.append(
                f'<line x1="{bx:.1f}" y1="{by:.1f}" x2="{px - nx*half_len:.1f}" y2="{py - ny*half_len:.1f}" stroke="{col}" stroke-width="1.5"/>'
            )
            self.edge_items.append(
                f'<line x1="{bx:.1f}" y1="{by:.1f}" x2="{px + nx*half_len:.1f}" y2="{py + ny*half_len:.1f}" stroke="{col}" stroke-width="1.5"/>'
            )

        if card == "1":
            tick(5.5, 5.5)
            tick(10.0, 5.5)
        elif card == "0..1":
            tick(5.5, 5.5)
            circle(11.5, 3.2)
        elif card == "1..*":
            crow(10.0, 5.8)
            tick(12.5, 5.5)
        elif card == "0..*":
            crow(10.0, 5.8)
            circle(14.5, 3.2)

    def crows_foot_link(
        self,
        box1: RectBox,
        side1: str,
        offset1: float,
        box2: RectBox,
        side2: str,
        offset2: float,
        card1: str,
        card2: str,
        color_key: str = "navy",
        via_pts: list[tuple[float, float]] | None = None,
        label_pos: tuple[float, float] | None = None,
    ) -> None:
        color_map = {"navy": NAVY, "blue": BLUE, "slate": SLATE, "crimson": CRIMSON, "green": GREEN, "gold": GOLD}
        col = color_map.get(color_key, NAVY)

        def anchor(b: RectBox, s: str, off: float) -> tuple[float, float]:
            if s == "left":
                return b.left(off)
            if s == "right":
                return b.right(off)
            if s == "top":
                return b.top(off)
            return b.bottom(off)

        p1 = anchor(box1, side1, offset1)
        p2 = anchor(box2, side2, offset2)
        if via_pts:
            pts = [p1] + list(via_pts) + [p2]
        elif side1 in ("left", "right") and side2 in ("left", "right"):
            mx = (p1[0] + p2[0]) / 2.0
            pts = [p1, (mx, p1[1]), (mx, p2[1]), p2] if abs(p1[1] - p2[1]) > 2 else [p1, p2]
        elif side1 in ("top", "bottom") and side2 in ("top", "bottom"):
            my = (p1[1] + p2[1]) / 2.0
            pts = [p1, (p1[0], my), (p2[0], my), p2] if abs(p1[0] - p2[0]) > 2 else [p1, p2]
        elif side1 in ("left", "right"):
            pts = [p1, (p2[0], p1[1]), p2]
        else:
            pts = [p1, (p1[0], p2[1]), p2]

        self.arrow(
            pts,
            f"{card1} : {card2}",
            color_key=color_key,
            marker="none",
            label_pos=label_pos,
            stroke_width=1.4,
            src_id=box1.shape_id,
            dst_id=box2.shape_id,
        )
        self._draw_crows_foot_glyph(pts[0], pts[1], card1, col)
        self._draw_crows_foot_glyph(pts[-1], pts[-2], card2, col)

    def save(self, svg_path: str, png_path: str, dpi: int = 240) -> tuple[int, int]:
        svg_str = (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.width}" height="{self.height}" '
            f'viewBox="0 0 {self.width} {self.height}">'
            f'<defs>{"".join(self.defs)}</defs>'
            f'{"".join(self.bg_items)}'
            f'{"".join(self.items)}'
            f'{"".join(self.edge_items)}'
            f'{"".join(self.fg_items)}'
            f'</svg>'
        )
        with open(svg_path, "w", encoding="utf-8") as f:
            f.write(svg_str)
        meta_path = os.path.splitext(svg_path)[0] + ".meta.json"
        with open(meta_path, "w", encoding="utf-8") as mf:
            json.dump(
                {"width": self.width, "height": self.height, "shapes": self.shapes, "edges": self.edges},
                mf,
                indent=2,
            )
        doc = pymupdf.open(stream=svg_str.encode("utf-8"), filetype="svg")
        pix = doc[0].get_pixmap(dpi=dpi, alpha=False)
        pix.save(png_path)
        return pix.width, pix.height


def _measure_swimlane_node(n: dict, lane_w: float) -> tuple[float, float]:
    kind = n.get("kind", "action")
    if kind == "start":
        return (20.0, 20.0)
    if kind == "end":
        return (24.0, 24.0)
    if kind == "decision":
        text = n["label"]
        dw = min(lane_w - 64.0, max(186.0, float(n.get("w", 204.0))))
        mc = max(12, int((dw * 0.56) / 5.4))
        lines = wrap_lines(text, mc)
        max_len = max((len(ln) for ln in lines), default=8)
        est_w = max_len * 9.2 * 0.54
        total_h = len(lines) * 11.4
        # Ensure diamond text never touches sloped sides: est_w/dw + total_h/dh <= 0.86
        min_dh = total_h / max(0.32, (0.86 - est_w / dw))
        dh = max(62.0, float(n.get("h", 64.0)), min_dh + 8.0)
        return (dw, dh)
    bw = min(lane_w - 64.0, max(168.0, float(n.get("w", 198.0))))
    mc = max(12, int((bw - 14.0) / 5.5))
    lines = wrap_lines(n["label"], mc)
    min_bh = len(lines) * 12.6 + (22.0 if kind == "db" else 16.0)
    bh = max(48.0, float(n.get("h", 48.0)), min_bh)
    return (bw, bh)


def build_swimlane_activity(
    title: str,
    subtitle: str,
    lanes: list[str],
    nodes: list[dict],
    edges: list[dict],
    width: int = 1080,
    row_height: int = 98,
    top_margin: int = 102,
) -> SvgCanvas:
    """Build a crisp, non-overlapping swimlane UML Activity Diagram with obstacle-aware routing."""
    pad_x = 64.0
    usable_w = width - 2.0 * pad_x
    lane_w = usable_w / len(lanes)

    # First pass: determine max required height per row so row spacing stays generous
    dims: dict[str, tuple[float, float]] = {}
    max_node_h = 62.0
    for n in nodes:
        w_n, h_n = _measure_swimlane_node(n, lane_w)
        dims[n["id"]] = (w_n, h_n)
        max_node_h = max(max_node_h, h_n)

    eff_row_h = max(float(row_height), max_node_h + 32.0)
    max_row = max((n["row"] for n in nodes), default=0)
    height = int(math.ceil(top_margin + (max_row + 1) * eff_row_h + 38))
    c = SvgCanvas(width, height, title)
    c.add_header(title, subtitle)

    frame_top = 62.0
    frame_bot = height - 20.0

    # Outer frame & lane headers
    c.bg_items.append(
        f'<rect x="{pad_x}" y="{frame_top}" width="{usable_w}" height="{frame_bot - frame_top}" '
        f'fill="{WHITE}" stroke="{NAVY}" stroke-width="1.8"/>'
    )
    for i, lane_name in enumerate(lanes):
        lx = pad_x + i * lane_w
        c.bg_items.append(
            f'<rect x="{lx}" y="{frame_top}" width="{lane_w}" height="30" '
            f'fill="{NAVY if i % 2 == 0 else BLUE}" stroke="{WHITE}" stroke-width="0.8"/>'
        )
        c.fg_items.append(
            f'<text x="{lx + lane_w/2:.1f}" y="{frame_top + 19:.1f}" text-anchor="middle" '
            f'font-family="Helvetica, Arial, sans-serif" font-size="11" font-weight="bold" fill="{WHITE}">{esc(lane_name)}</text>'
        )
        if i > 0:
            c.bg_items.append(
                f'<line x1="{lx:.1f}" y1="{frame_top + 30:.1f}" x2="{lx:.1f}" y2="{frame_bot:.1f}" stroke="{BORDER_GRAY}" stroke-width="1.2"/>'
            )

    shapes: dict[str, object] = {}
    node_meta: dict[str, dict] = {n["id"]: n for n in nodes}
    grid_occ: set[tuple[int, int]] = set()
    all_bboxes: dict[str, tuple[float, float, float, float]] = {}

    for n in nodes:
        nid = n["id"]
        lane = n["lane"]
        row = n["row"]
        grid_occ.add((lane, row))
        cx = pad_x + (lane + 0.5) * lane_w
        cy = top_margin + row * eff_row_h + eff_row_h / 2.0
        bw, bh = dims[nid]
        kind = n.get("kind", "action")
        if kind == "start":
            shp = c.start_node(cx, cy, shape_id=nid)
        elif kind == "end":
            shp = c.end_node(cx, cy, shape_id=nid)
        elif kind == "decision":
            shp = c.decision(cx, cy, bw, bh, n["label"], shape_id=nid)
        elif kind == "db":
            shp = c.db_cylinder(cx - bw / 2, cy - bh / 2, bw, bh, n["label"], shape_id=nid)
        else:
            fill = n.get("fill", SKY)
            stroke = n.get("stroke", BLUE)
            shp = c.rect_box(cx - bw / 2, cy - bh / 2, bw, bh, n["label"], fill=fill, stroke=stroke, font_size=9.6, rx=7, shape_id=nid)
        shapes[nid] = shp
        all_bboxes[nid] = shp.bbox

    # Track corridor slots to prevent overlapping bypass/loop lines
    left_outer_slot = 0
    right_outer_slot = 0
    row_corridor_slot: dict[int, int] = {}
    lane_gutter_slot: dict[tuple[int, str], int] = {}

    def row_corridor_y(row_idx: int, bias: str = "below") -> float:
        base = top_margin + (row_idx + (1 if bias == "below" else 0)) * eff_row_h
        cnt = row_corridor_slot.get(row_idx, 0)
        row_corridor_slot[row_idx] = cnt + 1
        offset = (cnt - 1) * 7.0 if cnt > 0 else 0.0
        return base + max(-9.0, min(9.0, offset))

    def lane_gutter_x(lane_idx: int, side: str) -> float:
        key = (lane_idx, side)
        cnt = lane_gutter_slot.get(key, 0)
        lane_gutter_slot[key] = cnt + 1
        lx_left = pad_x + lane_idx * lane_w
        lx_right = lx_left + lane_w
        if side == "left":
            return lx_left + 20.0 - min(12.0, cnt * 8.0)
        return lx_right - 20.0 + min(12.0, cnt * 8.0)

    def path_clear(pts: list[tuple[float, float]], ignore: set[str]) -> bool:
        for k in range(len(pts) - 1):
            for oid, obbox in all_bboxes.items():
                if oid in ignore:
                    continue
                if segment_hits_bbox(pts[k], pts[k + 1], obbox, pad=2.0):
                    return False
        return True

    def row_has_obstacles_between(row: int, l_start: int, l_end: int, inclusive_end: bool = False) -> bool:
        lo, hi = min(l_start, l_end), max(l_start, l_end)
        end_range = hi + 1 if inclusive_end else hi
        return any((l, row) in grid_occ for l in range(lo + 1, end_range))

    def col_has_obstacles_between(lane: int, r1: int, r2: int) -> bool:
        lo, hi = min(r1, r2), max(r1, r2)
        return any((lane, r) in grid_occ for r in range(lo + 1, hi))

    for e in edges:
        uid, vid = e["from"], e["to"]
        su, sv = shapes[uid], shapes[vid]
        nu, nv = node_meta[uid], node_meta[vid]
        lu, ru = nu["lane"], nu["row"]
        lv, rv = nv["lane"], nv["row"]
        lbl = e.get("label", "")
        ckey = e.get("color", "navy")
        route = e.get("route", "auto")
        ignore = {uid, vid}
        pts: list[tuple[float, float]] = []
        lpos: tuple[float, float] | None = None

        if route == "loop_left":
            x_corr = max(12.0, pad_x - 16.0 - left_outer_slot * 10.0)
            left_outer_slot += 1
            left_clear_u = (lu == 0) or not any((l, ru) in grid_occ for l in range(0, lu))
            left_clear_v = (lv == 0) or not any((l, rv) in grid_occ for l in range(0, lv))
            if left_clear_u:
                head = [su.left(), (x_corr, su.cy)]
            else:
                y_u = row_corridor_y(ru, "below")
                head = [su.bottom(), (su.cx, y_u), (x_corr, y_u)]
            if left_clear_v:
                tail = [(x_corr, sv.cy), sv.left()]
            else:
                y_v = row_corridor_y(max(0, rv - 1), "below") if rv >= ru else row_corridor_y(rv, "below")
                tail = [(x_corr, y_v), (sv.cx, y_v), sv.top() if rv >= ru else sv.bottom()]
            pts = head + tail
            lpos = (x_corr, (head[-1][1] + tail[0][1]) / 2.0)

        elif route == "loop_right":
            last_lane = len(lanes) - 1
            x_corr = min(width - 12.0, pad_x + usable_w + 16.0 + right_outer_slot * 10.0)
            right_outer_slot += 1
            right_clear_u = (lu == last_lane) or not any((l, ru) in grid_occ for l in range(lu + 1, last_lane + 1))
            right_clear_v = (lv == last_lane) or not any((l, rv) in grid_occ for l in range(lv + 1, last_lane + 1))
            if right_clear_u:
                head = [su.right(), (x_corr, su.cy)]
            else:
                y_u = row_corridor_y(ru, "below")
                head = [su.bottom(), (su.cx, y_u), (x_corr, y_u)]
            if right_clear_v:
                tail = [(x_corr, sv.cy), sv.right()]
            else:
                y_v = row_corridor_y(max(0, rv - 1), "below") if rv >= ru else row_corridor_y(rv, "below")
                tail = [(x_corr, y_v), (sv.cx, y_v), sv.top() if rv >= ru else sv.bottom()]
            pts = head + tail
            lpos = (x_corr, (head[-1][1] + tail[0][1]) / 2.0)

        elif lu == lv:
            # Same lane vertical
            if not col_has_obstacles_between(lu, ru, rv):
                pts = [su.bottom(), sv.top()] if rv > ru else [su.top(), sv.bottom()]
                lpos = (su.cx, (pts[0][1] + pts[1][1]) / 2.0)
            else:
                gx = lane_gutter_x(lu, "right")
                p_start = su.right()
                p_end = sv.right()
                pts = [p_start, (gx, p_start[1]), (gx, p_end[1]), p_end]
                lpos = (gx, (p_start[1] + p_end[1]) / 2.0)

        elif ru == rv:
            # Same row horizontal
            if not row_has_obstacles_between(ru, lu, lv):
                pts = [su.right(), sv.left()] if lv > lu else [su.left(), sv.right()]
                lpos = ((pts[0][0] + pts[1][0]) / 2.0, su.cy)
            else:
                y_corr = row_corridor_y(ru, "below")
                pts = [su.bottom(), (su.cx, y_corr), (sv.cx, y_corr), sv.bottom()]
                lpos = ((su.cx + sv.cx) / 2.0, y_corr)

        else:
            # Cross-lane and cross-row
            if rv > ru:
                # Candidate A: exit bottom of u -> enter side of v
                cand_a = [su.bottom(), (su.cx, sv.cy), sv.left() if lv > lu else sv.right()]
                # Candidate B: exit side of u -> enter top of v
                cand_b = [su.right() if lv > lu else su.left(), (sv.cx, su.cy), sv.top()]
                pref_side = e.get("exit") == "side"
                ordered = [cand_b, cand_a] if pref_side else [cand_a, cand_b]
                chosen = None
                for cand in ordered:
                    if path_clear(cand, ignore):
                        chosen = cand
                        break
                if chosen is not None:
                    pts = chosen
                else:
                    # Clean Z-route through inter-row corridor below u
                    y_corr = row_corridor_y(ru, "below")
                    if not col_has_obstacles_between(lv, ru, rv):
                        pts = [su.bottom(), (su.cx, y_corr), (sv.cx, y_corr), sv.top()]
                    else:
                        gx = lane_gutter_x(lv, "left" if lu < lv else "right")
                        p_end = sv.left() if lu < lv else sv.right()
                        pts = [su.bottom(), (su.cx, y_corr), (gx, y_corr), (gx, p_end[1]), p_end]
            else:
                # Going upward (e.g. loop back)
                y_corr = row_corridor_y(ru - 1 if ru > 0 else 0, "below")
                gx = lane_gutter_x(lv, "right" if lu > lv else "left")
                p_start = su.left() if lv < lu else su.right()
                p_end = sv.right() if lv < lu else sv.left()
                cand = [p_start, (gx, p_start[1]), (gx, p_end[1]), p_end]
                if path_clear(cand, ignore):
                    pts = cand
                else:
                    pts = [su.top(), (su.cx, y_corr), (gx, y_corr), (gx, p_end[1]), p_end]

        c.arrow(pts, lbl, color_key=ckey, label_pos=lpos, src_id=uid, dst_id=vid)

    return c
