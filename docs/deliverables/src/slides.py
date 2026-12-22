"""Builds D5-demo-slides.pptx. Needs python-pptx."""
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Inches, Pt

SRC = Path(__file__).parent
PURPLE = RGBColor(0x4B, 0x3A, 0x7A)

prs = Presentation()
prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)


def slide(title, notes):
    s = prs.slides.add_slide(prs.slide_layouts[5])
    t = s.shapes.title
    t.left, t.top, t.width, t.height = Inches(0.6), Inches(0.3), Inches(12.1), Inches(1.0)
    t.text = title
    t.text_frame.paragraphs[0].font.size = Pt(36)
    t.text_frame.paragraphs[0].font.color.rgb = PURPLE
    s.notes_slide.notes_text_frame.text = notes
    return s


def bullets(s, lines, top=1.6, size=24, font=None):
    tf = s.shapes.add_textbox(Inches(0.8), Inches(top), Inches(11.8), Inches(5.3)).text_frame
    tf.word_wrap = True
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = line
        p.font.size = Pt(size)
        if font:
            p.font.name = font
        p.space_after = Pt(12)


bullets(slide("Course Notice Board: the problem (1 min)",
              "Speaker: Amr. Say who the users are, the problem, and name the two components."),
        ["Course announcements get lost across chat groups",
         "Instructors post notices; students read them",
         "Two components: a Node.js app (React page + API) and PostgreSQL",
         "CET 322, Track B (Education). All data is invented"])

s = slide("One service, four ways (2 min)",
          "Speaker: Pavlly. Walk left to right, then explain why the app is on Kubernetes "
          "(stateless) and the database on the VM (stateful, fixed address).")
s.shapes.add_picture(str(SRC / "diagram.png"), Inches(0.67), Inches(1.5), width=Inches(12))

bullets(slide("Live: hybrid deployment, then scale (4 min)",
              "Speaker: Mohammed. VM and cluster already running. Post a notice, show it on the page, "
              "show it in psql on the VM, then scale. Reload the page to see other Pod names in the footer."),
        ["kubectl get pods -l app=notice-board",
         "Post a notice in the browser",
         "On the VM:  psql -h localhost -U notice -d notices -c \"SELECT id,title FROM notices;\"",
         "kubectl scale deployment notice-board --replicas=4",
         "kubectl get pods -l app=notice-board"], size=20, font="Consolas")

bullets(slide("Self-healing test (1 min)",
              "Speaker: Khaled. The TA chooses the Pod. Delete it, list Pods, reload the page, "
              "and point to the notice that is still there."),
        ["kubectl delete pod <the Pod the TA chooses>",
         "kubectl get pods -l app=notice-board",
         "Reload the page: still answering, notices intact"], font="Consolas")

s = slide("Results and conclusion (2 min)",
          "Speaker: Fares. Read the table, then the conclusion. Say which values are single samples.")
rows = [
    ("Measure", "VM", "Containers", "Kubernetes", "Hybrid"),
    ("Start time", "32.8 s", "6.4 s", "12.0 s", "6.1 s (app only)"),
    ("Disk", "16.8 GB", "258 + 667 MB images", "3.9 GB (cluster)", "4.0 + 16.8 GB"),
    ("Idle memory", "1321 MB", "about 46 MiB", "1.04 GiB", "1.16 GiB + 1321 MB"),
    ("App stopped", "back in 3.4 s", "back in 1.9 s", "2.9 to 30 s (back-off)", "2.0 to 27 s (back-off)"),
    ("Four copies", "manual setup", "fails: port conflict", "one command, 1.8 s", "one command, 1.7 s"),
]
table = s.shapes.add_table(len(rows), 5, Inches(0.6), Inches(1.5), Inches(12.1), Inches(3.6)).table
for r, row in enumerate(rows):
    for c, value in enumerate(row):
        cell = table.cell(r, c)
        cell.text = value
        cell.text_frame.paragraphs[0].font.size = Pt(16)
bullets(s, ["Containers were lightest; the VM was heaviest and slowest to start; Kubernetes adds self-healing and one-command "
            "scaling; hybrid keeps the data independent of the Pods"], top=5.6, size=20)

prs.save(SRC.parent / "D5-demo-slides.pptx")
print(len(prs.slides), "slides")
