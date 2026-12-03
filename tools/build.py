#!/usr/bin/env python3
"""Valida i empaqueta el banc de preguntes per a l'app.

Llegeix:   content/models/*.json      (preguntes extretes dels models d'examen)
           content/generades/*.json   (preguntes generades a partir dels resums)
           content/manuals/*.json     (preguntes escrites a mà)
Escriu:    data/questions/<tipus>/<tema>-<nivell>.json  (un fitxer petit per combinació)
           data/index.json                              (recompte i llista de fitxers)

Ús:  python3 tools/build.py          -> valida i genera
     python3 tools/build.py --check  -> només valida (per a GitHub Actions)
"""
import json, glob, os, re, sys, hashlib, unicodedata, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TYPES = ("teoric", "practic"); LEVELS = ("PRINCIPIANTE", "MEDIUM", "MASTER")
topics = {t["id"] for t in json.load(open(os.path.join(ROOT, "data/topics.json"), encoding="utf-8"))["topics"]}

def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in s if unicodedata.category(c) != "Mn")).strip()

def validate(q, where):
    errs = []
    for k in ("id", "type", "topic", "level", "question", "options", "answer", "explanation"):
        if k not in q or q[k] in (None, ""): errs.append(f"falta '{k}'")
    if q.get("type") not in TYPES: errs.append(f"type ha de ser {TYPES}")
    if q.get("level") not in LEVELS: errs.append(f"level ha de ser {LEVELS}")
    if q.get("topic") not in topics: errs.append(f"topic '{q.get('topic')}' no és a data/topics.json")
    o = q.get("options")
    if not isinstance(o, list) or len(o) != 4 or any(not str(x).strip() for x in o): errs.append("calen exactament 4 opcions no buides")
    if not isinstance(q.get("answer"), int) or not 0 <= q.get("answer", -1) <= 3: errs.append("answer ha de ser 0, 1, 2 o 3")
    return [f"{where} [{q.get('id','?')}]: {e}" for e in errs]

def main(check=False):
    files = sorted(glob.glob(os.path.join(ROOT, "content/models/*.json")) + glob.glob(os.path.join(ROOT, "content/generades/*.json")) + glob.glob(os.path.join(ROOT, "content/manuals/*.json")))
    allq, errs, ids, seen, dups = [], [], set(), {}, 0
    for f in files:
        rel = os.path.relpath(f, ROOT)
        try: data = json.load(open(f, encoding="utf-8"))
        except Exception as e: errs.append(f"{rel}: JSON invàlid ({e})"); continue
        for q in data:
            e = validate(q, rel)
            if e: errs += e; continue
            if q["id"] in ids: errs.append(f"{rel} [{q['id']}]: id repetit"); continue
            key = hashlib.sha1((norm(q["question"]) + "|" + norm(q["options"][q["answer"]])).encode()).hexdigest()
            if key in seen: dups += 1; continue  # mateixa pregunta i resposta: es descarta
            seen[key] = q["id"]; ids.add(q["id"])
            q.setdefault("context", ""); q.setdefault("source", ""); q.setdefault("origin", "model" if "/models/" in f else "resum")
            allq.append(q)
    if errs:
        print("ERRORS:"); [print("  -", e) for e in errs[:200]]; sys.exit(1)
    print(f"{len(allq)} preguntes vàlides ({dups} duplicades descartades) de {len(files)} fitxers")
    if check: return
    outdir = os.path.join(ROOT, "data/questions")
    for old in glob.glob(os.path.join(outdir, "*/*.json")): os.remove(old)
    shards, counts = {}, {t: {} for t in TYPES}
    for q in allq:
        shards.setdefault((q["type"], q["topic"], q["level"]), []).append(
            {k: q[k] for k in ("id", "context", "question", "options", "answer", "explanation", "source") if q.get(k) not in (None, "")})
    index = []
    for (ty, tp, lv), qs in sorted(shards.items()):
        os.makedirs(os.path.join(outdir, ty), exist_ok=True)
        fn = f"questions/{ty}/{tp}-{lv.lower()}.json"
        body = json.dumps(qs, ensure_ascii=False, separators=(",", ":"))
        open(os.path.join(ROOT, "data", fn), "w", encoding="utf-8").write(body)
        index.append({"type": ty, "topic": tp, "level": lv, "file": fn, "count": len(qs), "hash": hashlib.sha1(body.encode()).hexdigest()[:10]})
        counts[ty].setdefault(tp, {}); counts[ty][tp][lv] = len(qs)
    json.dump({"version": datetime.datetime.now().strftime("%Y%m%d%H%M"), "total": len(allq),
               "totals": {t: sum(s["count"] for s in index if s["type"] == t) for t in TYPES},
               "shards": index}, open(os.path.join(ROOT, "data/index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for t in TYPES: print(f"  {t}: {sum(s['count'] for s in index if s['type']==t)} preguntes en {sum(1 for s in index if s['type']==t)} fitxers")

if __name__ == "__main__":
    main("--check" in sys.argv)
