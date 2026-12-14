"""Automated OOXML, SCIT formatting, diagram geometry, and prose hygiene verifier."""
from __future__ import annotations

import glob
import os
import re
import sys
import zipfile
from lxml import etree
from docx import Document
from docx.oxml.ns import qn

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import verify_diagrams

REPORT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
MD_DIR = os.path.join(REPORT_DIR, "markdown")
DOCX_PATH = os.path.join(REPORT_DIR, "Capstone_1_Report_HSV_EIU_EPortal_EOffice.docx")

BANNED_AI_PHRASES = [
    r"\bdelve\b",
    r"\btapestry\b",
    r"\bpivotal\b",
    r"\bnot just\b",
    r"\brobust\b",
    r"\bseamless\b",
    r"\bleverage\b",
    r"\btestament\b",
    r"\blandscape\b",
    r"\bserves as\b",
    r"\bcrucial\b",
    r"\bunderscor",
    r"\bshowcas",
    r"\bfurthermore\b",
    r"\bmoreover\b",
    r"\bparamount\b",
    r"\bmeticulous",
    r"\bholistic\b",
    r"\bcutting-edge\b",
    r"\bempower",
    r"\bcornerstone\b",
]

INTERNAL_LEAK_PATTERNS = [
    r"GEMINI_RULES",
    r"AGENTS\.md",
    r"01_PRD",
    r"02_DESIGN",
    r"03_DATABASE",
    r"04_EOFFICE_SPEC",
    r"src/lib",
    r"src/types",
    r"src/app",
    r"\btests/",
    r"\.test\.mts",
    r"domain-utils\.ts",
    r"member-card\.ts",
    r"npm test",
    r"tsc --noEmit",
    r"calculateEffectiveSv5tGpa",
    r"sanitizeRichHtml",
    r"escapeCsvCell",
    r"\bcanOperate\b",
    r"\bvitest\b",
    r"\bplaywright\b",
    r"\bantigravity\b",
    r"\bcodex\b",
]


