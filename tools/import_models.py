#!/usr/bin/env python3
"""Importa models d'examen (PDF de Google Forms corregits) al banc de preguntes.

Ús:
  python3 tools/import_models.py ../originals-no-pujar/models/*.pdf

Per cada PDF: extreu enunciat, 4 opcions, resposta correcta i comentari, classifica
per tema i nivell, i desa content/models/<nom>.json. Després executa tools/build.py.
El nom del fitxer ha de contenir "teoric" o "practic" i el número del simulacre.
"""
import sys, os, re, json, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
from parse_models import parse
from classify import classify_topic, difficulty_score, levels_by_quantile

LET = "abcd"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Respostes de preguntes deixades en blanc al simulacre (el PDF no mostra la correcta).
# Deduïdes del comentari oficial de cada pregunta. Clau: "<tipus><num>-<pregunta>".
MANUAL = {
    "T5-8": "a", "T1-16": "c", "T1-18": "c", "T1-30": "a", "P5-6": "d", "P1-17": "a",
    "P1-25": "b", "P1-26": "d", "P1-35": "a", "T2-15": "a", "T2-16": "b", "T2-18": "b",
    "T2-20": "c", "T2-21": "d",
}
EXTRA_OPT = {"P4-9": "e-NOTUM."}  # pregunta original amb només 3 opcions

def kind_num(path):
    b = unicodedata.normalize("NFD", os.path.basename(path).lower())
    b = "".join(c for c in b if unicodedata.category(c) != "Mn")
    kind = "P" if re.search(r"pr.?ctic", b) else "T"
    m = re.search(r"simulacre[ _-]*(?:pr.?ctic[ _-]*)?(\d+)", b)
    return kind, int(m.group(1)) if m else 0

def main(paths):
    os.makedirs(os.path.join(ROOT, "content/models"), exist_ok=True)
    total = 0
    for p in paths:
        kind, num = kind_num(p)
        raw = parse(p, kind, num)
        qtype = "practic" if kind == "P" else "teoric"
        out, prev = [], None
        for q in raw:
            key = f"{kind}{num}-{q['n']}"
            opts = q["opts"]
            if key in EXTRA_OPT and len(opts) == 3: opts["d"] = EXTRA_OPT[key]
            if len(opts) != 4: print("  ! salto (no té 4 opcions):", key); continue
            correct = q["correct"] or MANUAL.get(key)
            if not correct: print("  ! salto (sense resposta correcta):", key); continue
            expl = re.split(r"\s*Reserva 1\s*:", q["expl"])[0].strip()
            options = [opts[k] for k in LET]
            topic = classify_topic(q["stem"], options, expl, prev); prev = topic
            out.append({
                "id": f"{'P' if kind=='P' else 'T'}-M{num}-{q['n']:02d}",
                "type": qtype,
                "topic": topic,
                "level": None, "_d": difficulty_score(qtype, q["stem"], options, expl),
                "context": q.get("ctx") if kind == "P" and q["n"] == 1 else "",
                "question": q["stem"],
                "options": options,
                "answer": LET.index(correct),
                "explanation": expl or "Revisa el tema corresponent al resum.",
                "source": f"Simulacre {'pràctic' if kind=='P' else 'teòric'} {num} · pregunta {q['n']}",
                "origin": "model",
                "status": "revisada",
            })
        for q, lv in zip(out, levels_by_quantile([q.pop("_d") for q in out])): q["level"] = lv
        name = f"simulacre-{qtype}-{num}.json"
        json.dump(out, open(os.path.join(ROOT, "content/models", name), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"{os.path.basename(p)} -> content/models/{name}: {len(out)} preguntes")
        total += len(out)
    print("Total:", total)

if __name__ == "__main__":
    main(sys.argv[1:])
