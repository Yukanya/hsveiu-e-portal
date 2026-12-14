"""Build SCIT Capstone 1 compliant Word document (.docx) from Markdown chapters, diagrams, and screenshots."""
from __future__ import annotations

import os
import re
import sys
from typing import Iterable

import pymupdf
from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Cm, Inches, Pt, RGBColor

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPORT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
MD_DIR = os.path.join(REPORT_DIR, "markdown")
REPO_ROOT = os.path.abspath(os.path.join(REPORT_DIR, "..", ".."))
LOGO_PATH = os.path.join(REPO_ROOT, "public", "images", "eiu-logo-full.png")
OUT_DOCX = os.path.join(REPORT_DIR, "Capstone_1_Report_HSV_EIU_EPortal_EOffice.docx")

FONT_NAME = "Times New Roman"
BLACK = RGBColor(0x00, 0x00, 0x00)
NAVY_HEX = "133F68"
ALT_ROW_HEX = "F4F7FA"
BORDER_HEX = "CBD5E1"
CODE_COLOR = RGBColor(0x0F, 0x29, 0x42)

BODY_FILES = [
    "01_chapter1_introduction.md",
    "02_chapter2_related_works.md",
    "03a_chapter3_req_dfd_uc.md",
    "03b_chapter3_behavior_arch.md",
    "03c_chapter3_database.md",
    "04_chapter4_implementation_discussion.md",
    "05_chapter5_conclusion.md",
    "06_references_appendix.md",
]


def set_run_font(run, size_pt: float, bold: bool = False, italic: bool = False, color: RGBColor = BLACK) -> None:
    run.font.name = FONT_NAME
    run.font.size = Pt(size_pt)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color
    rPr = run._r.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ("ascii", "hAnsi", "cs", "eastAsia"):
        rFonts.set(qn(f"w:{attr}"), FONT_NAME)


def configure_doc_defaults(doc: Document) -> None:
    styles_el = doc.styles.element
    docDefaults = styles_el.find(qn("w:docDefaults"))
    if docDefaults is None:
        docDefaults = OxmlElement("w:docDefaults")
        styles_el.insert(0, docDefaults)
    rPrDefault = docDefaults.find(qn("w:rPrDefault"))
    if rPrDefault is None:
        rPrDefault = OxmlElement("w:rPrDefault")
        docDefaults.append(rPrDefault)
    rPr = rPrDefault.find(qn("w:rPr"))
    if rPr is None:
        rPr = OxmlElement("w:rPr")
        rPrDefault.append(rPr)
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.insert(0, rFonts)
    for attr in ("ascii", "hAnsi", "cs", "eastAsia"):
        rFonts.set(qn(f"w:{attr}"), FONT_NAME)

    for style_name, sz, bold, align in [
        ("Normal", 12, False, WD_ALIGN_PARAGRAPH.JUSTIFY),
        ("Heading 1", 14, True, WD_ALIGN_PARAGRAPH.CENTER),
        ("Heading 2", 13, True, WD_ALIGN_PARAGRAPH.LEFT),
        ("Heading 3", 12, True, WD_ALIGN_PARAGRAPH.LEFT),
        ("Heading 4", 12, True, WD_ALIGN_PARAGRAPH.LEFT),
    ]:
        if style_name in doc.styles:
            st = doc.styles[style_name]
            st.font.name = FONT_NAME
            st.font.size = Pt(sz)
            st.font.bold = bold
            st.font.color.rgb = BLACK
            st.paragraph_format.alignment = align
            st.paragraph_format.line_spacing = 1.5
            rPr_s = st.element.get_or_add_rPr()
            rf_s = rPr_s.find(qn("w:rFonts"))
            if rf_s is None:
                rf_s = OxmlElement("w:rFonts")
                rPr_s.insert(0, rf_s)
            for attr in ("ascii", "hAnsi", "cs", "eastAsia"):
                rf_s.set(qn(f"w:{attr}"), FONT_NAME)

    normal = doc.styles["Normal"]
    normal.paragraph_format.space_before = Pt(0)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.5

    # Enable updateFields in settings.xml so Word updates TOC/LOF/LOT upon opening
    settings_el = doc.settings.element
    if settings_el.find(qn("w:updateFields")) is None:
        uf = OxmlElement("w:updateFields")
        uf.set(qn("w:val"), "true")
        settings_el.append(uf)


