"""Generate MGM ISP SA_II diagrams as .drawio (editable in diagrams.net) and .svg files.

Run:  python docs/diagrams/generate_diagrams.py
Then open the .svg files in a browser (or export PNG via Chrome headless).
"""
import html
import shutil
import subprocess
from pathlib import Path

OUT = Path(__file__).resolve().parent

# ---------- palette (draw.io default pastel colours) ----------
BLUE = ("#dae8fc", "#6c8ebf")
RED = ("#f8cecc", "#b85450")
GREEN = ("#d5e8d4", "#82b366")
YELLOW = ("#fff2cc", "#d6b656")
PURPLE = ("#e1d5e7", "#9673a6")
GREY = ("#f5f5f5", "#666666")
NOTE = ("#fffde7", "#d6b656")
WHITE = ("#ffffff", "#333333")

EDGE_STYLE = "edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;strokeColor=#333333;strokeWidth=1.5;endArrow=block;endFill=1;endSize=6;fontSize=11;"

SHAPE_STYLES = {
    "terminator": "rounded=1;arcSize=50;whiteSpace=wrap;html=1;",
    "process": "rounded=0;whiteSpace=wrap;html=1;",
    "predefined": "shape=process;whiteSpace=wrap;html=1;backgroundOutline=1;",
    "decision": "rhombus;whiteSpace=wrap;html=1;",
    "io": "shape=parallelogram;perimeter=parallelogramPerimeter;whiteSpace=wrap;html=1;fixedSize=1;",
    "database": "shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;size=12;",
    "note": "rounded=0;whiteSpace=wrap;html=1;align=left;verticalAlign=top;spacingLeft=8;spacingTop=6;",
}


class Node:
    def __init__(self, nid, shape, x, y, w, h, text, colors=None, fs=14, bold=False):
        self.id = nid
        self.shape = shape
        self.x, self.y, self.w, self.h = x, y, w, h
        self.text = text
        self.fill, self.stroke = colors or BLUE
        self.fs = fs
        self.bold = bold

    def anchor(self, side, frac=0.5):
        x, y, w, h = self.x, self.y, self.w, self.h
        if side == "top":
            return (x + frac * w, y)
        if side == "bottom":
            return (x + frac * w, y + h)
        if side == "left":
            return (x, y + frac * h)
        if side == "right":
            return (x + w, y + frac * h)
        if side == "center":
            return (x + w / 2, y + h / 2)
        raise ValueError(side)

    def rel(self, pt):
        return ((pt[0] - self.x) / self.w, (pt[1] - self.y) / self.h)


def esc(s):
    return html.escape(s, quote=True)


def svg_text(cx, cy, text, fs=14, color="#222222", bold=False, anchor="middle"):
    lines = text.split("\n")
    lh = fs * 1.28
    n = len(lines)
    first = cy - (n - 1) * lh / 2
    weight = ' font-weight="bold"' if bold else ""
    out = [f'<text text-anchor="{anchor}" font-family="Segoe UI, Tahoma, Arial, sans-serif" '
           f'font-size="{fs}" fill="{color}"{weight}>']
    for i, ln in enumerate(lines):
        out.append(f'<tspan x="{cx:.1f}" y="{first + i * lh:.1f}" dominant-baseline="central">{esc(ln)}</tspan>')
    out.append("</text>")
    return "".join(out)


