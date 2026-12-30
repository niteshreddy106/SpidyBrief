from __future__ import annotations

import io
from datetime import datetime
from typing import List

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from models import AuditLogEntry, BriefRecord, DNAVersionEntry

NAVY = colors.HexColor("#0B1120")
ACCENT_BLUE = colors.HexColor("#38BDF8")
GREEN = colors.HexColor("#10B981")
GREEN_BG = colors.HexColor("#ECFDF5")
AMBER = colors.HexColor("#D97706")
AMBER_BG = colors.HexColor("#FFFBEB")
CORAL = colors.HexColor("#E11D48")
CORAL_BG = colors.HexColor("#FFF1F2")
SLATE = colors.HexColor("#475569")
LIGHT_BORDER = colors.HexColor("#CBD5E1")
LIGHT_ROW = colors.HexColor("#F8FAFC")


def generate_spec_pdf(
    brief: BriefRecord,
    dna_entries: List[DNAVersionEntry],
    audit_entries: List[AuditLogEntry],
) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=0.6 * inch,
        rightMargin=0.6 * inch,
        topMargin=0.6 * inch,
        bottomMargin=0.6 * inch,
        title=f"SpidyBrief Spec — {brief.title}",
        author="Team WebWeavers (P. Nitesh Reddy & K. Lakshmi Pranitha)",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "SBTitle",
        parent=styles["Heading1"],
        fontSize=20,
        textColor=NAVY,
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "SBSubtitle",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=SLATE,
        spaceAfter=10,
    )
    section_style = ParagraphStyle(
        "SBSection",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=NAVY,
        spaceBefore=14,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "SBBody",
        parent=styles["Normal"],
        fontSize=9,
        leading=12.5,
        textColor=colors.HexColor("#1E293B"),
    )
    quote_style = ParagraphStyle(
        "SBQuote",
        parent=styles["Italic"],
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#0F766E"),
    )

    elements = []

    # Header
    elements.append(Paragraph("SPIDYBRIEF — VERIFIED PROJECT SPECIFICATION", title_style))
    elements.append(
        Paragraph(
            f"<b>Catch the Gaps. Connect the Requirements.</b> &nbsp;|&nbsp; "
            f"Code of Duty Hackathon &nbsp;|&nbsp; Team WebWeavers (P. Nitesh Reddy &amp; K. Lakshmi Pranitha)",
            subtitle_style,
        )
    )
    elements.append(HRFlowable(width="100%", thickness=1.5, color=ACCENT_BLUE, spaceAfter=10))

    # Project Metadata & KPIs
    confirmed = [r for r in brief.requirements if r.status == "CONFIRMED"]
    unclear = [r for r in brief.requirements if r.status == "UNCLEAR"]
    missing = [r for r in brief.requirements if r.status == "MISSING/TBC"]

    meta_data = [
        ["Project Title", brief.title, "Client", brief.client_name],
        ["Brief ID", brief.id, "Generated", datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")],
        ["Engine Mode", brief.engine_mode, "Total Items", str(len(brief.requirements))],
    ]
    meta_table = Table(meta_data, colWidths=[1.05 * inch, 2.55 * inch, 0.9 * inch, 2.4 * inch])
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), LIGHT_ROW),
                ("BACKGROUND", (2, 0), (2, -1), LIGHT_ROW),
                ("TEXTCOLOR", (0, 0), (-1, -1), NAVY),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.2),
                ("GRID", (0, 0), (-1, -1), 0.5, LIGHT_BORDER),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    elements.append(meta_table)
    elements.append(Spacer(1, 10))

    # Status Summary Strip
    kpi_data = [
        [
            Paragraph(f"<font color='#065F46'><b>CONFIRMED</b></font><br/><font size='13'><b>{len(confirmed)}</b></font>", body_style),
            Paragraph(f"<font color='#92400E'><b>UNCLEAR</b></font><br/><font size='13'><b>{len(unclear)}</b></font>", body_style),
            Paragraph(f"<font color='#9F1239'><b>MISSING / TBC</b></font><br/><font size='13'><b>{len(missing)}</b></font>", body_style),
            Paragraph(f"<font color='#1E293B'><b>DNA VERSIONS</b></font><br/><font size='13'><b>{len(dna_entries)}</b></font>", body_style),
        ]
    ]
    kpi_table = Table(kpi_data, colWidths=[1.725 * inch] * 4)
    kpi_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, 0), GREEN_BG),
                ("BACKGROUND", (1, 0), (1, 0), AMBER_BG),
                ("BACKGROUND", (2, 0), (2, 0), CORAL_BG),
                ("BACKGROUND", (3, 0), (3, 0), LIGHT_ROW),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("GRID", (0, 0), (-1, -1), 0.5, LIGHT_BORDER),
                ("PADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    elements.append(kpi_table)

    # Original Raw Message
    elements.append(Paragraph("01. Original Client Message (Source of Truth)", section_style))
    raw_html = brief.raw_text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\n", "<br/>")
    raw_box = Table([[Paragraph(raw_html, body_style)]], colWidths=[6.9 * inch])
    raw_box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), LIGHT_ROW),
                ("LINEBEFORE", (0, 0), (0, -1), 3, NAVY),
                ("PADDING", (0, 0), (-1, -1), 8),
                ("BOX", (0, 0), (-1, -1), 0.5, LIGHT_BORDER),
            ]
        )
    )
    elements.append(raw_box)

    # Mandate Note
    elements.append(Spacer(1, 6))
    elements.append(
        Paragraph(
            "<i>Core Mandate: Only items with an exact verbatim substring match inside the client's original message "
            "(or explicitly resolved by human decision) are marked CONFIRMED.</i>",
            quote_style,
        )
    )

    # Confirmed Requirements
    elements.append(Paragraph("02. Confirmed Requirements (Quote-Verified)", section_style))
    if confirmed:
        rows = [["ID / Ver", "Requirement", "Verbatim Citation / Resolved Spec"]]
        for r in confirmed:
            citation = f"\"{r.quote}\"" if r.quote else r.description
            if r.source == "resolved":
                citation = f"[RESOLVED OPTION] {r.description}"
            rows.append(
                [
                    Paragraph(f"<b>{r.id}</b><br/>v{r.version}", body_style),
                    Paragraph(f"<b>{r.title}</b><br/><font color='#64748B'>{r.category}</font>", body_style),
                    Paragraph(citation.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"), body_style),
                ]
            )
        t = Table(rows, colWidths=[0.85 * inch, 2.25 * inch, 3.8 * inch], repeatRows=1)
        t.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), GREEN),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, 0), 8.5),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_ROW]),
                    ("GRID", (0, 0), (-1, -1), 0.5, LIGHT_BORDER),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        elements.append(t)
    else:
        elements.append(Paragraph("No confirmed requirements yet.", body_style))

    # Unclear Requirements
    elements.append(Paragraph("03. Unclear Requirements (Pending Intent Selection)", section_style))
    if unclear:
        rows = [["ID / Timer", "Requirement & Vague Terms", "Recommended Option"]]
        for r in unclear:
            rec_opt = next((o.label for o in r.intent_options if o.recommended), "Manual review required")
            rows.append(
                [
                    Paragraph(f"<b>{r.id}</b><br/>{r.expiry_hours or 48}h clock", body_style),
                    Paragraph(f"<b>{r.title}</b><br/>{r.description}", body_style),
                    Paragraph(rec_opt, body_style),
                ]
            )
        t = Table(rows, colWidths=[0.95 * inch, 3.25 * inch, 2.7 * inch], repeatRows=1)
        t.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), AMBER),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, AMBER_BG]),
                    ("GRID", (0, 0), (-1, -1), 0.5, LIGHT_BORDER),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        elements.append(t)
    else:
        elements.append(Paragraph("All vague requirements have been resolved.", body_style))

    # Missing / TBC & Client Questions
    elements.append(Paragraph("04. Missing / TBC Gaps & Client Clarification Questions", section_style))
    if missing:
        for r in missing:
            q_list = "<br/>".join([f"&bull; {q}" for q in r.client_questions]) if r.client_questions else f"&bull; {r.description}"
            elements.append(
                Paragraph(
                    f"<font color='#BE123C'><b>[{r.id}] {r.title}</b></font> (Expiry: {r.expiry_hours or 48}h)<br/>{q_list}",
                    body_style,
                )
            )
            elements.append(Spacer(1, 5))
    else:
        elements.append(Paragraph("No missing/TBC gaps remaining.", body_style))

    # Dependency Graph Edges
    if brief.graph.edges:
        elements.append(Paragraph("05. Requirement Ripple Dependencies (NetworkX DiGraph)", section_style))
        dep_lines = [f"<b>{e.source}</b> &rarr; <b>{e.target}</b> ({e.relation})" for e in brief.graph.edges[:18]]
        elements.append(Paragraph(" &nbsp;&nbsp;|&nbsp;&nbsp; ".join(dep_lines), body_style))

    # Decision Archaeology Snippet
    if audit_entries:
        elements.append(Paragraph("06. Recent Decision Archaeology (Append-Only Audit Trail)", section_style))
        rows = [["Time (UTC)", "Actor", "Event", "Summary"]]
        for entry in audit_entries[:10]:
            ts = entry.timestamp.replace("T", " ")[:16]
            rows.append(
                [
                    Paragraph(ts, body_style),
                    Paragraph(entry.actor, body_style),
                    Paragraph(entry.event_type, body_style),
                    Paragraph(entry.message.replace("&", "&amp;").replace("<", "&lt;"), body_style),
                ]
            )
        at = Table(rows, colWidths=[1.1 * inch, 1.15 * inch, 1.3 * inch, 3.35 * inch], repeatRows=1)
        at.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT_ROW]),
                    ("GRID", (0, 0), (-1, -1), 0.5, LIGHT_BORDER),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("PADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        elements.append(at)

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()