def setup_page(section, left_cm: float, right_cm: float, top_cm: float = 2.54, bottom_cm: float = 2.54) -> None:
    remove_cover_border(section)
    section.orientation = WD_ORIENT.PORTRAIT
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(left_cm)
    section.right_margin = Cm(right_cm)
    section.top_margin = Cm(top_cm)
    section.bottom_margin = Cm(bottom_cm)
    section.header_distance = Cm(1.25)
    section.footer_distance = Cm(1.25)


def remove_cover_border(section) -> None:
    sectPr = section._sectPr
    existing = sectPr.find(qn("w:pgBorders"))
    if existing is not None:
        sectPr.remove(existing)


def set_cover_border(section) -> None:
    remove_cover_border(section)
    sectPr = section._sectPr
    pgBorders = OxmlElement("w:pgBorders")
    pgBorders.set(qn("w:offsetFrom"), "page")
    for edge in ("top", "left", "bottom", "right"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "double")
        el.set(qn("w:sz"), "12")
        el.set(qn("w:space"), "24")
        el.set(qn("w:color"), NAVY_HEX)
        pgBorders.append(el)
    sectPr.append(pgBorders)


def clear_footer(section) -> None:
    footer = section.footer
    footer.is_linked_to_previous = False
    for p in list(footer.paragraphs):
        p.clear()


def set_footer_page_number(section, fmt: str, start: int = 1) -> None:
    footer = section.footer
    footer.is_linked_to_previous = False
    p = footer.paragraphs[0] if footer.paragraphs else footer.add_paragraph()
    p.clear()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)

    r_begin = p.add_run()
    set_run_font(r_begin, 12)
    fld1 = OxmlElement("w:fldChar")
    fld1.set(qn("w:fldCharType"), "begin")
    r_begin._r.append(fld1)

    r_instr = p.add_run()
    set_run_font(r_instr, 12)
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    r_instr._r.append(instr)

    r_sep = p.add_run()
    set_run_font(r_sep, 12)
    fld2 = OxmlElement("w:fldChar")
    fld2.set(qn("w:fldCharType"), "separate")
    r_sep._r.append(fld2)

    r_val = p.add_run("1" if fmt == "decimal" else "I")
    set_run_font(r_val, 12)

    r_end = p.add_run()
    set_run_font(r_end, 12)
    fld3 = OxmlElement("w:fldChar")
    fld3.set(qn("w:fldCharType"), "end")
    r_end._r.append(fld3)

    sectPr = section._sectPr
    existing = sectPr.find(qn("w:pgNumType"))
    if existing is not None:
        sectPr.remove(existing)
    pgNum = OxmlElement("w:pgNumType")
    pgNum.set(qn("w:fmt"), fmt)
    pgNum.set(qn("w:start"), str(start))
    sectPr.append(pgNum)


def add_field_block(doc: Document, instr_text: str, cached_lines: list[str], is_toc: bool = False) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.5

    r_b = p.add_run()
    set_run_font(r_b, 12)
    fc1 = OxmlElement("w:fldChar")
    fc1.set(qn("w:fldCharType"), "begin")
    fc1.set(qn("w:dirty"), "true")
    r_b._r.append(fc1)

    r_i = p.add_run()
    set_run_font(r_i, 12)
    it = OxmlElement("w:instrText")
    it.set(qn("xml:space"), "preserve")
    it.text = f" {instr_text} "
    r_i._r.append(it)

    r_s = p.add_run()
    set_run_font(r_s, 12)
    fc2 = OxmlElement("w:fldChar")
    fc2.set(qn("w:fldCharType"), "separate")
    r_s._r.append(fc2)

    for line in cached_lines:
        lp = doc.add_paragraph()
        lp.alignment = WD_ALIGN_PARAGRAPH.LEFT
        lp.paragraph_format.space_before = Pt(0)
        lp.paragraph_format.space_after = Pt(2)
        lp.paragraph_format.line_spacing = 1.25
        if is_toc and line.startswith("    "):
            lp.paragraph_format.left_indent = Inches(0.28)
        elif is_toc and line.startswith("  "):
            lp.paragraph_format.left_indent = Inches(0.14)
        lr = lp.add_run(line.strip())
        is_top = is_toc and not line.startswith("  ")
        set_run_font(lr, 11.5 if is_top else 11, bold=is_top)

    ep = doc.add_paragraph()
    ep.paragraph_format.space_before = Pt(0)
    ep.paragraph_format.space_after = Pt(0)
    r_e = ep.add_run()
    set_run_font(r_e, 12)
    fc3 = OxmlElement("w:fldChar")
    fc3.set(qn("w:fldCharType"), "end")
    r_e._r.append(fc3)


