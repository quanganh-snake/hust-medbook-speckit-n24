"""Dựng slide Day 3 · Activity 1 theo slide-plan.md.

Chạy:  python3 build_slides.py   →  day3-activity1-dev.pptx (cùng thư mục)
Ảnh demo nằm ở assets/ (chụp từ app chạy trên CSDL medbook_test).
"""
from pathlib import Path
import re

from lxml import etree
from PIL import Image
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_LABEL_POSITION
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

HERE = Path(__file__).resolve().parent
ASSETS = HERE / "assets"
OUT = HERE / "day3-activity1-dev.pptx"

# Bảng màu lấy từ public/styles.css (giao diện sáng của MedBook).
BRAND = RGBColor(0x0D, 0x6E, 0x66)
BRAND_TINT = RGBColor(0xE3, 0xF0, 0xEE)
BRAND_LINE = RGBColor(0xB9, 0xD9, 0xD4)
INK = RGBColor(0x0D, 0x1B, 0x2A)
MUTED = RGBColor(0x6B, 0x7C, 0x8F)
LINE = RGBColor(0xDF, 0xE5, 0xEC)
BG = RGBColor(0xEE, 0xF1, 0xF5)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
OK, OK_TINT = RGBColor(0x12, 0x73, 0x4A), RGBColor(0xE2, 0xF1, 0xE9)
WARN, WARN_TINT = RGBColor(0x8A, 0x5A, 0x00), RGBColor(0xFA, 0xEF, 0xD9)
BAD, BAD_TINT = RGBColor(0xA5, 0x2A, 0x1D), RGBColor(0xFB, 0xE8, 0xE5)
CODE_BG = RGBColor(0x11, 0x1A, 0x23)
CODE_FG = RGBColor(0xE7, 0xEE, 0xF5)
CODE_ADD = RGBColor(0x7E, 0xE0, 0xB0)
CODE_DEL = RGBColor(0xF2, 0x9B, 0x90)
CODE_DIM = RGBColor(0x83, 0x97, 0xA9)

FONT = "Arial"
MONO = "Courier New"  # có sẵn trên PowerPoint, Keynote, Google Slides, LibreOffice
FOOTER = "MedBook · Day 3 – Activity 1 · Nhóm 24"

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BLANK = prs.slide_layouts[6]
SW = 13.333


# ───────────────────────────── helpers ─────────────────────────────

def _runs(text):
    """'**đậm**' → đậm, '`mã`' → font mono. Trả về [(text, bold, mono)]."""
    out = []
    for part in re.split(r"(\*\*[^*]+\*\*|`[^`]+`)", text):
        if not part:
            continue
        if part.startswith("**"):
            out.append((part[2:-2], True, False))
        elif part.startswith("`"):
            out.append((part[1:-1], False, True))
        else:
            out.append((part, False, False))
    return out


def text(slide, x, y, w, h, paras, size=14, color=INK, bold=False, align=PP_ALIGN.LEFT,
         anchor=MSO_ANCHOR.TOP, space=4, font=FONT, line=None):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.02)
    tf.margin_top = tf.margin_bottom = Inches(0.02)
    _fill_tf(tf, paras, size, color, bold, align, space, font, line)
    return box


def _fill_tf(tf, paras, size, color, bold, align, space, font, line=None):
    if isinstance(paras, str):
        paras = [paras]
    for i, item in enumerate(paras):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.space_after = Pt(space)
        if line:
            p.line_spacing = line
        opts = {}
        if isinstance(item, tuple):
            item, opts = item
        for t, b, mono in _runs(item):
            r = p.add_run()
            r.text = t
            f = r.font
            base = opts.get("color", color)
            f.name = opts.get("font", font)
            f.size = Pt(opts.get("size", size))
            f.bold = b or opts.get("bold", bold)
            # `mã` trong văn bản: cùng font chữ, tô màu brand (nền tối thì giữ màu gốc).
            f.color.rgb = BRAND if mono and base not in (WHITE, BRAND_TINT, BRAND_LINE) else base


def rect(slide, x, y, w, h, fill=WHITE, border=LINE, radius=0.06, paras=None, size=13,
         color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.MIDDLE, pad=0.12,
         shape=MSO_SHAPE.ROUNDED_RECTANGLE, border_w=0.75, space=3):
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = radius
    s.shadow.inherit = False
    if fill is None:
        s.fill.background()
    else:
        s.fill.solid()
        s.fill.fore_color.rgb = fill
    if border is None:
        s.line.fill.background()
    else:
        s.line.color.rgb = border
        s.line.width = Pt(border_w)
    tf = s.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(pad)
    tf.margin_top = tf.margin_bottom = Inches(min(pad, 0.08))
    if paras is not None:
        _fill_tf(tf, paras, size, color, bold, align, space, FONT)
    return s


def arrow(slide, x1, y1, x2, y2, color=MUTED, width=1.5, dash=False, head=True):
    c = slide.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = color
    c.line.width = Pt(width)
    ln = c.line._get_or_add_ln()
    if dash:
        d = etree.SubElement(ln, qn("a:prstDash"))
        d.set("val", "dash")
    if head:
        t = etree.SubElement(ln, qn("a:tailEnd"))
        t.set("type", "triangle")
        t.set("w", "med")
        t.set("len", "med")
    return c


def table(slide, x, y, w, rows, col_w, size=11, row_h=0.32, header_fill=BRAND, header_color=WHITE,
          zebra=True, fills=None, bold_first_col=False, aligns=None, header_h=None):
    nrows, ncols = len(rows), len(rows[0])
    header_h = header_h or row_h
    gf = slide.shapes.add_table(nrows, ncols, Inches(x), Inches(y), Inches(w),
                                Inches(header_h + row_h * (nrows - 1)))
    tbl = gf.table
    tblPr = tbl._tbl.tblPr
    tblPr.set("bandRow", "0")
    tblPr.set("firstRow", "0")
    for i, cw in enumerate(col_w):
        tbl.columns[i].width = Inches(cw)
    for r in range(nrows):
        tbl.rows[r].height = Inches(header_h if r == 0 else row_h)
        for c in range(ncols):
            cell = tbl.cell(r, c)
            cell.margin_left = cell.margin_right = Inches(0.07)
            cell.margin_top = cell.margin_bottom = Inches(0.03)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            if r == 0:
                fill, color, bold = header_fill, header_color, True
            else:
                fill = (fills or {}).get((r, c)) or (fills or {}).get(r) or (BG if zebra and r % 2 == 0 else WHITE)
                color, bold = INK, bold_first_col and c == 0
            cell.fill.solid()
            cell.fill.fore_color.rgb = fill
            tf = cell.text_frame
            tf.word_wrap = True
            val = rows[r][c]
            al = (aligns or {}).get(c, PP_ALIGN.LEFT)
            _fill_tf(tf, val if isinstance(val, list) else [val], size, color, bold, al, 0, FONT)
    return gf


def image(slide, path, x, y, w, h, border=True, align="center"):
    iw, ih = Image.open(path).size
    scale = min(w / iw, h / ih)
    pw, ph = iw * scale, ih * scale
    px = x + (w - pw) / 2 if align == "center" else x
    py = y + (h - ph) / 2
    pic = slide.shapes.add_picture(str(path), Inches(px), Inches(py), Inches(pw), Inches(ph))
    if border:
        pic.line.color.rgb = LINE
        pic.line.width = Pt(0.75)
    return pic


def code(slide, x, y, w, h, lines, size=10.5, title=None):
    rect(slide, x, y, w, h, fill=CODE_BG, border=None, radius=0.03)
    top = y + 0.08
    if title:
        text(slide, x + 0.15, top, w - 0.3, 0.3, title, size=10, color=CODE_DIM, bold=True)
        top += 0.3
    box = slide.shapes.add_textbox(Inches(x + 0.15), Inches(top), Inches(w - 0.3), Inches(h - (top - y) - 0.08))
    tf = box.text_frame
    tf.word_wrap = True
    for i, ln in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(0)
        color = CODE_FG
        if ln.startswith("+"):
            color = CODE_ADD
        elif ln.startswith("-"):
            color = CODE_DEL
        elif ln.lstrip().startswith("//") or ln.startswith("…"):
            color = CODE_DIM
        r = p.add_run()
        r.text = ln
        r.font.name = MONO
        r.font.size = Pt(size)
        r.font.color.rgb = color
    return box


def chip(slide, x, y, label, fill=BRAND_TINT, color=BRAND, w=None, size=10.5):
    w = w or (0.16 + 0.085 * len(label))
    return rect(slide, x, y, w, 0.3, fill=fill, border=None, radius=0.5, paras=[label], size=size,
                color=color, bold=True, align=PP_ALIGN.CENTER, pad=0.05)


slide_no = 0


def new_slide(section, title, star=False, notes=""):
    global slide_no
    slide_no += 1
    s = prs.slides.add_slide(BLANK)
    text(s, 0.6, 0.32, 9, 0.3, section.upper(), size=11, color=BRAND, bold=True)
    text(s, 0.6, 0.58, 11.6, 0.7, title, size=26, bold=True)
    if star:
        chip(s, SW - 1.95, 0.36, "★ bản 5 phút", fill=WARN_TINT, color=WARN, w=1.35, size=10)
    text(s, 0.6, 7.08, 8, 0.25, FOOTER, size=9, color=MUTED)
    text(s, SW - 1.4, 7.08, 0.8, 0.25, str(slide_no), size=9, color=MUTED, align=PP_ALIGN.RIGHT)
    s.notes_slide.notes_text_frame.text = notes
    return s


# ───────────────────────────── S1 — bìa ─────────────────────────────

s = prs.slides.add_slide(BLANK)
slide_no += 1
rect(s, 0, 0, SW, 7.5, fill=BRAND, border=None, shape=MSO_SHAPE.RECTANGLE)
rect(s, 0.75, 0.9, 0.5, 0.5, fill=WHITE, border=None, radius=0.2)
rect(s, 0.86, 1.06, 0.28, 0.07, fill=BRAND, border=None, radius=0.5)
rect(s, 0.86, 1.2, 0.28, 0.07, fill=BRAND, border=None, radius=0.5)
text(s, 1.4, 0.92, 6, 0.5, "MedBook", size=22, color=WHITE, bold=True, anchor=MSO_ANCHOR.MIDDLE)
text(s, 0.75, 1.9, 11, 0.4, "DAY 3 · ACTIVITY 1 — AI-ASSISTED DEVELOPMENT", size=14, color=BRAND_LINE, bold=True)
text(s, 0.75, 2.4, 11.5, 1.8, ["Danh sách chờ & tự động lấp", "khung giờ khám trống"], size=44,
     color=WHITE, bold=True, space=0, line=1.0)
