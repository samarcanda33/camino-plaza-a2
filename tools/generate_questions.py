#!/usr/bin/env python3
"""Genera preguntes noves a partir d'un resum (content/resums/tNN.md) amb l'API de Claude.

Ús:
  pip install anthropic pydantic
  ant auth login            # o bé: export ANTHROPIC_API_KEY=...
  python3 tools/generate_questions.py --topic t19 --type teoric --level MEDIUM --n 20
  python3 tools/build.py    # valida, elimina duplicats i actualitza l'app

Les preguntes es desen a content/generades/<tema>-<tipus>-<nivell>-<data>.json amb
"status": "pendent" perquè les revisis. Pren com a model d'estil les preguntes
reals dels simulacres del mateix tema (content/models/*.json).
"""
import argparse, json, glob, os, random, datetime, sys
from typing import List, Literal
import anthropic
from pydantic import BaseModel, Field

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL = "claude-opus-5-5"

class Q(BaseModel):
    context: str = Field(description="Enunciat del cas pràctic si n'hi ha; buit en preguntes teòriques")
    question: str
    options: List[str] = Field(description="Exactament 4 opcions, sense la lletra a) b) c) d)")
    answer: int = Field(description="Índex 0-3 de l'opció correcta")
    explanation: str = Field(description="Explicació raonada: per què és correcta i per què les altres no, citant la norma")
    source: str = Field(description="Apartat del resum d'on surt (p. ex. 'Resum Tema 19 · 2.1')")

class Batch(BaseModel):
    questions: List[Q]

LEVEL_GUIDE = {
    "PRINCIPIANTE": "conceptes bàsics, definicions i dades clau del resum; distractors clarament diferents",
    "MEDIUM": "aplicació de la norma, terminis, òrgans competents i excepcions; distractors plausibles",
    "MASTER": "detalls fins (articles, xifres, excepcions de les excepcions), opcions molt semblants entre si o del tipus 'totes/cap', com les preguntes més difícils dels simulacres",
}
TYPE_GUIDE = {
    "teoric": "preguntes teòriques directes sobre el temari",
    "practic": "preguntes de cas pràctic: comencen situant la persona opositora com a tècnica d'un departament de la Generalitat ('Treballes a...', 'El teu cap et demana...') i plantegen una situació real que cal resoldre aplicant la norma",
}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--topic", required=True); ap.add_argument("--type", choices=["teoric", "practic"], required=True)
    ap.add_argument("--level", choices=list(LEVEL_GUIDE), required=True); ap.add_argument("--n", type=int, default=15)
    a = ap.parse_args()
    resum_path = os.path.join(ROOT, "content/resums", f"{a.topic}.md")
    resum = open(resum_path, encoding="utf-8").read()
    if len(resum.split()) < 200: sys.exit(f"El resum {resum_path} és buit o massa curt.")
    models = [q for f in glob.glob(os.path.join(ROOT, "content/models/*.json")) for q in json.load(open(f, encoding="utf-8"))]
    same = [q for q in models if q["topic"] == a.topic and q["type"] == a.type] or [q for q in models if q["type"] == a.type]
    examples = random.sample(same, min(6, len(same)))
    existing = [q["question"] for f in glob.glob(os.path.join(ROOT, "content/*/*.json")) for q in json.load(open(f, encoding="utf-8")) if q.get("topic") == a.topic]

    system = ("Ets una persona experta en oposicions de la Generalitat de Catalunya (cos de gestió, subgrup A2) que redacta preguntes tipus test en català. "
              "Només fas servir informació que apareix al resum que se't dona; si una dada no hi és, no la inventes. "
              "Cada pregunta té 4 opcions i una única resposta correcta. Evita 'totes les anteriors' si no és imprescindible. "
              "Reparteix la posició de la resposta correcta entre les 4 opcions.")
    user = (f"<resum>\n{resum}\n</resum>\n\n"
            f"<exemples_estil>\n{json.dumps(examples, ensure_ascii=False, indent=1)}\n</exemples_estil>\n\n"
            f"<preguntes_existents>\n" + "\n".join(existing[-150:]) + "\n</preguntes_existents>\n\n"
            f"Redacta {a.n} preguntes noves de tipus {a.type} ({TYPE_GUIDE[a.type]}) amb nivell {a.level}: {LEVEL_GUIDE[a.level]}. "
            "No repeteixis cap pregunta existent. Cobreix apartats diferents del resum.")

    client = anthropic.Anthropic()
    try:
        resp = client.messages.parse(
            model=MODEL, max_tokens=32000,
            thinking={"type": "adaptive"}, output_config={"effort": "high"},
            system=system, messages=[{"role": "user", "content": user}],
            output_format=Batch,
            # Si el model principal rebutja la petició, el servidor prova automàticament un model alternatiu.
            extra_headers={"anthropic-beta": "server-side-fallback-2026-07-01"}, extra_body={"fallbacks": "default"},
        )
    except anthropic.RateLimitError: sys.exit("Límit de peticions: torna-ho a provar en uns minuts.")
    except anthropic.APIStatusError as e: sys.exit(f"Error de l'API ({e.status_code}): {e.message}")
    except anthropic.APIConnectionError: sys.exit("No s'ha pogut connectar amb l'API.")
    if resp.stop_reason == "refusal": sys.exit("La petició ha estat rebutjada pel model.")
    if resp.stop_reason == "max_tokens": print("Avís: resposta tallada; prova amb --n més petit.")
    batch = resp.parsed_output
    stamp = datetime.datetime.now().strftime("%Y%m%d%H%M")
    out = []
    for i, q in enumerate(batch.questions, 1):
        if len(q.options) != 4 or not 0 <= q.answer <= 3: continue
        out.append({"id": f"{'T' if a.type=='teoric' else 'P'}-G{stamp}-{a.topic}-{a.level[0]}{i:03d}", "type": a.type, "topic": a.topic, "level": a.level,
                    "context": q.context, "question": q.question, "options": q.options, "answer": q.answer,
                    "explanation": q.explanation, "source": q.source, "origin": "resum", "status": "pendent"})
    path = os.path.join(ROOT, "content/generades", f"{a.topic}-{a.type}-{a.level.lower()}-{stamp}.json")
    json.dump(out, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(out)} preguntes desades a {os.path.relpath(path, ROOT)}. Revisa-les i executa tools/build.py")

if __name__ == "__main__":
    main()