def add_seq_caption(doc: Document, label_kind: str, seq_num: int, title_text: str, keep_with_next: bool = False) -> None:
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4 if label_kind == "Figure" else 8)
    p.paragraph_format.space_after = Pt(8 if label_kind == "Figure" else 4)
    p.paragraph_format.line_spacing = 1.15
    p.paragraph_format.keep_with_next = keep_with_next

    r_pre = p.add_run(f"{label_kind} ")
    set_run_font(r_pre, 12, italic=True)

    r_b = p.add_run()
    set_run_font(r_b, 12, italic=True)
    fc1 = OxmlElement("w:fldChar")
    fc1.set(qn("w:fldCharType"), "begin")
    r_b._r.append(fc1)

    r_i = p.add_run()
    set_run_font(r_i, 12, italic=True)
    it = OxmlElement("w:instrText")
    it.set(qn("xml:space"), "preserve")
    it.text = f" SEQ {label_kind} \\* ARABIC "
    r_i._r.append(it)

    r_s = p.add_run()
    set_run_font(r_s, 12, italic=True)
    fc2 = OxmlElement("w:fldChar")
    fc2.set(qn("w:fldCharType"), "separate")
    r_s._r.append(fc2)

    r_num = p.add_run(str(seq_num))
    set_run_font(r_num, 12, italic=True)

    r_e = p.add_run()
    set_run_font(r_e, 12, italic=True)
    fc3 = OxmlElement("w:fldChar")
    fc3.set(qn("w:fldCharType"), "end")
    r_e._r.append(fc3)

    r_post = p.add_run(f". {title_text}")
    set_run_font(r_post, 12, italic=True)


TOKEN_RE = re.compile(r"(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|<br\s*/?>)")


def add_inline_runs(paragraph, text: str, size_pt: float = 12, base_bold: bool = False, base_italic: bool = False, base_color: RGBColor = BLACK) -> None:
    parts = TOKEN_RE.split(text)
    for part in parts:
        if not part:
            continue
        if part.startswith("<br"):
            r = paragraph.add_run()
            r.add_break()
        elif part.startswith("**") and part.endswith("**"):
            r = paragraph.add_run(part[2:-2])
            set_run_font(r, size_pt, bold=True, italic=base_italic, color=base_color)
        elif part.startswith("*") and part.endswith("*"):
            r = paragraph.add_run(part[1:-1])
            set_run_font(r, size_pt, bold=base_bold, italic=True, color=base_color)
        elif part.startswith("`") and part.endswith("`"):
            r = paragraph.add_run(part[1:-1])
            set_run_font(r, max(9.5, size_pt - 0.5), bold=base_bold, italic=base_italic, color=CODE_COLOR if base_color == BLACK else base_color)
        else:
            r = paragraph.add_run(part)
            set_run_font(r, size_pt, bold=base_bold, italic=base_italic, color=base_color)


