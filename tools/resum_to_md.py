#!/usr/bin/env python3
"""Converteix resums PDF a Markdown (content/resums/tNN.md) per generar preguntes.

Ús:  python3 tools/resum_to_md.py "../originals-no-pujar/resums/Tema 19.pdf" [--topic t19]
Si no passes --topic, es dedueix del número "Tema N" del nom del fitxer.
Requereix pdftotext (poppler-utils). Els PDF que són només imatge queden buits:
en aquest cas cal OCR o escriure el resum a mà en Markdown.
"""
import sys, os, re, json, subprocess, argparse, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
topics = json.load(open(os.path.join(ROOT, "data/topics.json"), encoding="utf-8"))["topics"]

def topic_for(name):
    m = re.search(r"tema[ _]*(\d+)", name, re.I)
    if not m:
        return "t00" if "arquitectura" in name.lower() else None
    n = int(m.group(1))
    for t in topics:
        a, *b = t["num"].split("-")
        if int(a) <= n <= int(b[0] if b else a): return t["id"]
    return None

ap = argparse.ArgumentParser(); ap.add_argument("pdfs", nargs="+"); ap.add_argument("--topic")
a = ap.parse_args()
for pdf in a.pdfs:
    tid = a.topic or topic_for(os.path.basename(pdf))
    if not tid: print("! No sé a quin tema correspon:", pdf, "(usa --topic tNN)"); continue
    txt = subprocess.run(["pdftotext", "-enc", "UTF-8", pdf, "-"], capture_output=True, text=True).stdout
    txt = re.sub(r"\n{3,}", "\n\n", txt).strip()
    title = next(t["title"] for t in topics if t["id"] == tid)
    out = os.path.join(ROOT, "content/resums", f"{tid}.md")
    mode = "a" if os.path.exists(out) else "w"
    with open(out, mode, encoding="utf-8") as f:
        if mode == "w":
            f.write(f"---\ntopic: {tid}\ntitle: \"{title}\"\n---\n\n")
        f.write(f"<!-- font: {os.path.basename(pdf)} · {datetime.date.today()} -->\n\n{txt}\n\n")
    print(f"{os.path.basename(pdf)} -> content/resums/{tid}.md ({len(txt.split())} paraules)")