text(s, 0.75, 4.15, 11, 0.5,
     "Requirement Package → Architecture Blueprint → **Development Package**", size=18, color=BRAND_TINT)
rect(s, 0.75, 4.95, 4.1, 0.45, fill=WHITE, border=None, radius=0.5,
     paras=["Quality Gate: PASS — Ready for QA"], size=13, color=BRAND, bold=True, align=PP_ALIGN.CENTER)
text(s, 0.75, 5.75, 11.5, 1.1, [
    ("Nhóm 24", {"bold": True, "size": 15}),
    "Tống Bá Quang Anh (20252602M) · Chu Đăng Tuấn (20252733M) · Hà Đăng Huy (20252600M)",
], size=14, color=WHITE, space=2)
text(s, 0.75, 6.75, 6, 0.3, "03/12/2026 · Nhánh feature/waitlist · tag day3-activity1-done", size=11, color=BRAND_LINE)
s.notes_slide.notes_text_frame.text = (
    "≈10 giây. Giới thiệu nhóm và tính năng: danh sách chờ, tự động mời bệnh nhân phù hợp nhất khi có khung giờ trống. "
    "Nói trước kết luận: Development Package đã qua Quality Gate, sẵn sàng bàn giao QA.")

# ───────────────────────────── S2 — bài toán ─────────────────────────────

s = new_slide("Mở đầu", "Bài toán & hành trình 3 bước", star=True, notes=(
    "≈30 giây. P-1, P-4 lấy từ BusinessProblem.md. Hành trình: Day 2 Activity 1 tạo Requirement Package, "
    "Day 2 Activity 2 tạo Architecture Blueprint, hôm nay Day 3 Activity 1 biến hai package đó thành code + Development Package. "
    "Phạm vi MVP = 8 User Story Must Have trong PrioritizedBacklog.md (US-05 được Human nâng từ Should lên Must)."))
rect(s, 0.6, 1.45, 5.9, 2.4, fill=BAD_TINT, border=BAD_TINT, anchor=MSO_ANCHOR.TOP, paras=[
    ("Vấn đề hiện tại", {"bold": True, "color": BAD, "size": 15}),
    "**P-1** Lịch bị hủy → khung giờ trống; staff phải **gọi / nhắn thủ công** từng bệnh nhân.",
    "**P-4** Người cần khám gấp không được ưu tiên — slot thuộc về ai đặt nhanh nhất.",
], size=14, space=6)
rect(s, 6.83, 1.45, 5.9, 2.4, fill=OK_TINT, border=OK_TINT, anchor=MSO_ANCHOR.TOP, paras=[
    ("Mục tiêu tính năng", {"bold": True, "color": OK, "size": 15}),
    "Slot trống ⇒ hệ thống **tự mời** bệnh nhân phù hợp nhất trong danh sách chờ (Khẩn › Cao › Thường).",
    "Hạn trả lời 15 phút · **không trùng lịch** · thông báo đúng người.",
], size=14, space=6)
steps = [("Day 2 · Activity 1", "Requirement Package", "BR · US · AC · Backlog", False),
         ("Day 2 · Activity 2", "Architecture Blueprint", "AD · Data · API · Rủi ro", False),
         ("Day 3 · Activity 1", "Development Package", "Code · Test · Review · Gate", True)]
for i, (k, t, d, hi) in enumerate(steps):
    x = 0.6 + i * 4.15
    rect(s, x, 4.15, 3.75, 1.15, fill=BRAND if hi else WHITE, border=BRAND if hi else LINE,
         anchor=MSO_ANCHOR.MIDDLE, paras=[
             (k, {"size": 11, "color": BRAND_LINE if hi else MUTED, "bold": True}),
             (t, {"size": 17, "bold": True, "color": WHITE if hi else INK}),
             (d, {"size": 12, "color": BRAND_TINT if hi else MUTED}),
         ], space=1)
    if i < 2:
        arrow(s, x + 3.8, 4.72, x + 4.1, 4.72, color=BRAND, width=2)
text(s, 0.6, 5.55, 12, 0.3, "PHẠM VI MVP — 8 USER STORY MUST HAVE", size=11, color=MUTED, bold=True)
us = ["US-01 Thêm vào DS chờ", "US-05 Đổi ưu tiên", "US-02 Tự động mời", "US-10 Thấy đề xuất",
      "US-11 Chấp nhận", "US-12 Từ chối", "US-03 Mời người kế", "US-04 Staff theo dõi"]