def add_cover_page(doc: Document, with_border: bool) -> None:
    sec = doc.sections[0] if with_border else doc.add_section(WD_SECTION.NEW_PAGE)
    setup_page(sec, left_cm=2.54, right_cm=2.54, top_cm=2.3, bottom_cm=2.3)
    clear_footer(sec)
    if with_border:
        set_cover_border(sec)

    def c_para(text: str, sz: float, bold: bool = False, italic: bool = False, before: float = 0, after: float = 4, spacing: float = 1.25) -> None:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(before)
        p.paragraph_format.space_after = Pt(after)
        p.paragraph_format.line_spacing = spacing
        r = p.add_run(text)
        set_run_font(r, sz, bold=bold, italic=italic)

    c_para("EASTERN INTERNATIONAL UNIVERSITY", 14, bold=True, after=2)
    c_para("SCHOOL OF COMPUTING AND INFORMATION TECHNOLOGY", 13, bold=True, after=22)

    if os.path.exists(LOGO_PATH):
        lp = doc.add_paragraph()
        lp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        lp.paragraph_format.space_before = Pt(8)
        lp.paragraph_format.space_after = Pt(28)
        lp.add_run().add_picture(LOGO_PATH, width=Inches(2.5))

    c_para("CAPSTONE 1 REPORT", 15, bold=True, before=12, after=22)
    c_para("STUDENTS' ASSOCIATION OF", 14, bold=True, after=2)
    c_para("EASTERN INTERNATIONAL UNIVERSITY", 14, bold=True, after=2)
    c_para("E-PORTAL AND E-OFFICE", 14, bold=True, after=42)

    c_para("Truong Chau Phuoc Loc – 2331200066", 12, bold=True, after=3)
    c_para("Vu Duc Tung – 2331200132", 12, bold=True, after=3)
    c_para("Bui Nhat Linh – 2331200158", 12, bold=True, after=34)

    c_para("Department of Software Engineering", 12, italic=True, after=88)
    c_para("Ho Chi Minh City, December, 2026", 12, bold=False, after=0)


def compute_col_widths(headers: list[str], rows: list[list[str]], total_inches: float = 6.0) -> list[float]:
    ncols = len(headers)
    weights: list[float] = []
    for c_idx in range(ncols):
        h_low = headers[c_idx].strip().lower()
        if h_low in ("no.", "stt", "id", "total", "scenario", "cases"):
            weights.append(0.80)
        elif h_low in ("nullable", "default", "result"):
            weights.append(1.05)
        elif h_low in ("fr coverage", "primary scope", "domain"):
            weights.append(1.35)
        elif h_low in ("data type", "term", "subsystem", "module"):
            weights.append(1.50)
        elif h_low in ("column name", "table / column"):
            weights.append(1.85)
        else:
            avg_len = sum(len(r[c_idx]) if c_idx < len(r) else 0 for r in rows[:12]) / max(1, min(12, len(rows)))
            weights.append(max(1.2, min(4.2, 0.9 + avg_len / 22.0)))
    total_w = sum(weights)
    return [total_inches * w / total_w for w in weights]


def style_table_cell(cell, shade_hex: str | None = None) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{BORDER_HEX}"/>'
        f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="{BORDER_HEX}"/>'
        f'<w:left w:val="single" w:sz="4" w:space="0" w:color="{BORDER_HEX}"/>'
        f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{BORDER_HEX}"/>'
        f'</w:tcBorders>'
    )
    tcPr.append(tcBorders)
    tcMar = parse_xml(
        f'<w:tcMar {nsdecls("w")}>'
        f'<w:top w:w="65" w:type="dxa"/><w:bottom w:w="65" w:type="dxa"/>'
        f'<w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/>'
        f'</w:tcMar>'
    )
    tcPr.append(tcMar)
    if shade_hex:
        tcPr.append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{shade_hex}"/>'))
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER


def render_markdown_table(doc: Document, headers: list[str], rows: list[list[str]], font_sz: float = 10.0) -> None:
    ncols = len(headers)
    widths = compute_col_widths(headers, rows, 6.0)
    tbl = doc.add_table(rows=1 + len(rows), cols=ncols)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False

    # Header row
    hdr_row = tbl.rows[0]
    trPr = hdr_row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:tblHeader"))
    trPr.append(OxmlElement("w:cantSplit"))
    for j, h_text in enumerate(headers):
        cell = hdr_row.cells[j]
        cell.width = Inches(widths[j])
        style_table_cell(cell, NAVY_HEX)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if h_text.strip().lower() in ("no.", "id", "total", "nullable", "result", "cases") else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.15
        add_inline_runs(p, h_text.strip(), size_pt=font_sz, base_bold=True, base_color=RGBColor(0xFF, 0xFF, 0xFF))

    for i, row_vals in enumerate(rows):
        row = tbl.rows[i + 1]
        row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        shade = ALT_ROW_HEX if i % 2 == 1 else None
        for j in range(ncols):
            val = row_vals[j].strip() if j < len(row_vals) else ""
            cell = row.cells[j]
            cell.width = Inches(widths[j])
            style_table_cell(cell, shade)
            p = cell.paragraphs[0]
            h_low = headers[j].strip().lower()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if h_low in ("no.", "total", "nullable", "result", "cases") else WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.15
            add_inline_runs(p, val, size_pt=font_sz)

    sp = doc.add_paragraph()
    sp.paragraph_format.space_before = Pt(0)
    sp.paragraph_format.space_after = Pt(4)
    sp.paragraph_format.line_spacing = 1.0