def svg_node(n: Node):
    x, y, w, h = n.x, n.y, n.w, n.h
    cx, cy = x + w / 2, y + h / 2
    fill, stroke = n.fill, n.stroke
    s = []
    if n.shape == "terminator":
        s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h/2}" ry="{h/2}" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
        s.append(svg_text(cx, cy, n.text, n.fs, bold=n.bold))
    elif n.shape == "process":
        s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
        s.append(svg_text(cx, cy, n.text, n.fs, bold=n.bold))
    elif n.shape == "predefined":
        s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="2" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
        s.append(f'<line x1="{x+10}" y1="{y}" x2="{x+10}" y2="{y+h}" stroke="{stroke}" stroke-width="1.4"/>')
        s.append(f'<line x1="{x+w-10}" y1="{y}" x2="{x+w-10}" y2="{y+h}" stroke="{stroke}" stroke-width="1.4"/>')
        s.append(svg_text(cx, cy, n.text, n.fs, bold=n.bold))
    elif n.shape == "decision":
        pts = f"{cx},{y} {x+w},{cy} {cx},{y+h} {x},{cy}"
        s.append(f'<polygon points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
        s.append(svg_text(cx, cy, n.text, n.fs, bold=n.bold))
    elif n.shape == "io":
        k = min(20, w * 0.08)
        pts = f"{x+k},{y} {x+w},{y} {x+w-k},{y+h} {x},{y+h}"
        s.append(f'<polygon points="{pts}" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
        s.append(svg_text(cx, cy, n.text, n.fs, bold=n.bold))
    elif n.shape == "database":
        ry = min(12, h * 0.16)
        top = y + ry
        bot = y + h - ry
        d = (f"M {x},{top} A {w/2},{ry} 0 0 1 {x+w},{top} L {x+w},{bot} "
             f"A {w/2},{ry} 0 0 1 {x},{bot} Z")
        s.append(f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
        s.append(f'<ellipse cx="{cx}" cy="{top}" rx="{w/2}" ry="{ry}" fill="none" stroke="{stroke}" stroke-width="1.5"/>')
        s.append(svg_text(cx, top + (bot - top) / 2 + ry * 0.6, n.text, n.fs, bold=n.bold))
    elif n.shape == "note":
        s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="2" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
        lines = n.text.split("\n")
        lh = n.fs * 1.32
        for i, ln in enumerate(lines):
            weight = ' font-weight="bold"' if (i == 0 and n.bold) else ""
            s.append(f'<text x="{x+12}" y="{y+12+i*lh:.1f}" dominant-baseline="hanging" '
                     f'font-family="Segoe UI, Tahoma, Arial, sans-serif" font-size="{n.fs}" '
                     f'fill="#222222"{weight}>{esc(ln)}</text>')
    else:
        raise ValueError(n.shape)
    return "".join(s)


def svg_edge(points, label, label_pos=None, fs=11):
    s = []
    pts = " ".join(f"{p[0]:.1f},{p[1]:.1f}" for p in points)
    s.append(f'<polyline points="{pts}" fill="none" stroke="#333333" stroke-width="1.5" '
             f'marker-end="url(#arrow)"/>')
    if label:
        if label_pos is None:
            # midpoint of the middle segment
            i = max(0, (len(points) - 2) // 2)
            a, b = points[i], points[i + 1]
            label_pos = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        lines = label.split("\n")
        width = max(len(l) for l in lines) * fs * 0.62 + 12
        height = len(lines) * fs * 1.25 + 2
        lx, ly = label_pos
        s.append(f'<rect x="{lx-width/2:.1f}" y="{ly-height/2:.1f}" width="{width:.1f}" height="{height:.1f}" '
                 f'fill="#ffffff" opacity="0.92"/>')
        s.append(svg_text(lx, ly, label, fs, "#333333"))
    return "".join(s)


TOP_PAD = 56  # space reserved for the title above the diagram body


def to_svg(diagram):
    W = diagram["w"]
    H = diagram["h"] + TOP_PAD
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">']
    parts.append('<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" '
                 'markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#333333"/></marker></defs>')
    parts.append(f'<rect x="0" y="0" width="{W}" height="{H}" fill="#ffffff"/>')
    if diagram.get("title"):
        parts.append(f'<text x="30" y="36" font-family="Segoe UI, Tahoma, Arial, sans-serif" font-size="22" '
                     f'font-weight="bold" fill="#1f2937">{esc(diagram["title"])}</text>')
    parts.append(f'<g transform="translate(0,{TOP_PAD})">')
    for n in diagram["nodes"]:
        parts.append(svg_node(n))
    for e in diagram["edges"]:
        src = diagram["byid"][e["from"]]
        dst = diagram["byid"][e["to"]]
        p0 = src.anchor(e["from_side"], e.get("from_frac", 0.5))
        p1 = dst.anchor(e["to_side"], e.get("to_frac", 0.5))
        points = [p0] + e.get("via", []) + [p1]
        parts.append(svg_edge(points, e.get("label"), e.get("label_pos")))
    parts.append("</g>")
    parts.append("</svg>")
    return "\n".join(parts)


def to_drawio_cells(diagram):
    cells = []
    for n in diagram["nodes"]:
        style = (SHAPE_STYLES[n.shape] +
                 f"fillColor={n.fill};strokeColor={n.stroke};fontSize={n.fs};"
                 f"fontColor=#222222;fontFamily=Helvetica;")
        if n.bold:
            style += "fontStyle=1;"
        value = esc(n.text).replace("\n", "&#10;")
        cells.append(
            f'    <mxCell id="{n.id}" value="{value}" style="{style}" vertex="1" parent="1">'
            f'<mxGeometry x="{n.x}" y="{n.y}" width="{n.w}" height="{n.h}" as="geometry"/></mxCell>'
        )
    for idx, e in enumerate(diagram["edges"]):
        src = diagram["byid"][e["from"]]
        dst = diagram["byid"][e["to"]]
        p0 = src.anchor(e["from_side"], e.get("from_frac", 0.5))
        p1 = dst.anchor(e["to_side"], e.get("to_frac", 0.5))
        ex, ey = src.rel(p0)
        nx, ny = dst.rel(p1)
        style = (EDGE_STYLE + f"exitX={ex:.4f};exitY={ey:.4f};exitDx=0;exitDy=0;"
                 f"entryX={nx:.4f};entryY={ny:.4f};entryDx=0;entryDy=0;")
        if e.get("label"):
            style += "labelBackgroundColor=#ffffff;"
        value = esc(e["label"]).replace("\n", "&#10;") if e.get("label") else ""
        via = e.get("via", [])
        pts = "".join(f'<mxPoint x="{p[0]}" y="{p[1]}"/>' for p in via)
        if pts:
            geo = f'<mxGeometry relative="1" as="geometry"><Array as="points">{pts}</Array></mxGeometry>'
        else:
            geo = '<mxGeometry relative="1" as="geometry"/>'
        cells.append(
            f'    <mxCell id="e{idx+1}_{e["from"]}_{e["to"]}" value="{value}" style="{style}" edge="1" parent="1" '
            f'source="{e["from"]}" target="{e["to"]}">{geo}</mxCell>'
        )
    return "\n".join(cells)


def build_diagram(spec):
    spec["byid"] = {n.id: n for n in spec["nodes"]}
    return spec


# =====================================================================
# Diagram 1 - System Flow : Login & Main Functions
# =====================================================================
def diagram_system_flow():
    nodes = [
        Node("start", "terminator", 320, 20, 260, 54, "Start - User (Admin / Staff / Customer)", BLUE, fs=13),
        Node("sysopen", "process", 320, 104, 260, 50, "Open MGM ISP System"),
        Node("login", "process", 320, 184, 260, 50, "Login"),
        Node("input", "io", 300, 264, 300, 56, "Input Username & Password"),
        Node("valid", "decision", 340, 350, 220, 110, "Valid User?", YELLOW, fs=14),
        Node("err1", "process", 40, 377, 210, 56, "Display Error Message", RED),
        Node("alert", "process", 40, 460, 210, 56, "Alert Message", RED),
        Node("end1", "terminator", 45, 545, 200, 48, "End", BLUE),
        Node("show", "process", 320, 500, 260, 54, "Show All Functions (Dashboard)", GREEN),
        Node("modules", "predefined", 250, 592, 400, 140,
             "Function Modules\n1. Customers   2. Packages   3. Subscriptions\n4. Installations & Network   5. Routers\n"
             "6. Monitoring   7. Support / Complaints\n8. Payments & Invoices   9. Staff & Security\n10. Promotions   11. Reports",
             PURPLE, fs=12.5),
        Node("module1", "predefined", 320, 782, 260, 56, "Manage Customers (Add / Edit / Delete)", BLUE, fs=13),
        Node("input2", "io", 300, 858, 300, 56, "Input Customer Data & Login Account"),
        Node("valid2", "decision", 340, 936, 220, 100, "Data Valid?", YELLOW, fs=14),
        Node("err2", "process", 40, 958, 210, 56, "Display Error Message", RED),
        Node("end2", "terminator", 45, 1046, 200, 48, "End", BLUE),
        Node("save", "process", 320, 1076, 260, 52, "Save Record to Database"),
        Node("succ", "process", 320, 1158, 260, 52, "Display Success Message", GREEN),
        Node("end3", "terminator", 350, 1240, 200, 48, "End", BLUE),
        Node("db", "database", 860, 1040, 250, 120,
             "MongoDB (NoSQL)\nDatabase: mgm_isp\ncustomers, users,\npackages, ...", PURPLE, fs=13),
        Node("legend", "note", 830, 20, 540, 250,
             "Flowchart Symbols (used in this diagram)\n"
             "- Rounded oval: Terminator (Start / End)\n"
             "- Rectangle: Process (activity / action)\n"
             "- Diamond: Decision (Yes / No branch)\n"
             "- Parallelogram: Input / Output\n"
             "- Cylinder: Database (stored data - MongoDB)\n"
             "- Double-side rectangle: Predefined Process (module)\n"
             "- Arrow: Flow Line (direction of control)\n"
             "\n"
             "Login flow: Valid User? -> No: error -> End\n"
             "            -> Yes: show functions -> modules -> MongoDB",
             NOTE, fs=13.5),
    ]
    edges = [
        dict(**{"from": "start", "from_side": "bottom", "to": "sysopen", "to_side": "top"}),
        dict(**{"from": "sysopen", "from_side": "bottom", "to": "login", "to_side": "top"}),
        dict(**{"from": "login", "from_side": "bottom", "to": "input", "to_side": "top"}),
        dict(**{"from": "input", "from_side": "bottom", "to": "valid", "to_side": "top"}),
        dict(**{"from": "valid", "from_side": "left", "to": "err1", "to_side": "right", "label": "No"}),
        dict(**{"from": "err1", "from_side": "bottom", "to": "alert", "to_side": "top"}),
        dict(**{"from": "alert", "from_side": "bottom", "to": "end1", "to_side": "top"}),
        dict(**{"from": "valid", "from_side": "bottom", "to": "show", "to_side": "top", "label": "Yes"}),
        dict(**{"from": "show", "from_side": "bottom", "to": "modules", "to_side": "top"}),
        dict(**{"from": "modules", "from_side": "bottom", "to": "module1", "to_side": "top"}),
        dict(**{"from": "module1", "from_side": "bottom", "to": "input2", "to_side": "top"}),
        dict(**{"from": "input2", "from_side": "bottom", "to": "valid2", "to_side": "top"}),
        dict(**{"from": "valid2", "from_side": "left", "to": "err2", "to_side": "right", "label": "No"}),
        dict(**{"from": "err2", "from_side": "bottom", "to": "end2", "to_side": "top"}),
        dict(**{"from": "valid2", "from_side": "bottom", "to": "save", "to_side": "top", "label": "Yes"}),
        dict(**{"from": "save", "from_side": "bottom", "to": "succ", "to_side": "top"}),
        dict(**{"from": "succ", "from_side": "bottom", "to": "end3", "to_side": "top"}),
        dict(**{"from": "save", "from_side": "right", "to": "db", "to_side": "left",
                "label": "Insert / Update", "label_pos": (700, 1090)}),
    ]
    return build_diagram({"id": "system-flow", "name": "1. System Flow (Login & Modules)",
                          "w": 1400, "h": 1320, "title": "MGM ISP - System Flow Diagram (Login & Main Functions)",
                          "nodes": nodes, "edges": edges})


# =====================================================================
# Diagram 2 - Add Customer Flow (detailed module example)
# =====================================================================
def diagram_add_customer():
    nodes = [
        Node("start", "terminator", 310, 20, 260, 52, "Start - Admin / Staff", BLUE),
        Node("dash", "process", 310, 100, 260, 50, "Open Dashboard  >  Customers"),
        Node("add", "process", 310, 178, 260, 50, "Click '+ Add Customer'"),
        Node("input", "io", 280, 256, 320, 66,
             "Input Customer Info (Name, Phone, Email,\nAddress, Type, Status) & Login\n(Username, Password)"),
        Node("valid", "decision", 315, 350, 250, 110, "Valid Input &\nPassword >= 12?", YELLOW, fs=13),
        Node("errA", "process", 25, 377, 220, 56, "Display Validation Error", RED, fs=13),
        Node("alertA", "process", 25, 462, 220, 52, "Alert Message", RED, fs=13),
        Node("endA", "terminator", 35, 544, 200, 46, "End", BLUE),
        Node("exists", "decision", 315, 508, 250, 110, "Username\nalready exists?", YELLOW, fs=13),
        Node("errB", "process", 680, 535, 240, 56, "Display 'Username Already Used'", RED, fs=12.5),
        Node("endB", "terminator", 700, 622, 200, 46, "End", BLUE),
        Node("code", "process", 310, 662, 260, 56, "Generate Customer Code\n(CUS-0001...)", fs=13),
        Node("saveC", "process", 310, 742, 260, 56, "Insert Record -> customers collection", fs=13),
        Node("hash", "process", 310, 822, 260, 56, "Create Login Account\n(password -> scrypt hash)", fs=13),
        Node("saveU", "process", 310, 902, 260, 56, "Insert Record -> users collection\n(role = Customer)", fs=13),
        Node("db", "database", 770, 760, 270, 130,
             "MongoDB (NoSQL)\nDatabase: mgm_isp\ncustomers\nusers", PURPLE, fs=13),
        Node("succ", "process", 310, 986, 260, 52, "Display 'Customer Added'", GREEN),
        Node("endC", "terminator", 340, 1072, 200, 46, "End", BLUE),
    ]
    edges = [
        dict(**{"from": "start", "from_side": "bottom", "to": "dash", "to_side": "top"}),
        dict(**{"from": "dash", "from_side": "bottom", "to": "add", "to_side": "top"}),
        dict(**{"from": "add", "from_side": "bottom", "to": "input", "to_side": "top"}),
        dict(**{"from": "input", "from_side": "bottom", "to": "valid", "to_side": "top"}),
        dict(**{"from": "valid", "from_side": "left", "to": "errA", "to_side": "right", "label": "No"}),
        dict(**{"from": "errA", "from_side": "bottom", "to": "alertA", "to_side": "top"}),
        dict(**{"from": "alertA", "from_side": "bottom", "to": "endA", "to_side": "top"}),
        dict(**{"from": "valid", "from_side": "bottom", "to": "exists", "to_side": "top", "label": "Yes"}),
        dict(**{"from": "exists", "from_side": "right", "to": "errB", "to_side": "left", "label": "Yes"}),
        dict(**{"from": "errB", "from_side": "bottom", "to": "endB", "to_side": "top"}),
        dict(**{"from": "exists", "from_side": "bottom", "to": "code", "to_side": "top", "label": "No"}),
        dict(**{"from": "code", "from_side": "bottom", "to": "saveC", "to_side": "top"}),
        dict(**{"from": "saveC", "from_side": "bottom", "to": "hash", "to_side": "top"}),
        dict(**{"from": "hash", "from_side": "bottom", "to": "saveU", "to_side": "top"}),
        dict(**{"from": "saveU", "from_side": "bottom", "to": "succ", "to_side": "top"}),
        dict(**{"from": "succ", "from_side": "bottom", "to": "endC", "to_side": "top"}),
        dict(**{"from": "saveC", "from_side": "right", "to": "db", "to_side": "left", "to_frac": 0.25,
                "via": [(660, 768), (660, 792)]}),
        dict(**{"from": "saveU", "from_side": "right", "to": "db", "to_side": "left", "to_frac": 0.75,
                "via": [(690, 928), (690, 858)]}),
        dict(**{"from": "hash", "from_side": "right", "to": "db", "to_side": "left", "to_frac": 0.55,
                "via": [(660, 848)]}),
    ]
    return build_diagram({"id": "add-customer-flow", "name": "2. Add Customer Flow",
                          "w": 1200, "h": 1150, "title": "MGM ISP - Add Customer Flow (detailed module example)",
                          "nodes": nodes, "edges": edges})


# =====================================================================
# Diagram 3 - Deployment & Project Flow (Midterm Part 2 architecture)
# =====================================================================
def diagram_deployment():
    nodes = [
        Node("members", "process", 30, 140, 200, 80, "Members\n(Team A / Team B)", BLUE, fs=14),
        Node("frontend", "process", 270, 140, 210, 80, "Frontend\n(Web UI - HTML / JS)", BLUE, fs=14),
        Node("completed", "process", 520, 140, 210, 80, "Project Completed", BLUE, fs=14),
        Node("sourcecode", "predefined", 770, 140, 230, 80, "Source Code Project\nGitHub / GitLab", BLUE, fs=14),
        Node("hosting", "process", 1040, 140, 250, 80, "Render / Vercel / AWS\n(Hosting / Deployment)", BLUE, fs=14),
        Node("golive", "process", 1330, 140, 230, 80, "Go Live to Production\n(Hosting Link)", GREEN, fs=14),
        Node("db", "database", 1040, 20, 250, 80, "SQL / NoSQL Database\n(MongoDB Atlas)", PURPLE, fs=12.5),
        Node("modules", "predefined", 70, 380, 350, 240,
             "MGM ISP Modules\n1. Manage Customers\n2. Manage Packages\n3. Manage Subscriptions\n"
             "4. Manage Installations & Network\n5. Manage Routers & Monitoring\n6. Manage Support / Complaints\n"
             "7. Manage Payments & Invoices\n8. Manage Staff & Security\n9. Promotions & Reports",
             PURPLE, fs=12.5),
        Node("f1", "process", 520, 380, 250, 60, "1- Manage Customers", BLUE),
        Node("f2", "process", 520, 470, 250, 56, "2- Manage Packages", BLUE),
        Node("f3", "process", 520, 550, 250, 56, "3- Manage Subscriptions", BLUE),
        Node("f4", "process", 520, 630, 250, 56, "4- Payments & Invoices", BLUE),
        Node("stack", "process", 900, 380, 250, 96, "1- UI\n2- Call Service API\n3- System Flow", BLUE, fs=14),
        Node("submit", "note", 830, 560, 390, 116,
             "Submit Formatting\nSV20_SA_II-MGM-ISP_MT.zip\n(Git Link, Hosting Link,\nRecord as VD, MemberName(1,2,3))",
             PURPLE, fs=13.5),
    ]
    edges = [
        dict(**{"from": "members", "from_side": "right", "to": "frontend", "to_side": "left"}),
        dict(**{"from": "frontend", "from_side": "right", "to": "completed", "to_side": "left"}),
        dict(**{"from": "completed", "from_side": "right", "to": "sourcecode", "to_side": "left"}),
        dict(**{"from": "sourcecode", "from_side": "right", "to": "hosting", "to_side": "left"}),
        dict(**{"from": "hosting", "from_side": "right", "to": "golive", "to_side": "left"}),
        dict(**{"from": "db", "from_side": "bottom", "to": "hosting", "to_side": "top",
                "label": "Read / Write", "label_pos": (1215, 120)}),
        dict(**{"from": "completed", "from_side": "top", "to": "sourcecode", "to_side": "top",
                "via": [(625, 95), (885, 95)], "label": "Push To Git Server", "label_pos": (755, 83)}),
        dict(**{"from": "golive", "from_side": "bottom", "to": "f1", "to_side": "top",
                "via": [(1445, 325), (645, 325)], "label": "Updating", "label_pos": (1100, 313)}),
        dict(**{"from": "modules", "from_side": "right", "from_frac": 0.125, "to": "f1", "to_side": "left"}),
        dict(**{"from": "f1", "from_side": "right", "to": "stack", "to_side": "left"}),
        dict(**{"from": "f1", "from_side": "bottom", "to": "f2", "to_side": "top"}),
        dict(**{"from": "f2", "from_side": "bottom", "to": "f3", "to_side": "top"}),
        dict(**{"from": "f3", "from_side": "bottom", "to": "f4", "to_side": "top"}),
        dict(**{"from": "stack", "from_side": "bottom", "to": "submit", "to_side": "top"}),
    ]
    return build_diagram({"id": "deployment-flow", "name": "3. Deployment & Project Flow",
                          "w": 1760, "h": 720, "title": "MGM ISP - Deployment & Project Architecture",
                          "nodes": nodes, "edges": edges})


# =====================================================================
# Module System Flows (one page per sidebar menu)
# =====================================================================
def _auto_h(shape, text, w=340):
    lines = text.split("\n")
    if shape == "terminator":
        return 50
    if shape == "decision":
        return 104 if len(lines) <= 2 else 122
    if shape == "io":
        return max(58, 28 + len(lines) * 19)
    if shape == "database":
        return 130
    return max(52, 26 + len(lines) * 19)  # process / predefined


_STEP_COLORS = {
    "green": GREEN, "red": RED, "yellow": YELLOW, "purple": PURPLE, "grey": GREY,
}


def build_module_diagram(diagram_id, page_name, title, steps, W=1060):
    """Build a vertical CRUD/business flow for one sidebar module.

    Step tuples:
      ("terminator"|"process"|"io"|"predefined"|"decision", text [, opts | no_steps])
      ("db", text [, edge_label])  -> attaches a MongoDB cylinder to the previous node
    Decision default branch (No): [Display Error Message -> End]; pass a list as 3rd
    element to customize, e.g. ("decision", "Status = Paid?", [("process", "...", {"color":
    "yellow"}), ("terminator", "End")]).
    """
    nodes, edges = [], []
    main_x, main_w = 310, 380
    left_x, left_w = 30, 230
    db_x, db_w = 800, 230
    seq = [0]

    def nid(prefix):
        seq[0] += 1
        return f"{prefix}{seq[0]}"

    def connect(a, b, label=None, a_side="bottom", b_side="top", label_pos=None):
        ed = {"from": a.id, "from_side": a_side, "to": b.id, "to_side": b_side}
        if label:
            ed["label"] = label
        if label_pos:
            ed["label_pos"] = label_pos
        edges.append(ed)

    def add_chain(chain, decision, opts):
        """Left-hand No branch of a decision."""
        built = []
        total_h = 0
        for idx, st in enumerate(chain):
            shape, text = st[0], st[1]
            o = st[2] if len(st) > 2 and isinstance(st[2], dict) else {}
            w = left_w if shape != "terminator" else 200
            x = left_x if shape != "terminator" else left_x + (left_w - 200) // 2
            h = _auto_h(shape, text, w)
            built.append((shape, text, o, x, w, h))
            total_h += h + (22 if idx else 0)
        by = decision.y + decision.h / 2 - total_h / 2
        by = max(16, by)
        made = []
        for idx, (shape, text, o, x, w, h) in enumerate(built):
            color = _STEP_COLORS.get(o.get("color", ""), RED if shape == "process" else BLUE)
            if shape == "terminator":
                color = BLUE
            node = Node(nid("n"), shape, x, by, w, h, text, color,
                        fs=o.get("fs", 12.5 if shape == "process" else 13))
            nodes.append(node)
            made.append(node)
            if idx == 0:
                connect(decision, node, opts.get("no_label", "No"), "left", "right")
            else:
                connect(made[idx - 1], node)
            by += h + (22 if not (shape == "decision") else 26)
        return made

    y = 20
    prev = None
    max_bottom = 0
    for st in steps:
        shape = st[0]
        if shape == "db":
            text = st[1]
            label = st[2] if len(st) > 2 else "Insert / Update"
            db_node = Node(nid("db"), "database", db_x, max(16, prev.y + prev.h / 2 - 65),
                           db_w, 130, text, PURPLE, fs=12.5)
            nodes.append(db_node)
            mx = (prev.x + prev.w + db_node.x) / 2
            my = db_node.y + db_node.h / 2
            connect(prev, db_node, label, "right", "left", label_pos=(mx, my - 14))
            max_bottom = max(max_bottom, db_node.y + db_node.h)
            continue

        text = st[1]
        no_steps = None
        opts = {}
        if shape == "decision":
            if len(st) > 2 and isinstance(st[2], list):
                no_steps = st[2]
            if len(st) > 2 and isinstance(st[2], dict):
                opts = st[2]
            if len(st) > 3 and isinstance(st[3], dict):
                opts = st[3]
        elif len(st) > 2 and isinstance(st[2], dict):
            opts = st[2]

        if shape == "terminator":
            w, h = 300, 50
            x = main_x + (main_w - w) // 2
            color = BLUE
        elif shape == "decision":
            w, h = 300, _auto_h("decision", text)
            x = main_x + (main_w - w) // 2
            color = YELLOW
        else:
            w, h = main_w, _auto_h(shape, text, main_w)
            x = main_x
            color = _STEP_COLORS.get(opts.get("color", ""),
                                     PURPLE if shape == "predefined" else BLUE)

        node = Node(nid("n"), shape, x, y, w, h, text, color, fs=opts.get("fs", 13.5))
        nodes.append(node)
        if prev is not None:
            connect(prev, node, opts.get("in_label", "Yes" if prev.shape == "decision" else None))
        if shape == "decision":
            if no_steps is None:
                no_steps = [("process", "Display Error Message", {"color": "red"}),
                            ("terminator", "End")]
            add_chain(no_steps, node, opts)
        max_bottom = max(max_bottom, node.y + node.h)
        prev = node
        y = node.y + node.h + (40 if shape == "decision" else 28)

    return build_diagram({
        "id": diagram_id, "name": page_name, "title": title,
        "w": W, "h": int(max_bottom + 36), "subdir": "modules",
        "nodes": nodes, "edges": edges,
    })


def module_specs():
    DB = "MongoDB (NoSQL)\nDatabase: mgm_isp"
    flows = []

    flows.append(("module-dashboard", "4. Dashboard", "MGM ISP - Dashboard System Flow", [
        ("terminator", "Start - Logged-in User (Admin / Staff / Customer)"),
        ("process", "Open Dashboard (default page after login)"),
        ("process", "Call API: GET /api/dashboard\n(with Bearer token)"),
        ("decision", "Session valid?", [("process", "Display 'Session expired'\n-> redirect to Login", {"color": "red"}),
                                        ("terminator", "End")], {"no_label": "No"}),
        ("process", "Aggregate data by role:\nAdmin/Staff -> all data\nCustomer -> own records only"),
        ("db", DB + "\ncustomers, subscriptions, payments,\nnetworks, complaints, invoices", "Read"),
        ("io", "Display stat cards: Total Customers, Active\nSubscriptions, Paid This Month, Online Networks"),
        ("io", "Display Monthly Revenue chart, Invoice progress\nbar and Recent Customers table"),
        ("terminator", "End"),
    ]))

    flows.append(("module-packages", "5. Internet Packages", "MGM ISP - Internet Packages System Flow", [
        ("terminator", "Start - Admin / Staff"),
        ("process", "Open 'Internet Packages' from sidebar"),
        ("process", "Call API: GET /api/packages"),
        ("io", "Display package list\n(Code, Name, Type, Speed, Price, Duration, Status)"),
        ("process", "Click '+ Add Package' (or Edit existing package)"),
        ("io", "Input: Code, Package Name, Type, Speed, Price,\nDuration, Status (Active / Inactive)"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/packages"),
        ("process", "Generate record ID & save package"),
        ("db", DB + "\npackages collection"),
        ("process", "Refresh package list & show\n'Package saved successfully'", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-subscriptions", "6. Subscriptions", "MGM ISP - Subscriptions System Flow", [
        ("terminator", "Start - Admin / Staff"),
        ("process", "Open 'Subscriptions' from sidebar"),
        ("process", "Call API: GET /api/subscriptions"),
        ("io", "Display subscriptions with Customer name\n& Package name\n(Code, Start Date, End Date, Status)"),
        ("process", "Click '+ Add Subscription' (or edit for renewal)"),
        ("io", "Select Customer, select Package,\ninput Start Date, End Date, Status"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/subscriptions\n(save customer_id, package_id)"),
        ("db", DB + "\nsubscriptions collection"),
        ("process", "Refresh list & show Success message", {"color": "green"}),
        ("process", "Status = Active -> counted as\n'Active Subscriptions' on Dashboard"),
        ("terminator", "End"),
    ]))

    flows.append(("module-installations", "7. Installations", "MGM ISP - Installations System Flow", [
        ("terminator", "Start - Admin / Staff"),
        ("process", "Open 'Installations' from sidebar"),
        ("process", "Call API: GET /api/installations"),
        ("io", "Display installation schedule\n(Code, Customer, Date, Address, Technician, Status)"),
        ("process", "Click '+ Add Installation'"),
        ("io", "Select Customer, input Date, Address,\nTechnician name, Status"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/installations"),
        ("process", "Save installation record\n(link customer_id -> Customer name)"),
        ("db", DB + "\ninstallations collection"),
        ("process", "Technician installs service\n& staff updates Status (Done)", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-network", "8. Network", "MGM ISP - Network System Flow", [
        ("terminator", "Start - Admin / Staff"),
        ("process", "Open 'Network' from sidebar"),
        ("process", "Call API: GET /api/networks"),
        ("io", "Display network list\n(Code, Network Name, Type, Location, Status)"),
        ("process", "Click '+ Add Network' (or Edit / Delete)"),
        ("io", "Input: Code, Network Name, Type, Location,\nStatus (Online / Offline)"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/networks"),
        ("process", "Save network record"),
        ("db", DB + "\nnetworks collection"),
        ("process", "If Status = Online -> 'Online Networks'\ncounter on Dashboard uses this record", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-routers", "9. Routers", "MGM ISP - Routers System Flow", [
        ("terminator", "Start - Admin / Staff"),
        ("process", "Open 'Routers' from sidebar"),
        ("process", "Call API: GET /api/routers"),
        ("io", "Display routers with Network name\n(Code, Router Name, Model, IP Address, Status)"),
        ("process", "Click '+ Add Router'"),
        ("io", "Input Code, Router Name, Model, IP Address,\nselect Network, Status"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/routers"),
        ("process", "Save router record linked to network_id"),
        ("db", DB + "\nrouters collection\n(link -> networks)"),
        ("process", "Refresh list & show Success message", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-monitoring", "10. Service Monitoring", "MGM ISP - Service Monitoring System Flow", [
        ("terminator", "Start - Admin / Staff"),
        ("process", "Open 'Service Monitoring' from sidebar"),
        ("process", "Call API: GET /api/monitoring"),
        ("io", "Display monitoring history\n(Date/Time, Network, Download, Upload, Latency, Packet Loss)"),
        ("process", "Click '+ Add Monitoring Record'"),
        ("io", "Select Network, input Date/Time, Download,\nUpload, Connection Status, Latency, Packet Loss"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/monitoring"),
        ("process", "Save monitoring record linked to network_id"),
        ("db", DB + "\nmonitoring collection"),
        ("decision", "Connection OK?\n(latency / packet loss normal)",
         [("process", "Flag network issue -> follow up\nvia Call Center & Support", {"color": "yellow"}),
          ("terminator", "End")], {"no_label": "No"}),
        ("process", "Show Success & refresh monitoring history", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-support", "11. Call Center & Support", "MGM ISP - Call Center & Support System Flow", [
        ("terminator", "Start - Admin / Staff / Customer"),
        ("process", "Open 'Call Center & Support' from sidebar"),
        ("process", "Call API: GET /api/complaints\n(Customer sees own cases only)"),
        ("io", "Display support cases\n(Code, Customer, Type, Date, Description, Status, Staff)"),
        ("process", "Click '+ Add Complaint'\n(Customer can create own complaint)"),
        ("io", "Select Customer (auto for Customer role), input\nType, Date, Description"),
        ("decision", "Valid Input?"),
        ("process", "Generate code CMP-0001 (auto)\n& assign staff"),
        ("process", "Call API: POST /api/complaints"),
        ("db", DB + "\ncomplaints collection"),
        ("decision", "Case Resolved?",
         [("process", "Set Status = Open / In Progress\n& follow up later", {"color": "yellow"}),
          ("terminator", "End")], {"no_label": "No"}),
        ("process", "Set Status = Resolved / Closed", {"color": "green"}),
        ("process", "Refresh list & show Success message", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-payments", "12. Payments", "MGM ISP - Payments System Flow", [
        ("terminator", "Start - Admin / Staff"),
        ("process", "Open 'Payments' from sidebar"),
        ("process", "Call API: GET /api/payments"),
        ("io", "Display payments\n(Code, Customer, Subscription, Date, Amount, Method, Status)"),
        ("process", "Click '+ Add Payment'"),
        ("io", "Select Customer & Subscription, input Date,\nAmount, Method, Status (Paid / Pending)"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/payments"),
        ("process", "Save payment record linked to\ncustomer_id & subscription_id"),
        ("db", DB + "\npayments collection"),
        ("decision", "Status = Paid?",
         [("process", "Keep as Pending -> not counted\nin revenue", {"color": "yellow"}),
          ("terminator", "End")], {"no_label": "No"}),
        ("process", "Add Amount to Monthly Revenue &\n'Paid This Month' on Dashboard", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-invoices", "13. Invoices", "MGM ISP - Invoices System Flow", [
        ("terminator", "Start - Admin / Staff"),
        ("process", "Open 'Invoices' from sidebar"),
        ("process", "Call API: GET /api/invoices"),
        ("io", "Display invoices\n(Invoice No., Customer, Date, Due Date, Total, Status)"),
        ("process", "Click '+ Add Invoice'"),
        ("io", "Input Invoice No., select Customer, Date,\nDue Date, Total, Status (Paid / Unpaid)"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/invoices"),
        ("process", "Save invoice record linked to customer_id"),
        ("db", DB + "\ninvoices collection"),
        ("decision", "Status = Paid?",
         [("process", "Keep Unpaid -> show in pending\ninvoice list", {"color": "yellow"}),
          ("terminator", "End")], {"no_label": "No"}),
        ("process", "Increment 'Invoices Paid' progress\nbar on Dashboard", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-staff", "14. Staff Records", "MGM ISP - Staff Records System Flow", [
        ("terminator", "Start - Admin"),
        ("process", "Open 'Staff Records' from sidebar"),
        ("process", "Call API: GET /api/staff"),
        ("io", "Display staff list\n(Code, Name, Department, Position, Level, Phone, Status)"),
        ("process", "Click '+ Add Staff' (or Edit / Delete)"),
        ("io", "Input: Code, Staff Name, Department, Position,\nLevel, Phone, Status"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/staff"),
        ("process", "Save staff record"),
        ("db", DB + "\nstaff collection"),
        ("process", "Refresh staff list & show Success message", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-security", "15. Security & Access", "MGM ISP - Security & Access System Flow", [
        ("terminator", "Start - Admin"),
        ("process", "Open 'Security & Access' from sidebar"),
        ("process", "Call API: GET /api/users\n(password is never returned)"),
        ("io", "Display accounts\n(Username, Role, linked Customer, Status, Last Login)"),
        ("process", "Click '+ Add User' (or Edit / Delete)"),
        ("io", "Input Username, Role (Admin / Customer),\nCustomer link, Password (12-128 chars), Status"),
        ("decision", "Role rules valid?"),
        ("process", "If Role = Customer -> require linked Customer\nIf Role = Admin -> remove customer link"),
        ("process", "Hash password with scrypt (salt + hash)"),
        ("process", "Call API: POST /api/users"),
        ("db", DB + "\nusers collection"),
        ("process", "Refresh accounts & show Success message", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-promotions", "16. Promotions", "MGM ISP - Promotions System Flow", [
        ("terminator", "Start - Admin / Staff"),
        ("process", "Open 'Promotions' from sidebar"),
        ("process", "Call API: GET /api/promotions"),
        ("io", "Display promotions\n(Code, Name, Type, Value, Start Date, End Date, Status)"),
        ("process", "Click '+ Add Promotion'"),
        ("io", "Input Code, Name, Type, Value,\nStart Date, End Date, Status"),
        ("decision", "Valid Input?"),
        ("process", "Call API: POST /api/promotions"),
        ("process", "Save promotion record"),
        ("db", DB + "\npromotions collection"),
        ("process", "Refresh promotions & show Success message", {"color": "green"}),
        ("terminator", "End"),
    ]))

    flows.append(("module-reports", "17. Reports", "MGM ISP - Reports System Flow", [
        ("terminator", "Start - Admin"),
        ("process", "Open 'Reports' from sidebar"),
        ("process", "Call API: GET /api/reports"),
        ("predefined", "Group records by status:\ncustomers, subscriptions, payments (sum amount),\nnetworks, complaints"),
        ("db", DB + "\naggregate counts & totals", "Aggregate"),
        ("decision", "Records found?",
         [("process", "Display 'No data'", {"color": "yellow"}), ("terminator", "End")],
         {"no_label": "No"}),
        ("io", "Display summary reports & status charts"),
        ("terminator", "End"),
    ]))

    return [build_module_diagram(fid, page, title, steps) for fid, page, title, steps in flows]


def write_drawio(diagrams):
    pages = []
    for d in diagrams:
        cells = to_drawio_cells(d)
        pages.append(
            f'  <diagram id="{d["id"]}" name="{esc(d["name"])}">\n'
            f'    <mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" '
            f'arrows="1" fold="1" page="1" pageScale="1" pageWidth="{d["w"]}" pageHeight="{d["h"]}" math="0" shadow="0">\n'
            f'      <root>\n        <mxCell id="0"/>\n        <mxCell id="1" parent="0"/>\n'
            f'{cells}\n      </root>\n    </mxGraphModel>\n  </diagram>'
        )
    xml = ('<mxfile host="app.diagrams.net" agent="MGM ISP SA_II docs" version="24.0.0" type="device">\n'
           + "\n".join(pages) + "\n</mxfile>\n")
    (OUT / "MGM_ISP_Diagrams.drawio").write_text(xml, encoding="utf-8")


def find_chrome():
    candidates = [
        shutil.which("chrome"),
        shutil.which("msedge"),
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]
    for c in candidates:
        if c and Path(c).exists():
            return c
    return None


def render_png(diagram):
    """Export the SVG to PNG with headless Chrome/Edge (same size as the SVG)."""
    chrome = find_chrome()
    if not chrome:
        print("  (Chrome/Edge not found - skipped PNG export, open the .svg manually)")
        return
    out_dir = OUT / diagram.get("subdir", "")
    svg = (out_dir / f"{diagram['id']}.svg").resolve()
    png = out_dir / f"{diagram['id']}.png"
    w, h = diagram["w"], diagram["h"] + TOP_PAD
    subprocess.run([
        chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars",
        "--default-background-color=FFFFFFFF",
        f"--screenshot={png}", f"--window-size={w},{h}", svg.as_uri(),
    ], check=False, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    if png.exists():
        print("  png:", diagram.get("subdir", "") + "/" + png.name if diagram.get("subdir") else png.name, f"{w}x{h}")


def main():
    diagrams = [diagram_system_flow(), diagram_add_customer(), diagram_deployment()] + module_specs()
    write_drawio(diagrams)
    for d in diagrams:
        out_dir = OUT / d.get("subdir", "")
        out_dir.mkdir(parents=True, exist_ok=True)
        svg = to_svg(d)
        (out_dir / f"{d['id']}.svg").write_text(svg, encoding="utf-8")
        print("wrote", d["id"], f"{d['w']}x{d['h']}")
        render_png(d)


if __name__ == "__main__":
    main()
