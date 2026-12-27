import html
import re
from fpdf import FPDF


def _latin1_safe(text: str) -> str:
    """Replace common Unicode symbols with clean ASCII equivalents for built-in PDF fonts."""
    replacements = {
        "\u2192": "->",
        "\u2190": "<-",
        "\u21d2": "=>",
        "\u2264": "<=",
        "\u2265": ">=",
        "\u2260": "!=",
        "\u2022": "*",
        "\u2013": "-",
        "\u2014": "--",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u03b1": "alpha",
        "\u03b8": "theta",
        "\u03c3": "sigma",
        "\u03a9": "Omega",
        "\u0398": "Theta",
        "\u03b5": "epsilon",
        "\u00b7": "*",
        "\u2202": "d",
    }
    for k, v in replacements.items():
        text = text.replace(k, v)
    return text.encode("latin-1", "replace").decode("latin-1")


class _MaterialPDF(FPDF):
    def __init__(self, course_title: str, topic_name: str):
        super().__init__()
        self.course_title = _latin1_safe(course_title)
        self.topic_name = _latin1_safe(topic_name)

    def header(self):
        self.set_font("Helvetica", "B", 9)
        self.set_text_color(100, 116, 139)
        self.cell(0, 8, f"Acadex Study Material  |  {self.course_title}  |  {self.topic_name}", align="L")
        self.ln(10)

    def footer(self):
        self.set_y(-15)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(148, 163, 184)
        self.cell(0, 10, f"Page {self.page_no()}/{{nb}}", align="C")


def build_material_pdf(title: str, course_title: str, topic_name: str, content_text: str) -> bytes:
    pdf = _MaterialPDF(course_title=course_title, topic_name=topic_name)
    pdf.alias_nb_pages()
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.add_page()

    # Title Banner
    pdf.set_fill_color(30, 27, 75)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font("Helvetica", "B", 15)
    pdf.multi_cell(0, 10, _latin1_safe(title), fill=True)
    pdf.ln(3)

    pdf.set_text_color(79, 70, 229)
    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(0, 7, _latin1_safe(f"Course: {course_title}   |   Topic: {topic_name}"), ln=True)
    pdf.ln(4)

    lines = (content_text or "").splitlines()
    for line in lines:
        safe_line = _latin1_safe(line)
        stripped = safe_line.strip()
        if not stripped:
            pdf.ln(3)
            continue

        # Section heading (e.g., "1. FORMAL DEFINITIONS" or "2. ARCHITECTURE DIAGRAM")
        pdf.set_x(pdf.l_margin)
        if re.match(r"^\d+\.\s+[A-Z0-9\s,&/\-:]+$", stripped):
            pdf.ln(3)
            pdf.set_x(pdf.l_margin)
            pdf.set_font("Helvetica", "B", 12)
            pdf.set_text_color(30, 41, 59)
            pdf.multi_cell(pdf.epw, 7, stripped)
            pdf.set_draw_color(203, 213, 225)
            pdf.line(pdf.l_margin, pdf.get_y(), pdf.l_margin + pdf.epw, pdf.get_y())
            pdf.ln(2)
        elif any(sym in safe_line for sym in ["-->", "---", "|", "===", "+--", "[IF:", "[1."]):
            # Monospace diagram / flowchart line
            pdf.set_font("Courier", "", 8.5)
            pdf.set_text_color(15, 23, 42)
            pdf.multi_cell(pdf.epw, 5, safe_line)
        else:
            pdf.set_font("Helvetica", "", 10)
            pdf.set_text_color(51, 65, 85)
            pdf.multi_cell(pdf.epw, 6, safe_line)

    return bytes(pdf.output())


def build_material_doc(title: str, course_title: str, topic_name: str, content_text: str) -> bytes:
    escaped_title = html.escape(title)
    escaped_course = html.escape(course_title)
    escaped_topic = html.escape(topic_name)
    escaped_body = html.escape(content_text or "").replace("\n", "<br/>")
    doc_html = (
        "<html><head><meta charset='utf-8'/>"
        "<style>body{font-family:Calibri,Arial,sans-serif;line-height:1.6;color:#1e293b;margin:36px;}"
        "h1{color:#1e1b4b;border-bottom:2px solid #4f46e5;padding-bottom:8px;}"
        ".meta{color:#4f46e5;font-weight:bold;margin-bottom:20px;}"
        ".content{font-family:Consolas,'Courier New',monospace;white-space:pre-wrap;font-size:11pt;}</style>"
        f"</head><body><h1>{escaped_title}</h1>"
        f"<div class='meta'>Course: {escaped_course} | Topic: {escaped_topic}</div>"
        f"<div class='content'>{escaped_body}</div></body></html>"
    )
    return doc_html.encode("utf-8")