def parse_md_table(lines: list[str], start_idx: int) -> tuple[list[str], list[list[str]], int]:
    def split_row(raw: str) -> list[str]:
        inner = raw.strip().strip("|")
        return [c.strip() for c in inner.split("|")]

    headers = split_row(lines[start_idx])
    idx = start_idx + 2  # skip separator row |---|---|
    rows: list[list[str]] = []
    while idx < len(lines) and lines[idx].strip().startswith("|"):
        rows.append(split_row(lines[idx]))
        idx += 1
    return headers, rows, idx


def add_heading(doc: Document, level: int, text: str, page_break_before: bool = False) -> None:
    style_name = f"Heading {level}"
    p = doc.add_paragraph(style=style_name)
    p.paragraph_format.keep_with_next = True
    if level == 1:
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.page_break_before = page_break_before
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(12)
        r = p.add_run(text.upper())
        set_run_font(r, 14, bold=True)
    elif level == 2:
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after = Pt(6)
        r = p.add_run(text)
        set_run_font(r, 13, bold=True)
    elif level == 3:
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(4)
        r = p.add_run(text)
        set_run_font(r, 12, bold=True)
    else:
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after = Pt(3)
        r = p.add_run(text)
        set_run_font(r, 12, bold=True)


def add_figure(doc: Document, img_rel_path: str, caption_text: str, fig_num: int) -> None:
    abs_img = os.path.normpath(os.path.join(MD_DIR, img_rel_path))
    if not os.path.exists(abs_img):
        raise FileNotFoundError(f"Missing figure asset: {abs_img}")
    pix = pymupdf.Pixmap(abs_img)
    px_w, px_h = pix.width, pix.height
    max_w, max_h = 6.0, 6.6
    scale = min(max_w / px_w, max_h / px_h)
    draw_w = px_w * scale
    draw_h = px_h * scale

    img_p = doc.add_paragraph()
    img_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    img_p.paragraph_format.space_before = Pt(6)
    img_p.paragraph_format.space_after = Pt(2)
    img_p.paragraph_format.line_spacing = 1.0
    img_p.paragraph_format.keep_with_next = True
    img_p.add_run().add_picture(abs_img, width=Inches(draw_w), height=Inches(draw_h))

    clean_title = re.sub(r"^Figure\s+\d+\.\s*", "", caption_text).strip()
    add_seq_caption(doc, "Figure", fig_num, clean_title, keep_with_next=False)