def main() -> int:
    # 0. Verify all 48 diagrams first
    diag_rc = verify_diagrams.main()
    assert diag_rc == 0, "Diagram verification failed!"

    if not os.path.exists(DOCX_PATH):
        print(f"FAIL: Missing output docx at {DOCX_PATH}")
        return 1

    # 1. Verify Markdown sources for bold-colon list/paragraph templates
    md_bold_colon_hits = []
    for p in sorted(glob.glob(os.path.join(MD_DIR, "*.md"))):
        txt = open(p, encoding="utf-8").read()
        for ln_no, ln in enumerate(txt.splitlines(), 1):
            s = ln.strip()
            if not s or s.startswith("#") or s.startswith("|") or s.startswith("![") or s.startswith("**Table "):
                continue
            if re.match(r"^(?:[-*]|\d+\.)?\s*\*\*[^*\n]{2,90}:?\*\*:?\s+\S", s) and (":" in s[:95]):
                md_bold_colon_hits.append((os.path.basename(p), ln_no, s[:100]))
    assert not md_bold_colon_hits, f"Found bold-colon patterns in Markdown: {md_bold_colon_hits[:5]}"
    print("PASS: Zero bold-colon list/paragraph templates across all 9 Markdown files.")

    size_mb = os.path.getsize(DOCX_PATH) / (1024 * 1024)
    print(f"File size: {size_mb:.2f} MB")
    assert size_mb < 80.0, f"Document exceeds 80 MB ({size_mb:.2f} MB)"

    doc = Document(DOCX_PATH)

    # 2. Verify exact 4 Word sections and page numbering
    assert len(doc.sections) == 4, f"Expected 4 sections, found {len(doc.sections)}"
    s0_borders = doc.sections[0]._sectPr.find(qn("w:pgBorders"))
    s1_borders = doc.sections[1]._sectPr.find(qn("w:pgBorders"))
    assert s0_borders is not None, "Section 1 missing cover pgBorders"
    assert s1_borders is None, "Section 2 should NOT have cover pgBorders"

    pg2 = doc.sections[2]._sectPr.find(qn("w:pgNumType"))
    pg3 = doc.sections[3]._sectPr.find(qn("w:pgNumType"))
    assert pg2 is not None and pg2.get(qn("w:fmt")) == "upperRoman" and pg2.get(qn("w:start")) == "1", "Section 3 must use upperRoman starting at 1"
    assert pg3 is not None and pg3.get(qn("w:fmt")) == "decimal" and pg3.get(qn("w:start")) == "1", "Section 4 must use decimal starting at 1"
    print("PASS: 4 Word sections, cover border scope, and Roman/Arabic page numbering verified.")

    # 3. Verify updateFields in word/settings.xml and media count in zip
    with zipfile.ZipFile(DOCX_PATH, "r") as zf:
        settings_xml = etree.fromstring(zf.read("word/settings.xml"))
        uf = settings_xml.find(qn("w:updateFields"))
        assert uf is not None and uf.get(qn("w:val")) == "true", "settings.xml missing updateFields=true"

        media = [n for n in zf.namelist() if n.startswith("word/media/")]
        for m in media:
            assert zf.getinfo(m).file_size > 0, f"Empty media file {m}"
        print(f"PASS: updateFields=true verified; {len(media)} non-empty media files embedded.")

    # 4. Verify 100% Times New Roman, Headings, Figures, Tables, and zero prohibited patterns
    non_tnr = []
    h1_titles = []
    full_text_chunks = []
    outside_refs_chunks = []
    in_references = False

    for p in doc.paragraphs:
        txt = p.text
        if p.style and p.style.name == "Heading 1" and txt.strip():
            h1_up = txt.strip()
            h1_titles.append(h1_up)
            in_references = (h1_up.upper() == "REFERENCES")
        full_text_chunks.append(txt)
        if not in_references:
            outside_refs_chunks.append(txt)
        for r in p.runs:
            fname = r.font.name
            if fname is not None and fname != "Times New Roman":
                non_tnr.append((fname, r.text[:40]))

    for t in doc.tables:
        for row in t.rows:
            for cell in row.cells:
                for p in cell.paragraphs:
                    full_text_chunks.append(p.text)
                    outside_refs_chunks.append(p.text)
                    for r in p.runs:
                        fname = r.font.name
                        if fname is not None and fname != "Times New Roman":
                            non_tnr.append((fname, r.text[:40]))

    assert not non_tnr, f"Found non-Times New Roman fonts: {non_tnr[:5]}"
    print("PASS: 100% Times New Roman font compliance verified across all paragraphs and tables.")

    expected_h1 = [
        "ABSTRACT",
        "ACKNOWLEDGEMENT",
        "TABLE OF CONTENTS",
        "LIST OF FIGURES",
        "LIST OF TABLES",
        "LIST OF ABBREVIATIONS",
        "CHAPTER 1. INTRODUCTION",
        "CHAPTER 2. RELATED WORKS",
        "CHAPTER 3. PROPOSED APPROACH, SYSTEM ANALYSIS, AND DESIGN",
        "CHAPTER 4. SYSTEM IMPLEMENTATION, APPLICATION SCREENS, AND DISCUSSION",
        "CHAPTER 5. CONCLUSION AND FUTURE WORKS",
        "REFERENCES",
        "APPENDIX",
    ]
    assert h1_titles == expected_h1, f"H1 mismatch!\nExpected: {expected_h1}\nFound:    {h1_titles}"
    print("PASS: All 13 Heading 1 sections present in exact SCIT Capstone 1 order.")

    # 5. Verify Figure 1..98 and Table 1..49 sequence
    fig_nums = []
    tbl_nums = []
    for p in doc.paragraphs:
        t = p.text.strip()
        xml_str = p._p.xml
        if "SEQ Figure" in xml_str:
            mf = re.match(r"^Figure\s+(\d+)\.\s+", t)
            if mf:
                fig_nums.append(int(mf.group(1)))
        if "SEQ Table" in xml_str:
            mt = re.match(r"^Table\s+(\d+)\.\s+", t)
            if mt:
                tbl_nums.append(int(mt.group(1)))

    assert fig_nums == list(range(1, 99)), f"Figure numbering error: count={len(fig_nums)}, first/last={fig_nums[:3]}..{fig_nums[-3:]}"
    assert tbl_nums == list(range(1, 50)), f"Table numbering error: count={len(tbl_nums)}, first/last={tbl_nums[:3]}..{tbl_nums[-3:]}"
    print("PASS: Sequential Figure 1..98 and Table 1..49 verified with zero gaps.")

    # 6. Zero em-dashes, zero ampersands, zero internal repo/AI leaks, zero QĐ/TB outside References, zero AI slop
    combined = "\n".join(full_text_chunks)
    outside_refs = "\n".join(outside_refs_chunks)

    assert "—" not in combined, f"Found em-dash (—) in compiled .docx near: {combined[combined.find('—')-25:combined.find('—')+25]!r}"
    assert "&" not in combined, f"Found ampersand (&) in compiled .docx near: {combined[combined.find('&')-25:combined.find('&')+25]!r}"

    qd_hits = re.findall(r"(?:QĐ|TB|\bDecision\s+(?:23|24|28|41)\b|\bNotice\s+04\b)", outside_refs)
    assert not qd_hits, f"Found QĐ/TB references outside REFERENCES: {qd_hits[:5]}"

    leak_hits = []
    for pat in INTERNAL_LEAK_PATTERNS:
        m = re.search(pat, combined, re.IGNORECASE)
        if m:
            leak_hits.append((pat, combined[max(0, m.start()-20):min(len(combined), m.end()+20)].replace("\n", " ")))
    assert not leak_hits, f"Found internal repo/AI file leaks: {leak_hits[:5]}"

    ai_hits = []
    for pat in BANNED_AI_PHRASES:
        m = re.search(pat, combined, re.IGNORECASE)
        if m:
            ai_hits.append((pat, combined[max(0, m.start()-25):min(len(combined), m.end()+25)].replace("\n", " ")))
    assert not ai_hits, f"Found banned AI-tell phrases: {ai_hits[:5]}"

    print("PASS: Zero em-dashes, zero ampersands, zero QĐ/TB outside References, zero repo leaks, and zero banned AI phrases verified.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