for i, u in enumerate(us):
    rect(s, 0.6 + (i % 4) * 3.05, 5.9 + (i // 4) * 0.5, 2.9, 0.4, fill=BRAND_TINT, border=None, radius=0.3,
         paras=[u], size=12, color=BRAND, bold=True, align=PP_ALIGN.CENTER, pad=0.05)

# ───────────────────────────── S3 — Requirement Package ─────────────────────────────

s = new_slide("Phần 1 · Input từ Day 2", "Input 1 — Requirement Package", notes=(
    "≈45 giây. Nguồn: bai-nop/day2/act1-requirement-package/README.md §Thống kê. "
    "Đọc phễu từ trái sang: 26 câu hỏi làm rõ (Q-01…Q-26) → 34 Business Rule → 18 User Story → 29 AC dạng Given-When-Then "
    "→ AI review tìm 23 vấn đề → backlog MoSCoW, Must = 8 US. "
    "Human chốt 35 quyết định; 2 lần khác khuyến nghị AI: D-01 thêm vai trò doctor/admin, US-05 lên Must vì liên quan an toàn người bệnh. "
    "Bên phải: mỗi loại artefact được dùng ở đâu trong Day 3."))
# Ô chữ nhật + mũi tên rời (không dùng hình chevron: phần khuyết của chevron đè lên chữ).
funnel = [("Problem", "6", "pain point"), ("Làm rõ", "26", "câu hỏi"), ("Rules", "34", "BR"),
          ("User Story", "18", "US"), ("Acceptance", "29", "AC"), ("Review", "23", "vấn đề"),
          ("Backlog", "8", "US Must")]
for i, (t, n, u) in enumerate(funnel):
    x = 0.6 + i * 1.77
    hi = i in (2, 4)
    rect(s, x, 1.45, 1.5, 1.45, fill=BRAND if hi else BRAND_TINT, border=None, radius=0.1,
         align=PP_ALIGN.CENTER, pad=0.05, paras=[
             (t, {"size": 11, "bold": True, "color": BRAND_TINT if hi else BRAND}),
             (n, {"size": 26, "bold": True, "color": WHITE if hi else INK}),
             (u, {"size": 11, "color": BRAND_TINT if hi else MUTED}),
         ], space=0)
    if i < len(funnel) - 1:
        arrow(s, x + 1.53, 2.175, x + 1.74, 2.175, color=BRAND, width=1.75)
rect(s, 0.6, 3.25, 6.15, 3.55, fill=WHITE, border=LINE, anchor=MSO_ANCHOR.TOP, paras=[
    ("Human chốt 35 quyết định (26 D + 9 OQ)", {"bold": True, "size": 15}),
    "**2 lần khác AI:** D-01 thêm vai trò `doctor` / `admin` · US-05 nâng Should → **Must**",
    "**Thông số đã chốt:**",
    "• X = 15 phút trả lời (D-10 → BR-14) · T = 2 giờ trước giờ khám (D-11 → BR-12)",
    "• Ưu tiên Khẩn › Cao › Thường, hòa thì ai vào trước (BR-11)",
    "• Thông báo trong ứng dụng; không đổi lịch (rescheduling)",
    "• Giờ slot hiểu theo UTC+7 (D-24 → BR-23)",
], size=13, space=5)
rect(s, 7.0, 3.25, 5.73, 3.55, fill=BRAND_TINT, border=None, anchor=MSO_ANCHOR.TOP, paras=[
    ("Dùng ở Day 3 như thế nào?", {"bold": True, "size": 15, "color": BRAND}),
    "**BR** → `spec.md` FR-001…026 → chú thích BR trong code",
    "**AC** → tên test: `test(\"AC-02.1: …\")`",
    "**Backlog Must** → phạm vi MVP (Team decision)",
    "**D-xx** → hằng số / cấu hình (`waitlist_settings` 15 / 120)",
    "**Review R-xx** → ràng buộc: 16 endpoint, 14 test cũ không đổi",
], size=13, space=6)

# ───────────────────────────── S4 — Architecture Blueprint ─────────────────────────────

s = new_slide("Phần 1 · Input từ Day 2", "Input 2 — Architecture Blueprint", notes=(
    "≈45 giây. Nguồn: bai-nop/day2/act2-architecture-blueprint/. "
    "Impact analysis: 13/16 endpoint không đổi; phải sửa cancelAppointment, updateSlot (lúc đó chưa có giao dịch) và bảng users; 7 rủi ro tích hợp I-1…I-7. "
    "Trade-off matrix 10 tiêu chí, tối đa 500 điểm: A đồng bộ trong giao dịch 285, B Outbox + engine trong tiến trình 370, C worker riêng 320. "
    "Chọn B. Bảng bên phải là 6 quyết định kiến trúc Human chốt. RD-03 và RD-04 Human chọn mạnh tay hơn AI."))
cd = CategoryChartData()
cd.categories = ["A · Đồng bộ trong giao dịch", "B · Outbox + Engine", "C · Worker riêng"]
cd.add_series("Điểm", (285, 370, 320))
gf = s.shapes.add_chart(XL_CHART_TYPE.BAR_CLUSTERED, Inches(0.6), Inches(1.55), Inches(5.6), Inches(2.6), cd)
ch = gf.chart
ch.has_legend = False
ch.has_title = False
plot = ch.plots[0]
plot.gap_width = 60
plot.has_data_labels = True
plot.data_labels.font.size = Pt(13)
plot.data_labels.font.bold = True
plot.data_labels.position = XL_LABEL_POSITION.OUTSIDE_END
ser = plot.series[0]
for i, pt_color in enumerate([LINE, BRAND, BRAND_LINE]):
    pt = ser.points[i]
    pt.format.fill.solid()
    pt.format.fill.fore_color.rgb = pt_color
ch.value_axis.maximum_scale = 450
ch.value_axis.visible = False
ch.value_axis.has_major_gridlines = False
ch.category_axis.tick_labels.font.size = Pt(12)
ch.category_axis.reverse_order = True
ch.font.name = FONT
text(s, 0.6, 1.3, 5.6, 0.3, "Trade-off matrix · 10 tiêu chí · tối đa 500", size=11, color=MUTED, bold=True)
rect(s, 0.6, 4.35, 5.6, 2.45, fill=WHITE, border=LINE, anchor=MSO_ANCHOR.TOP, paras=[
    ("Impact Analysis & rủi ro", {"bold": True, "size": 15}),
    "• **13/16** endpoint giữ nguyên; sửa `cancelAppointment`, `updateSlot`, `users`",
    "• Rủi ro tích hợp **I-1…7**: 2 thứ tự khóa ngược, `updateSlot` không giao dịch, chưa có tác vụ nền",
    "• **RD-01…05**: cảnh báo Khẩn (BR-33), lý do khi rút (BR-34), chế độ xả — 2 mục Human chọn khác AI",
    "• Data **8 entity** · **20 API** · 3 state machine",
], size=12.5, space=4)
table(s, 6.5, 1.35, 6.23, [
    ["AD", "Quyết định kiến trúc (Human chốt)", "Chọn"],
    ["AD-01", "**Outbox** `slot_events` **+ Offer Engine** trong tiến trình + sweeper 15 s", "B"],
    ["AD-02", "Slot đang giữ = `slots.status='booked'` + vòng `open`", "A"],
    ["AD-03", "Hết hạn ≤ 1 phút: `setInterval` 15 s + `skip locked`", "A"],
    ["AD-04", "Tài khoản bác sĩ: `users.doctor_id`", "A"],
    ["AD-05", "Thông báo in-app: bảng `notifications`, cùng giao dịch", "A"],
    ["AD-06", "**Giữ slot ngay trong giao dịch hủy** — đặt thường không chen vào", "B"],
], [0.75, 4.83, 0.65], size=12, row_h=0.62, aligns={2: PP_ALIGN.CENTER}, bold_first_col=True)
rect(s, 6.5, 5.85, 6.23, 0.95, fill=BRAND_TINT, border=None, paras=[
    "**Vì sao B:** không đổi ranh giới giao dịch và hợp đồng cũ · service không gọi service · "
    "hết hạn ≤ 1 phút mà **không thêm dependency** · tắt được bằng cờ (chế độ xả)."], size=12.5, color=INK)

# ───────────────────────────── S5 — truy vết ─────────────────────────────

s = new_slide("Phần 1 · Input từ Day 2", "Từ Day 2 → Spec Kit → code → test: truy vết một quy tắc", star=True, notes=(
    "≈40 giây. Hàng trên: hai package Day 2 được Spec Kit hóa thành các file trong specs/001-waiting-list. "
    "Hàng giữa: đi theo một quy tắc thật — hạn trả lời 15 phút. Mỗi ô là một file có thật, có thể mở ra chỉ. "
    "Hàng dưới: hai chỗ Day 3 phải bổ sung / sửa Input trước khi code (Constitution VII: tài liệu trước code)."))
arts = [("constitution.md", "8 nguyên tắc I–VIII"), ("spec.md", "26 FR · AC · SC"), ("plan.md · research.md", "R-01…09"),
        ("data-model.md", "8 entity · INV-1…6"), ("contracts/", "20 API · 4 event")]
text(s, 0.6, 1.35, 12, 0.3, "SPEC KIT HÓA (specify init → /speckit-constitution → /speckit-specify → /speckit-plan)",
     size=11, color=MUTED, bold=True)
for i, (a, b) in enumerate(arts):
    rect(s, 0.6 + i * 2.46, 1.7, 2.32, 0.85, fill=WHITE, border=LINE, align=PP_ALIGN.CENTER,
         paras=[(a, {"bold": True, "size": 13, "font": MONO}), (b, {"size": 11.5, "color": MUTED})], space=1)
text(s, 0.6, 2.85, 12, 0.3, "MỘT CHUỖI TRUY VẾT: HẠN TRẢ LỜI 15 PHÚT", size=11, color=MUTED, bold=True)
chain = [("D-10", "X = 15 phút", "HUMAN-DECISIONS"), ("BR-14", "hạn = min(gửi+X, giờ khám)", "BusinessRules"),
         ("AC-02.1", "Huy được mời, hạn 07:15", "spec.md"), ("FR-012", "Hạn trả lời MUST = …", "spec.md"),
         ("T022", "offerEngine", "tasks.md"), ("createOffer()", "least(now()+X, start)", "offerRepository.js"),
         ("Test ✓", "15 minute window", "waitlist.test.js")]
for i, (a, b, c) in enumerate(chain):
    x = 0.6 + i * 1.78
    hi = i in (5, 6)
    rect(s, x, 3.2, 1.55, 1.35, fill=BRAND if hi else BRAND_TINT, border=None, align=PP_ALIGN.CENTER, pad=0.06,
         paras=[(a, {"bold": True, "size": 13, "color": WHITE if hi else BRAND}),
                (b, {"size": 10.5, "color": WHITE if hi else INK}),
                (c, {"size": 9.5, "color": BRAND_TINT if hi else MUTED, "font": MONO})], space=2)
    if i < len(chain) - 1:
        arrow(s, x + 1.57, 3.87, x + 1.76, 3.87, color=BRAND, width=1.75)
code(s, 0.6, 4.8, 6.4, 1.95, [
    "// src/repositories/offerRepository.js — BR-14",
    "insert into offers (round_id, slot_id, entry_id,",
    "                    patient_id, expires_at)",
    "select $1, s.id, $3, $4,",
    "  least(now() + make_interval(mins => $5::int),",
    "        (s.date + s.start_time) at time zone 'Asia/Ho_Chi_Minh')",
], size=10.5)
rect(s, 7.2, 4.8, 5.53, 1.95, fill=WARN_TINT, border=None, anchor=MSO_ANCHOR.TOP, paras=[
    ("Day 3 phải bổ sung / sửa Input", {"bold": True, "color": WARN, "size": 14}),
    "• **AC-GAP:** thêm AC có mã cho 5 US Must (US-01, 04, 05, 10, 12)",
    "• **B1-1:** `data-model.md` ghi `offer_rounds.event_id`, mâu thuẫn research R-06 → sửa tài liệu **trước** "
    "code thành `slot_events.round_id` (Constitution VII)",
], size=12.5, space=5)

# ───────────────────────────── S6 — 6 bước ─────────────────────────────

s = new_slide("Phần 2 · Quy trình Day 3", "6 bước: Input → AI → Output → Human quyết định", notes=(
    "≈40 giây. Đọc theo hàng. Điểm cần nhấn: cột cuối — mỗi bước đều dừng chờ Human. "
    "AI không tự đi tiếp khi chưa có chữ ký trong file (Team decision, Approved, Developer decisions, Accept, Decision, Final decision)."))
table(s, 0.6, 1.35, 12.13, [
    ["Bước", "Input chính", "AI / lệnh", "Output (bai-nop/day3/activity1-dev/)", "Human quyết định"],
    ["1 · Plan", "spec, plan, data-model, contracts", "`/speckit-tasks`\n`/speckit-analyze`", "`tasks.md` (56 task) · `analyze-report.md` · `task-plan.md`", "Phạm vi MVP 43 task; chốt CHK004/005/009"],
    ["2 · Context", "tasks + code hiện có + constitution", "prompt", "`dev-context.md`", "**Approved** chiến lược; G-3"],
    ["3 · Implement", "dev-context + tasks.md", "`/speckit-implement` × 3 batch", "`src/` `public/` `tests/` · `coding-log.md`", "Duyệt 21 quyết định B1–B3"],
    ["4 · Test", "AC trong spec + code", "prompt", "69 test · `unit-test-report.md`", "**Accept** kết quả"],
    ["5 · Review", "`git diff main` + constitution + dev-context", "prompt", "`review-report.md` (9 vấn đề) + 3 bản sửa", "Decision 9 mục FIX NOW / TECH DEBT"],
    ["6 · Gate", "toàn bộ package + test chạy mới", "`/speckit-converge` + prompt", "`api-specification.md` · `dev-handoff.md` · `quality-gate.md`", "**PASS** — Tech Lead"],
], [1.35, 2.75, 2.0, 3.55, 2.48], size=12, row_h=0.74, bold_first_col=True)

# ───────────────────────────── S7 — task ─────────────────────────────

s = new_slide("Phần 2 · Quy trình Day 3", "Phân rã task & task được chọn", star=True, notes=(
    "≈30 giây. /speckit-tasks sinh 56 task theo 15 phase (mỗi user story một phase). "
    "/speckit-analyze lần 1: 0 CRITICAL, 2 HIGH — A1 các file test chạy song song trên cùng CSDL (sửa bằng T056 --test-concurrency=1), "
    "A2 ngưỡng cảnh báo Khẩn chưa rõ (Human chốt: nửa khoảng trả lời thực). "
    "Team decision: chỉ làm MVP P1, chia 3 batch, mỗi batch một commit."))
for i, (n, l) in enumerate([("56", "task · 15 phase"), ("0 / 2", "CRITICAL / HIGH (đã sửa)"), ("43", "task được chọn"), ("3", "batch · 3 commit")]):
    rect(s, 0.6 + i * 3.08, 1.4, 2.9, 1.1, fill=BRAND if i == 2 else BRAND_TINT, border=None, align=PP_ALIGN.CENTER,
         paras=[(n, {"size": 30, "bold": True, "color": WHITE if i == 2 else BRAND}),
                (l, {"size": 12, "color": BRAND_TINT if i == 2 else INK})], space=0)
table(s, 0.6, 2.8, 12.13, [
    ["Batch", "Task", "Nội dung", "Commit"],
    ["1", "T001–T020, T022, T056", "Setup, migration 8 bảng, repository, US-01 / US-05, Offer Engine chọn & mời", "`525fe65`"],
    ["2", "T021, T023–T034, T038–T039", "Nối hủy lịch / mở lại slot, chấp nhận / từ chối, test đồng thời, API đề xuất & thông báo", "`ce3e33f`"],
    ["3", "T035–T037, T040–T042 (+ hoàn tất T007, T008, T011)", "Hết hạn, sweeper 15 s, cảnh báo Khẩn, chế độ xả, UI staff & bệnh nhân", "`e024df9`"],
    ["Converge", "T057–T061", "T057–T058 sửa quickstart + contracts (đã làm) · T059–T061 ghi nhận TECH DEBT", "`9891286`"],
], [1.15, 3.2, 6.6, 1.18], size=12.5, row_h=0.62, bold_first_col=True)
text(s, 0.6, 6.05, 12.1, 0.8, [
    "**Ngoài phạm vi (P2 / P3):** T043–T055 — gỡ / rời danh sách chờ, staff rút đề xuất, màn hình bác sĩ & admin, lịch sử, polish."],
    size=12.5, color=MUTED)

# ───────────────────────────── S8 — Output ─────────────────────────────

s = new_slide("Phần 2 · Quy trình Day 3", "Output — Development Package", star=True, notes=(
    "≈30 giây. Đây là thứ bàn giao cho nhóm QA (Activity 2). Cột cuối cho thấy mỗi file có chữ ký Human ở đâu. "
    "api-specification.md lấy code làm nguồn sự thật, ví dụ phản hồi là đầu ra thật."))
table(s, 0.6, 1.35, 12.13, [
    ["#", "Tệp", "Nội dung chính", "Human sign-off"],
    ["1", "`task-plan.md`", "43 task, 3 batch, rủi ro, chiến lược test", "Team decision"],
    ["2", "`dev-context.md`", "Module + dòng code liên quan, BR, chiến lược khóa, ràng buộc I–VIII", "Approved"],
    ["3", "`coding-log.md`", "3 batch + Fixes from review; 21 quyết định AI", "Developer decisions × 4"],
    ["4", "`unit-test-report.md`", "Ma trận 37 AC → test, coverage, hạn chế", "Accept"],
    ["5", "`review-report.md`", "9 vấn đề, `file:line`, FIX NOW / TECH DEBT, trạng thái sửa", "Decision × 9"],
    ["6", "`api-specification.md`", "6 API mới + 2 API cũ đổi hành vi, ví dụ phản hồi thật", "—"],
    ["7", "`dev-handoff.md`", "Cách chạy, dựng tình huống, 7 vùng rủi ro, TECH DEBT", "—"],
    ["8", "`quality-gate.md`", "7 tiêu chí + bằng chứng chạy mới", "PASS — Tech Lead"],
    ["+", "`analyze-report.md`", "3 lần `/speckit-analyze` + `/speckit-converge`", "—"],
], [0.45, 2.75, 6.6, 2.33], size=12.5, row_h=0.5, aligns={0: PP_ALIGN.CENTER},
    fills={(r, 3): OK_TINT for r in (1, 2, 3, 4, 5, 8)})
text(s, 0.6, 6.55, 12.1, 0.4, "Cùng với: mã nguồn `src/` · `public/` · `tests/` — nhánh `feature/waitlist`, tag `day3-activity1-done`.",
     size=12.5, color=MUTED)

# ───────────────────────────── S9 — code tổng quan ─────────────────────────────

s = new_slide("Phần 3 · Thay đổi trong code", "Thay đổi code — tổng quan", star=True, notes=(
    "≈35 giây. Số liệu từ git diff --stat main..HEAD. Nhấn mạnh: tests chiếm gần 1/3 số dòng mới; "
    "package.json chỉ đổi script test (thêm --test-concurrency=1); tests/api.test.js không đổi một dòng."))
cd = CategoryChartData()
cd.categories = ["src/ (26 tệp)", "tests/ (3 tệp)", "public/ (6 tệp)", "server.js"]
cd.add_series("Dòng thêm", (1756, 1070, 425, 18))
gf = s.shapes.add_chart(XL_CHART_TYPE.BAR_CLUSTERED, Inches(0.6), Inches(1.75), Inches(5.3), Inches(2.55), cd)
ch = gf.chart
ch.has_legend = False
ch.has_title = False
plot = ch.plots[0]
plot.gap_width = 55
plot.has_data_labels = True
plot.data_labels.font.size = Pt(12)
plot.data_labels.font.bold = True
plot.data_labels.number_format = '"+"#,##0'
plot.data_labels.number_format_is_linked = False
plot.series[0].format.fill.solid()
plot.series[0].format.fill.fore_color.rgb = BRAND
ch.value_axis.visible = False
ch.value_axis.has_major_gridlines = False
ch.value_axis.maximum_scale = 2200
ch.category_axis.reverse_order = True
ch.category_axis.tick_labels.font.size = Pt(12)
text(s, 0.6, 1.35, 5.4, 0.4, "**36 tệp · +3 268 / −47 dòng** so với `main`", size=16)
for i, (n, l, f, c) in enumerate([("0", "dependency mới", OK_TINT, OK), ("0", "test gốc bị sửa", OK_TINT, OK),
                                  ("8", "bảng CSDL mới", BRAND_TINT, BRAND)]):
    rect(s, 0.6 + i * 1.83, 4.5, 1.73, 1.05, fill=f, border=None, align=PP_ALIGN.CENTER, pad=0.05,
         paras=[(n, {"size": 26, "bold": True, "color": c}), (l, {"size": 11.5})], space=0)
rect(s, 0.6, 5.75, 5.39, 1.05, fill=WHITE, border=LINE, anchor=MSO_ANCHOR.TOP, pad=0.1, paras=[
    ("8 bảng mới", {"bold": True, "size": 11.5}),
    "waitlist_entries · priority_changes · offer_rounds · slot_events · offers · notifications · "
    "waitlist_settings · settings_changes",
], size=10.5, color=MUTED, space=2)
table(s, 6.3, 1.35, 6.43, [
    ["Lớp", "Tạo mới", "Sửa"],
    ["Routes", "`waitlist` · `offers` · `notifications` · `_wrap`", "—"],
    ["Services", "`waitlistService` · `offerService` · **offerEngine** · `notificationService`", "`appointmentService` · `slotService`"],
    ["Repositories", "`waitlist` · `offer` · `slotEvent` · `notification` · `settings` · `patient`", "`slot` · `appointment` · `doctor`"],
    ["Hạ tầng", "`config` · `waitlistBus` · `offerSweeper` · `notificationTemplates`", "`server.js` · `migrate` · `seed` · `pool`"],
    ["CSDL", "8 bảng (ô bên trái)", "`users`: vai trò `doctor` / `admin`, `doctor_id`"],
    ["UI", "Panel danh sách chờ, đề xuất, thông báo; thẻ đề xuất đếm ngược", "`index.html` · `main.js` · `staff.js` · `patient.js` · `styles.css`"],
    ["Test", "`waitlist.test.js` (50) · `legacy-rules.test.js` (5)", "`package.json` (script test)"],
], [1.2, 3.03, 2.2], size=10.5, row_h=0.71, header_h=0.4, bold_first_col=True)

# ───────────────────────────── S10 — Blueprint → code ─────────────────────────────

s = new_slide("Phần 3 · Thay đổi trong code", "Blueprint → code thực tế", notes=(
    "≈30 giây (bỏ qua nếu thiếu giờ). Bố cục đúng 04-ComponentDesign.md: route → service → repository, service không gọi service; "
    "phối hợp giữa hủy lịch và engine qua bảng slot_events + tín hiệu waitlistBus. "
    "Bên phải: đối chiếu từng quyết định Blueprint với code."))
cols = [("Routes", ["waitlist.routes", "offers.routes", "notifications.routes", "_wrap (5xx chung)"], 0.6),
        ("Services", ["waitlistService", "offerService", "offerEngine", "notificationService", "appointmentService ✎", "slotService ✎"], 2.6),
        ("Repositories", ["waitlist · offer", "slotEvent · notification", "settings · patient", "slot ✎ · appointment ✎"], 4.6)]
for title, items, x in cols:
    text(s, x, 1.35, 1.8, 0.3, title.upper(), size=11, color=MUTED, bold=True, align=PP_ALIGN.CENTER)
    for j, it in enumerate(items):
        mod = "✎" in it
        rect(s, x, 1.7 + j * 0.62, 1.8, 0.52, fill=WARN_TINT if mod else BRAND_TINT, border=None, radius=0.15,
             paras=[it.replace(" ✎", "")], size=11, color=WARN if mod else BRAND, bold=True, align=PP_ALIGN.CENTER, pad=0.04)
for x in (2.42, 4.42):
    arrow(s, x, 2.9, x + 0.16, 2.9, color=MUTED)
rect(s, 4.6, 4.3, 1.8, 0.62, fill=INK, border=None, paras=["PostgreSQL · 8 bảng mới"], size=11, color=WHITE,
     bold=True, align=PP_ALIGN.CENTER, pad=0.04)
arrow(s, 5.5, 4.15, 5.5, 4.28, color=MUTED)
rect(s, 0.6, 5.55, 2.8, 0.85, fill=WHITE, border=BRAND, paras=[("waitlistBus", {"bold": True, "color": BRAND}),
     ("EV-03: đánh thức engine sau commit", {"size": 10.5})], size=12, align=PP_ALIGN.CENTER, space=1)
rect(s, 3.6, 5.55, 2.8, 0.85, fill=WHITE, border=BRAND, paras=[("offerSweeper", {"bold": True, "color": BRAND}),
     ("EV-04: tick() khi khởi động + mỗi 15 s", {"size": 10.5})], size=12, align=PP_ALIGN.CENTER, space=1)
chip(s, 0.6, 6.55, "mới", w=0.7)
chip(s, 1.4, 6.55, "sửa", fill=WARN_TINT, color=WARN, w=0.7)
table(s, 6.75, 1.35, 5.98, [
    ["Blueprint", "Trong code", "Trạng thái"],
    ["AD-01…06", "Outbox + engine + sweeper; slot giữ = `booked` + vòng `open`; giữ slot trong giao dịch hủy", "Đúng"],
    ["RD-01, 03, 05", "Kiểm sở hữu ở service; cảnh báo Khẩn 1 lần; chế độ xả", "Đúng"],
    ["Data model", "`event_id` → `slot_events.round_id` (B1-1, sửa tài liệu trước)", "Lệch có lý do"],
    ["AD-06 chi tiết", "Hủy lịch khi **không ai chờ** không giữ slot (review CR-01)", "Làm rõ"],
    ["RD-02", "CHECK `withdraw_reason` có trong CSDL; API-08 rút đề xuất thuộc P2", "Một phần"],
    ["RD-04", "API-20 admin waitlist-health thuộc P3", "Chưa làm"],
], [1.45, 3.33, 1.2], size=11, row_h=0.72, bold_first_col=True,
    fills={(1, 2): OK_TINT, (2, 2): OK_TINT, (3, 2): WARN_TINT, (4, 2): WARN_TINT, (5, 2): BG, (6, 2): BG})

# ───────────────────────────── S11 — luồng chính ─────────────────────────────

s = new_slide("Phần 3 · Thay đổi trong code", "Luồng chính end-to-end", star=True, notes=(
    "≈40 giây. (1)–(2): một giao dịch — lịch hủy, slot vẫn booked (giữ), mở vòng mời, ghi sự kiện outbox. "
    "(3) sau commit phát tín hiệu; mất tín hiệu thì sweeper 15 s vẫn làm. "
    "(4) engine lấy sự kiện bằng skip locked, chọn ứng viên theo BR-10/11, tạo đề xuất hạn min(now+15', giờ khám), ghi thông báo. "
    "(5)–(6) chấp nhận: khóa slot rồi khóa đề xuất — cùng thứ tự khóa với đặt lịch cũ nên không deadlock; kiểm hạn bằng đồng hồ CSDL."))
actors = ["Bệnh nhân A", "API / Service", "PostgreSQL", "Offer Engine", "Bệnh nhân B"]
xs = [1.4, 4.0, 6.6, 9.2, 11.8]
for a, x in zip(actors, xs):
    rect(s, x - 1.0, 1.3, 2.0, 0.5, fill=BRAND if a in ("Offer Engine",) else BRAND_TINT, border=None, radius=0.2,
         paras=[a], size=12, bold=True, color=WHITE if a == "Offer Engine" else BRAND, align=PP_ALIGN.CENTER, pad=0.04)
    arrow(s, x, 1.82, x, 5.75, color=LINE, width=1.25, dash=True, head=False)
msgs = [
    (0, 1, 2.3, "① POST /appointments/:id/cancel"),
    (1, 2, 2.85, "② 1 giao dịch: lịch cancelled · slot giữ booked · vòng open · slot_events"),
    (1, 3, 3.45, "③ signalWork() sau commit  (+ sweeper 15 s)"),
    (3, 2, 4.05, "④ claim event (skip locked) · chọn ứng viên BR-10/11 · offer hạn min(now+15′, giờ khám)"),
    (4, 1, 4.7, "⑤ POST /offers/:id/accept {type}"),
    (1, 2, 5.3, "⑥ khóa slot → khóa đề xuất · kiểm hạn, trùng giờ → lịch booked · vòng filled · thông báo"),
]
for a, b, y, label in msgs:
    x1, x2 = xs[a], xs[b]
    arrow(s, x1, y, x2 + (-0.05 if x2 > x1 else 0.05), y, color=BRAND, width=1.75)
    lw = max(abs(x2 - x1) + 1.6, len(label) * 0.074 + 0.3)
    lx = min(max((x1 + x2) / 2 - lw / 2, 0.6), SW - 0.6 - lw)
    text(s, lx, y - 0.36, lw, 0.32, label, size=10.5, color=INK, align=PP_ALIGN.CENTER)
rect(s, 0.6, 5.8, 12.13, 0.85, fill=WARN_TINT, border=None, paras=[
    "**Nhánh khác:** từ chối / hết hạn (sweeper) ⇒ mời người kế, không mời lại người đã từ chối trong vòng · "
    "hết ứng viên / còn < T = 2 giờ ⇒ nhả slot cho đặt thường + báo staff · staff chặn slot ⇒ hủy đề xuất, dừng vòng."],
    size=12)

# ───────────────────────────── S12 — before / after ─────────────────────────────

s = new_slide("Phần 3 · Thay đổi trong code", "Hai endpoint cũ đổi hành vi — before / after", notes=(
    "≈30 giây (bỏ qua nếu thiếu giờ). Hủy lịch: khi bật engine, thay vì luôn trả slot về available thì gọi releaseToWaitlist — "
    "có người chờ cùng chuyên khoa thì giữ slot + mở vòng, không có thì available như cũ; cả hai đều ghi slot_events. "
    "updateSlot trước đây đếm lịch rồi update ở hai lệnh rời (HT-GAP-10), nay chạy trong một giao dịch có khóa slot. "
    "Response và mọi thông báo lỗi cũ giữ nguyên — 14 test gốc + 5 test luật cũ bảo vệ điều này."))
code(s, 0.6, 1.35, 6.0, 4.45, [
    "  await appointmentRepository.updateStatus(",
    "    client, id, \"cancelled\");",
    "- await slotRepository.updateStatus(",
    "-   client, appointment.slot_id, \"available\");",
    "+ if (config.waitlistEngineEnabled) {",
    "+   await releaseToWaitlist(client, appointment.slot_id);",
    "+   signal = true;          // có người chờ ⇒ giữ slot",
    "+ } else {                 // chế độ xả: hành vi cũ",
    "+   await slotRepository.updateStatus(",
    "+     client, appointment.slot_id, \"available\");",
    "+ }",
    "  await client.query(\"commit\");",
    "+ if (signal) signalWork(); // đánh thức engine",
], size=11, title="HT-API-16 · appointmentService.cancelAppointment")
code(s, 6.73, 1.35, 6.0, 4.45, [
    "- const active = await countActiveBySlot(slotId);",
    "- const updated = await slotRepository.updateSlot(…);",
    "+ await withTransaction(async (client) => {",
    "+   const slot = await findForUpdateWithContext(…);",
    "+   const round = await findOpenRoundForUpdate(…);",
    "+   if (round) {            // slot đang giữ (BR-27)",
    "+     if (startTime || endTime || status === \"available\")",
    "+       throw httpError(409, \"Khung giờ đang được giữ…\");",
    "+     if (status === \"booked\") await stopRound(…);",
    "+     return;",
    "+   }",
    "+   … mở lại slot bị chặn ⇒ giữ + slot_events",
    "+ });",
], size=11, title="HT-API-11 · slotService.updateSlot")
for i, t in enumerate(["Response cũ **không đổi**", "Thông báo lỗi 400 / 404 / 409 cũ **giữ nguyên**",
                       "Không có ai chờ ⇒ **hành vi cũ**", "14 test gốc + 5 test luật cũ **pass**"]):
    rect(s, 0.6 + i * 3.08, 6.0, 2.9, 0.75, fill=OK_TINT, border=None, paras=[t], size=12, align=PP_ALIGN.CENTER, pad=0.08)

# ───────────────────────────── S13 — demo ─────────────────────────────

s = new_slide("Phần 4 · Demo", "Demo trực tiếp — slot trống → đề xuất → chấp nhận", star=True, notes=(
    "≈1:30–1:45. Trước buổi: docker compose up db -d; reset CSDL medbook_test bằng migrateAndSeed({reset:true}); "
    "DATABASE_URL=…/medbook_test npm start. Mở 2 cửa sổ: A staff, B ẩn danh cho bệnh nhân. "
    "KHÔNG dùng an@ (An đã có lịch Tim mạch ⇒ BR-07 chặn). Slot phải là NGÀY MAI để không vướng ngưỡng T = 2 giờ. "
    "Nếu demo lỗi: chuyển sang 2 slide ảnh dự phòng ngay sau."))
table(s, 0.6, 1.35, 12.13, [
    ["#", "Ai", "Thao tác", "Cần chỉ cho người xem"],
    ["1", "`mai.staff@`", "Thêm **Huy** (Khẩn), **Nam** (Cao) vào danh sách chờ Tim mạch", "Bảng thứ tự xét: Huy đứng trước (BR-11)"],
    ["2", "staff", "Thêm slot BS Tuấn **ngày mai** 10:00 → Chặn giờ → Mở lại", "Nhãn \"Đang giữ cho danh sách chờ\"; panel Đề xuất có 1 dòng"],
    ["3", "`huy@`", "Đăng nhập", "Thẻ đề xuất + đếm ngược 15:00 + thông báo; không thấy vị trí hàng chờ"],
    ["4", "Huy → `nam@`", "Từ chối → đăng xuất → đăng nhập Nam", "Nam nhận đề xuất ngay; Huy giữ vị trí"],
    ["5", "Nam", "Chọn Online → Chấp nhận", "Lịch \"Chờ xác nhận\"; staff (Tải lại) thấy \"đã được lấp\""],
    ["6", "terminal", "`npm test`", "`# pass 69  # fail 0`"],
], [0.45, 1.55, 4.9, 5.23], size=12.5, row_h=0.56, aligns={0: PP_ALIGN.CENTER})
code(s, 0.6, 5.45, 7.3, 1.35, [
    "docker compose up db -d",
    "node -e \"require('./server').migrateAndSeed({reset:true})…\"",
    "DATABASE_URL=…/medbook_test npm start   # :4300",
], size=11, title="Chuẩn bị trước buổi (T−10 phút)")
rect(s, 8.1, 5.45, 4.63, 1.35, fill=WARN_TINT, border=None, paras=[
    "**Lưu ý:** không dùng `an@` (đã có lịch Tim mạch → BR-07 chặn) · slot phải là **ngày mai** (ngưỡng T = 2 giờ) · "
    "lỗi demo → 2 slide ảnh dự phòng."], size=12)

s = new_slide("Phần 4 · Demo", "Ảnh dự phòng ① — phía nhân viên (bước 1–2)", notes=(
    "Dùng khi demo trực tiếp lỗi. Ảnh chụp thật từ app chạy trên CSDL medbook_test ngày 03/12/2026."))
image(s, ASSETS / "01-staff-waitlist.png", 0.6, 1.35, 6.9, 3.85)
text(s, 0.6, 5.25, 6.9, 0.6, "① Danh sách chờ theo thứ tự xét: Huy (Khẩn) trước Nam (Cao); đổi ưu tiên bắt buộc lý do.",
     size=12, color=MUTED)
image(s, ASSETS / "02a-held-slot.png", 7.75, 1.35, 4.98, 2.55)
text(s, 7.75, 3.93, 4.98, 0.3, "② Slot BS Tuấn 10:00 \"Đang giữ cho danh sách chờ\".", size=12, color=MUTED,
     align=PP_ALIGN.CENTER)
image(s, ASSETS / "02b-staff-offers.png", 7.75, 4.35, 4.98, 2.05)
text(s, 7.75, 6.43, 4.98, 0.3, "② Đề xuất đang chờ: bệnh nhân, slot, hạn trả lời.", size=12, color=MUTED,
     align=PP_ALIGN.CENTER)

s = new_slide("Phần 4 · Demo", "Ảnh dự phòng ② — phía bệnh nhân (bước 3–5)", notes=(
    "Dùng khi demo trực tiếp lỗi. Thông báo không chứa tên / mức ưu tiên của bệnh nhân khác (BR-21)."))
image(s, ASSETS / "03a-patient-offer.png", 0.6, 1.35, 7.2, 2.25, align="left")
text(s, 0.6, 3.62, 7.2, 0.3, "③ Thẻ đề xuất của Huy: đếm ngược, chọn hình thức, Chấp nhận / Từ chối.", size=12, color=MUTED)
image(s, ASSETS / "04a-accepted-appointment.png", 0.6, 4.05, 7.2, 1.6, align="left")
text(s, 0.6, 5.68, 7.2, 0.6, "⑤ Nam chấp nhận (Online) → lịch \"Chờ xác nhận\", đi tiếp luồng xác nhận cũ của staff.",
     size=12, color=MUTED)
image(s, ASSETS / "03b-patient-notifications.png", 8.05, 1.35, 4.68, 0.85, align="left")
text(s, 8.05, 2.22, 4.68, 0.3, "③ Thông báo đề xuất mới (kèm hạn).", size=12, color=MUTED)
image(s, ASSETS / "04b-accept-notifications.png", 8.05, 2.65, 4.68, 1.2, align="left")
text(s, 8.05, 3.87, 4.68, 0.3, "⑤ Thông báo của Nam sau khi chấp nhận.", size=12, color=MUTED)
image(s, ASSETS / "04c-staff-filled.png", 8.05, 4.3, 4.68, 1.75, align="left")
text(s, 8.05, 6.08, 4.68, 0.3, "⑤ Staff: \"đã được lấp từ danh sách chờ\".", size=12, color=MUTED)

# ───────────────────────────── S14 — unit test ─────────────────────────────

s = new_slide("Phần 5 · Kiểm chứng & quyết định", "Verification ① — Unit test", star=True, notes=(
    "≈35 giây. Mỗi test mang mã AC trong tên, AC lấy từ Requirement Package (AC-02.x, 03.x, 11.x) và phần bổ sung AC-GAP. "
    "Test đồng thời: 3 request tạo mục chờ trùng → đúng 1 thành công; 3 request chấp nhận → đúng 1 lịch; "
    "chấp nhận sát hạn song song engine, lặp 5 lần → luôn đúng 1 kết quả. "
    "Coverage thấp nhất ở code khởi động (sweeper, listener) — đã ghi là hạn chế."))
for i, (n, l) in enumerate([("69 / 69", "test pass"), ("37 / 37", "AC của MVP có test"), ("93.65 %", "dòng được phủ"), ("86.73 %", "nhánh được phủ")]):
    rect(s, 0.6 + i * 3.08, 1.35, 2.9, 1.15, fill=OK_TINT if i < 2 else BRAND_TINT, border=None, align=PP_ALIGN.CENTER,
         paras=[(n, {"size": 28, "bold": True, "color": OK if i < 2 else BRAND}), (l, {"size": 12})], space=0)
table(s, 0.6, 2.8, 6.6, [
    ["Tệp test", "Số test", "Mục đích"],
    ["`api.test.js`", "14", "Test gốc — **không sửa** (Constitution I)"],
    ["`legacy-rules.test.js`", "5", "Khóa luật cũ trước khi sửa hủy lịch / sửa slot"],
    ["`waitlist.test.js`", "50", "AC US-01…US-04 + BR-08/25/33, RD-05, review CR-01/02/07"],
], [2.2, 0.9, 3.5], size=12, row_h=0.55, aligns={1: PP_ALIGN.CENTER})
rect(s, 0.6, 5.1, 6.6, 1.65, fill=WHITE, border=LINE, anchor=MSO_ANCHOR.TOP, paras=[
    ("Test đồng thời & thời gian", {"bold": True, "size": 14}),
    "• **AC-01.2** 3 request trùng → 1 thành công · **AC-11.8** 3 chấp nhận → 1 lịch",
    "• **AC-11.9** chấp nhận sát hạn ‖ engine, lặp 5 lần → đúng 1 kết quả",
    "• **FR-022** ngưỡng T tính theo giờ Việt Nam (slot +90′ không mời, +150′ mời)",
], size=12, space=4)
code(s, 7.45, 2.8, 5.28, 3.95, [
    "$ DATABASE_URL=…/medbook_test npm test",
    "# tests 69",
    "# suites 0",
    "# pass 69",
    "# fail 0",
    "# cancelled 0",
    "# skipped 0",
    "",
    "$ npm run lint",
    "> eslint .",
    "// 0 lỗi",
], size=12, title="Bằng chứng chạy lại ngày 03/12/2026")

# ───────────────────────────── S15 — review ─────────────────────────────

s = new_slide("Phần 5 · Kiểm chứng & quyết định", "Verification ② — Code review", star=True, notes=(
    "≈40 giây. Câu chuyện chính là CR-01: 66 test đều xanh nhưng hành vi cũ đã bị đổi ngầm. "
    "Test HT-API-16 chỉ kiểm trạng thái ngay sau khi hủy, trước khi engine chạy — nên không thấy engine giữ slot sau đó. "
    "Review đọc code (offerEngine.js:74-77) mới phát hiện. Sửa + thêm test kiểm cả sau tick()."))
table(s, 0.6, 1.35, 7.3, [
    ["ID", "Mức", "Vấn đề", "Xử lý"],
    ["CR-01", "High", "Hủy lịch khi không ai chờ vẫn bị giữ slot", "FIX NOW ✓"],
    ["CR-02", "Medium", "Lỗi 5xx lộ thông báo PostgreSQL", "FIX NOW ✓"],
    ["CR-03", "Medium", "BR-28 lúc chấp nhận — cần BA", "TECH DEBT"],
    ["CR-04", "Medium", "Logic giữ slot lặp ở 2 service", "TECH DEBT"],
    ["CR-05", "Low", "Nhãn \"Đang giữ\" trễ ≤ 15 s", "TECH DEBT"],
    ["CR-06", "Low", "Hai nguồn đồng hồ (Node / CSDL)", "TECH DEBT"],
    ["CR-07", "Low", "Log mỗi 15 s kể cả khi rảnh", "FIX NOW ✓"],
    ["CR-08", "Low", "Sweeper chưa có test tự động", "TECH DEBT"],
    ["CR-09", "Low", "Chưa thử nhiều tiến trình engine", "TECH DEBT"],
], [0.85, 1.0, 3.65, 1.8], size=11.5, row_h=0.47, bold_first_col=True,
    fills={(1, 1): BAD_TINT, (1, 3): OK_TINT, (2, 3): OK_TINT, (7, 3): OK_TINT})
text(s, 0.6, 6.15, 7.3, 0.6, "Human **Accept cả 9** mục · 3 FIX NOW sửa kèm test · 6 TECH DEBT → `dev-handoff.md`.",
     size=12, color=MUTED)
rect(s, 8.15, 1.35, 4.58, 5.4, fill=BAD_TINT, border=None, anchor=MSO_ANCHOR.TOP, paras=[
    ("CR-01 — lỗi mà 66 test không bắt được", {"bold": True, "color": BAD, "size": 15}),
    "**Triệu chứng:** hủy một lịch bình thường (không ai chờ) → engine vẫn giữ slot, mở vòng rồi báo staff "
    "\"không có ứng viên\"; trong lúc đó đặt thường nhận 409.",
    "**Vì sao test xanh:** test HT-API-16 chỉ kiểm **trước** `tick()`.",
    "**Phát hiện:** code review đọc `offerEngine.js:74-77`.",
    "**Sửa:** chỉ mở vòng khi chuyên khoa còn người chờ + test kiểm **sau** `tick()` (slot available, 0 thông báo, đặt lại được 201).",
], size=12.5, space=7)

# ───────────────────────────── S16 — Human–AI ─────────────────────────────

s = new_slide("Phần 5 · Kiểm chứng & quyết định", "Human–AI Collaboration", star=True, notes=(
    "≈35 giây. Bảng giữa: số quyết định Human qua 3 package — AI chỉ đề xuất, mọi điểm chốt đều có tên người duyệt trong file. "
    "Cột phải: các lỗi AI gây ra và cơ chế nào bắt được — test, review, converge."))
rect(s, 0.6, 1.35, 3.85, 5.4, fill=BRAND_TINT, border=None, anchor=MSO_ANCHOR.TOP, paras=[
    ("AI làm tốt", {"bold": True, "color": BRAND, "size": 15}),
    "• Sinh 56 task có thứ tự phụ thuộc",
    "• `/speckit-analyze` chỉ ra test chạy song song sẽ xóa dữ liệu chéo (A1)",
    "• Phát hiện mâu thuẫn `data-model` ↔ research, **sửa tài liệu trước code**",
    "• Viết test đồng thời + múi giờ ngay từ Batch 1",
    "• Review tìm ra CR-01, CR-02",
], size=12.5, space=6)
table(s, 4.65, 1.35, 4.15, [
    ["Package", "Human quyết định"],
    ["Requirement", "35 (D + OQ) · 2 khác AI"],
    ["Blueprint", "15 (AD/RD/DOQ) + 5 checkpoint · 2 khác AI"],
    ["Development", "Phạm vi · 3 CHK · G-3 · Approved · 21 B-decision · Accept test · 9 CR · Gate"],
], [1.35, 2.8], size=12, row_h=0.95, bold_first_col=True)
rect(s, 4.65, 5.3, 4.15, 1.45, fill=WHITE, border=LINE, paras=[
    "**Quy tắc chung:** mỗi điểm quyết định có 3 phương án + \"Khác\"; AI không tự điền phần của Human."],
    size=12)
rect(s, 9.0, 1.35, 3.73, 5.4, fill=WARN_TINT, border=None, anchor=MSO_ANCHOR.TOP, paras=[
    ("AI sai → ai phát hiện", {"bold": True, "color": WARN, "size": 15}),
    "• Giữ slot khi không ai chờ → **code review** (CR-01)",
    "• `listOpenRoundsForDrain` trả object thay vì id → **test RD-05**",
    "• Quickstart dùng An (đã có lịch) → **/speckit-converge**",
    "• Một sự kiện lỗi chặn cả lượt → **tự rà soát Batch 3** (B3-1)",
], size=12.5, space=7)

# ───────────────────────────── S17 — Gate ─────────────────────────────

s = new_slide("Phần 5 · Kiểm chứng & quyết định", "Development Quality Gate", star=True, notes=(
    "≈30 giây. Bằng chứng được chạy lại ngay trước khi đánh giá (69/69, 14/14 riêng test gốc, lint 0). "
    "AI chỉ đề xuất; quyết định cuối do Tech Lead ghi trong quality-gate.md §6. "
    "Ngoại lệ E-1: lỗi 5xx của endpoint cũ nay trả 'Lỗi máy chủ' — đổi hành vi cũ có chủ đích, chỉ trong tình huống lỗi."))
table(s, 0.6, 1.35, 7.6, [
    ["#", "Tiêu chí", "Kết quả", "Bằng chứng"],
    ["1", "Đúng phạm vi đã chọn", "Đạt", "T001–T042, T056 ✓; P2/P3 không có code"],
    ["2", "BR & AC đã hiện thực", "Đạt", "37/37 AC MVP có test; converge 0 HIGH"],
    ["3", "Unit test chạy & đạt", "Đạt", "69/69; coverage 93.65 %; Accept"],
    ["4", "Code review hoàn thành", "Đạt", "9 mục có Decision; 3 FIX NOW đã sửa"],
    ["5", "Không còn Critical / High", "Đạt", "CR-01 đã sửa; analyze 0 / 0"],
    ["6", "Rủi ro & hạn chế ghi nhận", "Đạt", "dev-handoff §5–6: 7 vùng rủi ro, TD-1…6"],
    ["7", "Không phá hệ thống cũ", "Đạt*", "14/14 gốc, 0 dependency, lint 0 · *ngoại lệ E-1"],
], [0.4, 2.45, 0.9, 3.85], size=12, row_h=0.6, aligns={0: PP_ALIGN.CENTER, 2: PP_ALIGN.CENTER},
    fills={(r, 2): OK_TINT for r in range(1, 8)})
rect(s, 8.45, 1.35, 4.28, 2.55, fill=BRAND, border=None, align=PP_ALIGN.CENTER, paras=[
    ("FINAL DECISION (HUMAN)", {"size": 11, "bold": True, "color": BRAND_LINE}),
    ("PASS", {"size": 40, "bold": True, "color": WHITE}),
    ("Ready for QA", {"size": 16, "bold": True, "color": WHITE}),
    ("Tống Bá Quang Anh — Tech Lead — 03/12/2026", {"size": 11, "color": BRAND_TINT}),
], space=2)
rect(s, 8.45, 4.1, 4.28, 2.65, fill=WARN_TINT, border=None, anchor=MSO_ANCHOR.TOP, paras=[
    ("Chấp nhận kèm theo", {"bold": True, "color": WARN, "size": 14}),
    "• **E-1:** lỗi 5xx của 13 endpoint cũ trả \"Lỗi máy chủ\"",
    "• **TD-1…6** chuyển QA; TD-1 (BR-28 lúc chấp nhận) cần BA",
    "• Push `feature/waitlist` + tag `day3-activity1-done`",
], size=12.5, space=5)

# ───────────────────────────── S18 — tổng kết ─────────────────────────────

s = new_slide("Tổng kết", "Bài học (HUONG-DAN §7)", notes=(
    "≈30 giây. Câu 1–4 có bằng chứng trong package. Câu 5–6 là NHÁP do AI soạn — nhóm sửa trước khi trình bày; "
    "chỗ [nhóm điền] phải thay bằng prompt thật nhóm đã viết lại nhiều nhất."))
qa = [
    ("1. Context còn thiếu gì?", "Dữ liệu seed (An đã có lịch Tim mạch) và ca \"hủy lịch khi danh sách chờ rỗng\" → kịch bản sai + CR-01."),
    ("2. Coding Plan ngăn code thừa ở đâu?", "Phạm vi MVP chặn API doctor / admin / rút đề xuất; T056 lập trước nên không gặp deadlock test."),
    ("3. Review bắt lỗi test bỏ sót?", "CR-01 (giữ slot sai) và CR-02 (lộ thông báo PostgreSQL)."),
    ("4. Test bắt lỗi sớm?", "RD-05 bắt lỗi chế độ xả; FR-022 khóa phép tính T theo UTC+7; AC-11.9 giữ bất biến 1 lịch / slot."),
    ("5. Gate có ngăn việc gì? (nháp)", "Không FAIL, nhưng buộc sửa quickstart + contracts (T057–T058) và ghi tên người chấp nhận E-1, TD-1."),
    ("6. Prompt viết lại nhiều nhất? (nháp)", "[Nhóm điền] · Đề xuất thêm vào khung prompt: \"Dữ liệu & trạng thái hiện có\" và \"kiểm cả sau tác vụ nền\"."),
]
for i, (q, a) in enumerate(qa):
    x, y = 0.6 + (i % 2) * 6.13, 1.35 + (i // 2) * 1.8
    draft = i >= 4
    rect(s, x, y, 6.0, 1.65, fill=WARN_TINT if draft else WHITE, border=None if draft else LINE, anchor=MSO_ANCHOR.TOP,
         paras=[(q, {"bold": True, "size": 13.5, "color": WARN if draft else BRAND}), a], size=12.5, space=4)

# ───────────────────────────── Phụ lục ─────────────────────────────

s = new_slide("Phụ lục A1 · Requirement Package", "34 Business Rules", notes="Nguồn: bai-nop/day2/act1-requirement-package/BusinessRules.md.")
brs = [
    "4 vai trò: patient, staff, doctor, admin", "doctor chỉ xem lịch / slot của mình", "admin chỉ cấu hình X, T (có lịch sử)",
    "Chỉ staff tạo mục chờ", "3 mức ưu tiên; đổi mức cần lý do", "1 mục chờ / bệnh nhân / chuyên khoa",
    "Không tạo khi đang có lịch cùng chuyên khoa", "5 trạng thái mục chờ", "Kích hoạt: hủy lịch / mở lại slot chặn",
    "Điều kiện ứng viên hợp lệ (a)…(g)", "Thứ tự: ưu tiên → vào sớm → mã nhỏ", "Chỉ mời khi còn ≥ T (2 giờ)",
    "Tối đa 1 đề xuất chờ / slot, / bệnh nhân", "Hạn = min(gửi + X, giờ khám)", "Slot đang giữ không đặt thường được",
    "Điều kiện chấp nhận hợp lệ, nguyên tử", "Từ chối / hết hạn → mời người kế", "Staff rút đề xuất",
    "Hết ứng viên → nhả slot, báo staff", "Thông báo chỉ trong ứng dụng", "Bệnh nhân chỉ xem dữ liệu của mình",
    "Lưu lịch sử đề xuất, đổi ưu tiên", "Thời gian theo UTC+7", "Đổi ưu tiên không đổi joined_at",
    "Đóng mục chờ đang giữ đề xuất → hủy đề xuất", "Bị rút không được mời lại trong vòng", "Chặn slot đang giữ → hủy đề xuất",
    "Không là ứng viên khi đã có lịch cùng CK", "X ∈ [5, 60]; T ∈ [X, 24h]", "Tài khoản doctor / admin qua seed",
    "doctor không thấy SĐT bệnh nhân", "Hết hạn xử lý ≤ 1 phút", "Khẩn chờ ≥ ½ khoảng trả lời → báo staff", "Rút đề xuất bắt buộc lý do",
]
for half in range(2):
    rows = [["BR", "Nội dung rút gọn"]] + [[f"BR-{i + 1:02d}", brs[i]] for i in range(half * 17, half * 17 + 17)]
    table(s, 0.6 + half * 6.13, 1.3, 6.0, rows, [0.85, 5.15], size=10, row_h=0.305, bold_first_col=True,
          fills={r: (BRAND_TINT if half * 17 + r - 1 in (8, 10, 13, 14, 15) else None) for r in range(1, 18)})

s = new_slide("Phụ lục A2 · Architecture Blueprint", "Quyết định kiến trúc & rủi ro — trạng thái hiện thực",
              notes="Nguồn: act2-architecture-blueprint/HUMAN-DECISIONS.md; trạng thái đối chiếu code commit 3d03218.")
table(s, 0.6, 1.35, 12.13, [
    ["ID", "Chủ đề", "AI", "Human", "Trong code (Day 3)", "Trạng thái"],
    ["AD-01", "Phương án kiến trúc", "B", "B", "`slot_events` + `offerEngine.tick()` + `offerSweeper` 15 s", "Đã làm"],
    ["AD-02", "Biểu diễn slot đang giữ", "A", "A", "`booked` + `one_open_round_per_slot`", "Đã làm"],
    ["AD-03", "Hết hạn ≤ 1 phút", "A", "A", "`setInterval` + `listOverdue` / `expireOffer`", "Đã làm"],
    ["AD-04", "Liên kết tài khoản bác sĩ", "A", "A", "`users.doctor_id` + chỉ mục duy nhất; seed 6 bác sĩ", "Đã làm (UI: P2)"],
    ["AD-05", "Thông báo in-app", "A", "A", "`notifications` ghi cùng giao dịch; API-14", "Đã làm"],
    ["AD-06", "Khe giữa hủy lịch và mời", "B", "B", "`releaseToWaitlist` trong giao dịch hủy; làm rõ ở CR-01", "Đã làm"],
    ["RD-01", "Giả mạo header demo", "A", "A", "Chấp nhận hạn chế demo; kiểm sở hữu ở service (404)", "Đã làm"],
    ["RD-02", "Staff rút đề xuất", "B", "B", "CHECK `withdraw_reason` trong CSDL; API-08 thuộc P2", "Một phần"],
    ["RD-03", "Bệnh nhân không thấy đề xuất", "A", "**B**", "Cảnh báo Khẩn 1 lần, ngưỡng ½ khoảng thực", "Đã làm"],
    ["RD-04", "Theo dõi tồn đọng", "A", "**B**", "API-20 waitlist-health (P3)", "Chưa làm"],
    ["RD-05", "Tắt engine", "A", "A", "`WAITLIST_ENGINE_ENABLED=false` — chế độ xả", "Đã làm"],
], [0.85, 2.6, 0.55, 0.75, 5.53, 1.85], size=11, row_h=0.43, bold_first_col=True,
    aligns={2: PP_ALIGN.CENTER, 3: PP_ALIGN.CENTER},
    fills={**{(r, 5): OK_TINT for r in (1, 2, 3, 4, 5, 6, 7, 9, 11)}, (8, 5): WARN_TINT, (10, 5): BG})

s = new_slide("Phụ lục A3 · API", "API mới & endpoint cũ đổi hành vi", notes="Nguồn: api-specification.md (code là nguồn sự thật).")
table(s, 0.6, 1.35, 12.13, [
    ["ID", "Method / Path", "Vai trò", "Lỗi chính"],
    ["API-01", "`GET /api/patients`", "staff", "403"],
    ["API-02", "`POST /api/waitlist`", "staff", "400 dữ liệu · 404 bệnh nhân / chuyên khoa · 409 trùng mục chờ (BR-06) / đang có lịch (BR-07)"],
    ["API-03", "`GET /api/waitlist?specializationId=&status=`", "staff", "400 trạng thái"],
    ["API-04", "`PATCH /api/waitlist/:id/priority`", "staff", "400 Thiếu lý do · 404 · 409 không còn chờ"],
    ["API-07", "`GET /api/offers?status=`", "staff", "400 trạng thái"],
    ["API-11", "`GET /api/my-offers?status=`", "patient", "400 trạng thái"],
    ["API-12", "`POST /api/offers/:id/accept`", "patient", "400 hình thức · 404 (cả của người khác) · 409 hết hạn / không còn hiệu lực / trùng giờ"],
    ["API-13", "`POST /api/offers/:id/decline`", "patient", "404 · 409 hết hạn / không còn hiệu lực"],
    ["API-14", "`GET /api/notifications`", "mọi vai trò", "—"],
    ["HT-API-16", "`POST /api/appointments/:id/cancel`", "patient / staff", "Có người chờ ⇒ slot giữ `booked` + đề xuất; response không đổi"],
    ["HT-API-11", "`PUT /api/slots/:id`", "staff", "Slot đang giữ: chặn ⇒ hủy đề xuất; mở lại / đổi giờ ⇒ 409"],
], [1.15, 4.1, 1.35, 5.53], size=11, row_h=0.45, bold_first_col=True, fills={10: WARN_TINT, 11: WARN_TINT})

s = new_slide("Phụ lục A4 · Kiểm thử", "Ma trận AC → test (MVP)", notes="Nguồn: unit-test-report.md §3; tất cả PASS ngày 03/12/2026.")
groups = [
    ("US-01 Thêm vào DS chờ", "AC-01.1 · 01.2 (+ đồng thời) · 01.3 · 01.4 · 01.5"),
    ("US-05 Đổi ưu tiên", "AC-05.1 · 05.2 · AC-09.2 (thứ tự xét)"),
    ("US-02 Tự động mời", "AC-02.1 · 02.2 · 02.3 · 02.4 · 02.5 · 02.6 (+ FR-022) · 02.7 · 02.8 · 02.9 · 02.10 · 02.11"),
    ("US-10 Thấy đề xuất", "AC-10.1 · 10.2"),
    ("US-11 Chấp nhận", "AC-11.1 · 11.2 · 11.3 · 11.4 · 11.5 · 11.6 · 11.7 · 11.8 (đồng thời) · 11.9 (sát hạn ‖ engine) · 11.10"),
    ("US-12 Từ chối", "AC-12.1 (= 03.1) · AC-12.2 (= 03.8)"),
    ("US-03 Mời người kế", "AC-03.2 · 03.3 · 03.4 · 03.5 · 03.6"),
    ("US-04 Staff theo dõi", "AC-04.1 · 04.2"),
    ("Ngoài AC", "BR-08/25 · BR-33 · RD-05 · SC-003 · T007 · T011 · HT-API-16 · CR-01 · CR-02 · CR-07 · 5 luật cũ"),
    ("Chưa có test (ngoài MVP)", "AC-03.7 (staff rút) · AC-06.x · 07.1 · 09.1 · 13.1 · 14.x · 15.x · 17.x"),
]
table(s, 0.6, 1.35, 12.13, [["User Story", "AC có test — tất cả PASS"]] + [[a, b] for a, b in groups],
      [2.9, 9.23], size=12, row_h=0.5, bold_first_col=True, fills={10: BG, 9: BRAND_TINT})

s = new_slide("Phụ lục A5 · Bàn giao", "TECH DEBT & vấn đề đã biết", notes="Nguồn: dev-handoff.md §6, review-report.md.")
table(s, 0.6, 1.35, 12.13, [
    ["ID", "Mô tả", "Nguồn", "Task"],
    ["TD-1", "Chấp nhận không kiểm lịch tự đặt cùng chuyên khoa sau khi được mời (BR-28 lúc chấp nhận) — **cần BA**", "CR-03", "T061"],
    ["TD-2", "Logic \"giữ slot\" lặp ở `appointmentService` và `slotService`", "CR-04", "—"],
    ["TD-3", "Nhãn \"Đang giữ\" chỉ hiện khi đã có đề xuất pending (trễ ≤ 15 s)", "CR-05", "T060"],
    ["TD-4", "\"Hôm nay\" khi kiểm `preferredTo` lấy theo đồng hồ Node", "CR-06", "T059"],
    ["TD-5", "Sweeper `start/stop` và listener chưa có test tự động", "CR-08", "—"],
    ["TD-6", "Chưa kiểm chứng nhiều tiến trình engine song song", "CR-09", "—"],
    ["KI-1", "UI không tự làm mới: bấm Tải lại để thấy đề xuất mới", "B3-4", "—"],
    ["KI-2", "AC-11.9 không tất định (kiểm bất biến cả hai nhánh)", "L-1", "—"],
], [0.8, 8.83, 1.3, 1.2], size=12, row_h=0.55, bold_first_col=True, fills={(1, 1): WARN_TINT})

s = new_slide("Phụ lục A6 · Lịch sử", "Lịch sử commit (Day 2 → Day 3)", notes="git log --oneline 7b7ff88..HEAD trên feature/waitlist.")
table(s, 0.6, 1.35, 12.13, [
    ["Commit", "Nội dung", "Giai đoạn"],
    ["`334250e`", "chore(speckit): init Spec Kit, constitution v1.0.0 and 001-waiting-list plan", "Day 2"],
    ["`7822387`", "docs(wb2): requirement package (Activity 1) and architecture blueprint (Activity 2)", "Day 2"],
    ["`8897eb0`", "docs(day3): tasks, analyze, checklist, task plan, dev context", "Bước 1–2"],
    ["`525fe65`", "feat(waitlist): batch 1", "Bước 3"],
    ["`ce3e33f`", "feat(waitlist): batch 2", "Bước 3"],
    ["`e024df9`", "feat(waitlist): batch 3", "Bước 3"],
    ["`2d9e1af`", "fix(waitlist): review fixes CR-01, CR-02, CR-07", "Bước 4–5"],
    ["`f7c6040`", "docs(day3): review report with decisions and fix status", "Bước 5"],
    ["`9891286`", "docs(waitlist): converge — sync quickstart and API contracts", "Bước 6.1"],
    ["`8513057`", "feat(waitlist): Development Package — Quality Gate PASS", "Bước 6.2"],
    ["`3d03218`", "docs(day3): quality gate — Human decision PASS  ·  tag `day3-activity1-done`", "Bước 6.3"],
], [1.4, 8.93, 1.8], size=12, row_h=0.47)

s = new_slide("Phụ lục A7 · Chạy thử", "Lệnh chạy & tài khoản demo", notes="Mật khẩu mọi tài khoản demo: demo123.")
code(s, 0.6, 1.35, 6.6, 4.0, [
    "cd medbook",
    "docker compose up db -d",
    "npm ci",
    "# CSDL thử riêng (một lần)",
    "docker compose exec db createdb -U medbook medbook_test",
    "export DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_test",
    "npm test && npm run lint      # 69/69, 0 lỗi",
    "npm start                     # http://localhost:4300",
    "",
    "// biến mới",
    "WAITLIST_ENGINE_ENABLED=false  # chế độ xả",
    "WAITLIST_SWEEP_INTERVAL_MS=2000",
], size=11, title="Terminal")
table(s, 7.45, 1.35, 5.28, [
    ["Tài khoản", "Vai trò", "Ghi chú"],
    ["`mai.staff@medbook.local`", "staff", "Thêm DS chờ, xem đề xuất"],
    ["`huy@medbook.local`", "patient", "Người chờ mức Khẩn"],
    ["`nam@medbook.local`", "patient", "Người chờ mức Cao"],
    ["`linh@medbook.local`", "patient", "Đặt rồi hủy để giải phóng slot"],
    ["`an@medbook.local`", "patient", "**Không dùng** làm người chờ Tim mạch"],
    ["`bs.tuan@medbook.local`", "doctor", "Chỉ có API thông báo (UI: P2)"],
    ["`admin@medbook.local`", "admin", "Chưa có UI (P3)"],
], [2.35, 0.85, 2.08], size=10.5, row_h=0.5, fills={(5, 2): WARN_TINT})
text(s, 0.6, 5.6, 12, 0.5, "Mật khẩu mọi tài khoản: `demo123`. Chi tiết: `dev-handoff.md` §2–3, `api-specification.md` §1.",
     size=12, color=MUTED)

prs.save(OUT)
print(f"{OUT.name}: {slide_no} slides")