def render_markdown_stream(doc: Document, md_text: str, first_h1_no_break: bool = True, is_reference_section: bool = False) -> None:
    lines = md_text.splitlines()
    i = 0
    seen_h1 = False
    in_references = is_reference_section

    while i < len(lines):
        raw = lines[i]
        s = raw.strip()
        if not s:
            i += 1
            continue

        # Headings
        if s.startswith("# "):
            title = s[2:].strip()
            in_references = title.upper() == "REFERENCES"
            pb = False if (not seen_h1 and first_h1_no_break) else True
            seen_h1 = True
            add_heading(doc, 1, title, page_break_before=pb)
            i += 1
            continue
        if s.startswith("## "):
            in_references = False
            add_heading(doc, 2, s[3:].strip())
            i += 1
            continue
        if s.startswith("### "):
            add_heading(doc, 3, s[4:].strip())
            i += 1
            continue
        if s.startswith("#### "):
            add_heading(doc, 4, s[5:].strip())
            i += 1
            continue

        # Image: ![Figure N. Title](path)
        m_img = re.match(r"^!\[(.+)\]\(([^()]+)\)$", s)
        if m_img:
            cap = m_img.group(1).strip()
            path = m_img.group(2).strip()
            m_num = re.match(r"^Figure\s+(\d+)\.\s*(.+)$", cap)
            fnum = int(m_num.group(1)) if m_num else 0
            ftitle = m_num.group(2) if m_num else cap
            add_figure(doc, path, ftitle, fnum)
            i += 1
            continue

        # Table caption: **Table N. Title**
        m_tcap = re.match(r"^\*\*Table\s+(\d+)\.\s+(.+)\*\*$", s)
        if m_tcap:
            tnum = int(m_tcap.group(1))
            ttitle = m_tcap.group(2).strip()
            add_seq_caption(doc, "Table", tnum, ttitle, keep_with_next=True)
            i += 1
            continue

        # Markdown Table
        if s.startswith("|") and i + 1 < len(lines) and re.match(r"^\|[\s:|-]+\|$", lines[i + 1].strip()):
            headers, rows, next_i = parse_md_table(lines, i)
            render_markdown_table(doc, headers, rows, font_sz=9.8 if len(headers) >= 5 else 10.5)
            i = next_i
            continue

        # Bullet list level 1 (- ) or level 2 (  + or   - )
        if raw.startswith("- "):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.left_indent = Inches(0.5)
            p.paragraph_format.first_line_indent = Inches(-0.18)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.line_spacing = 1.5
            r_b = p.add_run("- ")
            set_run_font(r_b, 12)
            add_inline_runs(p, raw[2:].strip(), size_pt=12)
            i += 1
            continue
        if raw.startswith("  + ") or raw.startswith("  - "):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.left_indent = Inches(0.85)
            p.paragraph_format.first_line_indent = Inches(-0.18)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.line_spacing = 1.5
            r_b = p.add_run("+ ")
            set_run_font(r_b, 12)
            add_inline_runs(p, raw[4:].strip(), size_pt=12)
            i += 1
            continue

        # Ordered list (1. ...)
        m_ord = re.match(r"^(\d+\.)\s+(.+)$", s)
        if m_ord:
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.left_indent = Inches(0.45)
            p.paragraph_format.first_line_indent = Inches(-0.25)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.line_spacing = 1.5
            r_num = p.add_run(m_ord.group(1) + " ")
            set_run_font(r_num, 12, bold=True)
            add_inline_runs(p, m_ord.group(2).strip(), size_pt=12)
            i += 1
            continue

        # Reference entries ([1] ...)
        if in_references and re.match(r"^\[\d+\]\s+", s):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.left_indent = Inches(0.45)
            p.paragraph_format.first_line_indent = Inches(-0.45)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.line_spacing = 1.5
            add_inline_runs(p, s, size_pt=12)
            i += 1
            continue

        # Regular paragraph (merge consecutive plain lines)
        para_lines = [s]
        i += 1
        while i < len(lines):
            nxt = lines[i].strip()
            if (
                not nxt
                or nxt.startswith("#")
                or nxt.startswith("![")
                or nxt.startswith("**Table ")
                or nxt.startswith("|")
                or lines[i].startswith("- ")
                or lines[i].startswith("  + ")
                or lines[i].startswith("  - ")
                or re.match(r"^\d+\.\s+", nxt)
                or (in_references and re.match(r"^\[\d+\]\s+", nxt))
            ):
                break
            para_lines.append(nxt)
            i += 1
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(6)
        p.paragraph_format.line_spacing = 1.5
        add_inline_runs(p, " ".join(para_lines), size_pt=12)


def collect_index_entries(body_md: str) -> tuple[list[str], list[str], list[str]]:
    toc_lines: list[str] = [
        "ABSTRACT",
        "ACKNOWLEDGEMENT",
        "TABLE OF CONTENTS",
        "LIST OF FIGURES",
        "LIST OF TABLES",
        "LIST OF ABBREVIATIONS",
    ]
    fig_lines: list[str] = []
    tbl_lines: list[str] = []
    for line in body_md.splitlines():
        s = line.strip()
        if s.startswith("# "):
            toc_lines.append(s[2:].strip().upper())
        elif s.startswith("## "):
            toc_lines.append("  " + s[3:].strip())
        elif s.startswith("### "):
            toc_lines.append("    " + s[4:].strip())
        m_img = re.match(r"^!\[(Figure\s+\d+\..+)\]\([^()]+\)$", s)
        if m_img:
            fig_lines.append(m_img.group(1).strip())
        m_tbl = re.match(r"^\*\*(Table\s+\d+\..+)\*\*$", s)
        if m_tbl:
            tbl_lines.append(m_tbl.group(1).strip())
    return toc_lines, fig_lines, tbl_lines


def split_front_matter(fm_text: str) -> tuple[str, str, str]:
    abs_match = re.search(r"# ABSTRACT\s*(.*?)(?=# ACKNOWLEDGEMENT)", fm_text, re.S)
    ack_match = re.search(r"# ACKNOWLEDGEMENT\s*(.*?)(?=# LIST OF ABBREVIATIONS)", fm_text, re.S)
    abbr_match = re.search(r"# LIST OF ABBREVIATIONS\s*(.*)$", fm_text, re.S)
    return (
        abs_match.group(1).strip() if abs_match else "",
        ack_match.group(1).strip() if ack_match else "",
        abbr_match.group(1).strip() if abbr_match else "",
    )


def main() -> None:
    doc = Document()
    configure_doc_defaults(doc)

    # Read Markdown inputs
    with open(os.path.join(MD_DIR, "00_front_matter.md"), "r", encoding="utf-8") as f:
        fm_raw = f.read()
    abs_md, ack_md, abbr_md = split_front_matter(fm_raw)

    body_parts = []
    for fname in BODY_FILES:
        with open(os.path.join(MD_DIR, fname), "r", encoding="utf-8") as f:
            body_parts.append(f.read().strip())
    body_md = "\n\n".join(body_parts)

    toc_entries, fig_entries, tbl_entries = collect_index_entries(body_md)

    # Section 1: Outer Cover Page 1 (with border, no page number)
    add_cover_page(doc, with_border=True)

    # Section 2: Inner Cover Page 2 (no border, no page number)
    add_cover_page(doc, with_border=False)

    # Section 3: Front Matter (Roman numerals I - VI)
    sec_fm = doc.add_section(WD_SECTION.NEW_PAGE)
    setup_page(sec_fm, left_cm=3.0, right_cm=2.0)
    set_footer_page_number(sec_fm, fmt="upperRoman", start=1)

    add_heading(doc, 1, "ABSTRACT", page_break_before=False)
    render_markdown_stream(doc, abs_md, first_h1_no_break=False)

    add_heading(doc, 1, "ACKNOWLEDGEMENT", page_break_before=True)
    render_markdown_stream(doc, ack_md, first_h1_no_break=False)

    add_heading(doc, 1, "TABLE OF CONTENTS", page_break_before=True)
    add_field_block(doc, 'TOC \\o "1-3" \\h \\z \\u', toc_entries, is_toc=True)

    add_heading(doc, 1, "LIST OF FIGURES", page_break_before=True)
    add_field_block(doc, 'TOC \\h \\z \\c "Figure"', fig_entries, is_toc=False)

    add_heading(doc, 1, "LIST OF TABLES", page_break_before=True)
    add_field_block(doc, 'TOC \\h \\z \\c "Table"', tbl_entries, is_toc=False)

    add_heading(doc, 1, "LIST OF ABBREVIATIONS", page_break_before=True)
    render_markdown_stream(doc, abbr_md, first_h1_no_break=False)

    # Section 4: Main Report Body, References & Appendix (Arabic numerals 1..N)
    sec_body = doc.add_section(WD_SECTION.NEW_PAGE)
    setup_page(sec_body, left_cm=3.0, right_cm=2.0)
    set_footer_page_number(sec_body, fmt="decimal", start=1)

    render_markdown_stream(doc, body_md, first_h1_no_break=True)

    doc.save(OUT_DOCX)
    size_mb = os.path.getsize(OUT_DOCX) / (1024 * 1024)
    print(f"Saved {OUT_DOCX} ({size_mb:.2f} MB) | Figures: {len(fig_entries)} | Tables: {len(tbl_entries)}")


if __name__ == "__main__":
    main()
