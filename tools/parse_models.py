import sys, re, json, subprocess, os, html, glob, tempfile
from PIL import Image
from xml.etree import ElementTree as ET

def lines_of(pdf, tmp):
    out = os.path.join(tmp, 'bb.html')
    subprocess.run(['pdftotext', '-bbox-layout', pdf, out], check=True)
    txt = open(out, encoding='utf-8').read()
    txt = re.sub(r'<!DOCTYPE[^>]*>', '', txt)
    txt = re.sub(r'<meta[^>]*>', '', txt).replace('&nbsp;', ' ')
    root = ET.fromstring(txt)
    ns = {'x': 'http://www.w3.org/1999/xhtml'}
    res = []
    for pi, page in enumerate(root.iter('{http://www.w3.org/1999/xhtml}page'), 1):
        for line in page.iter('{http://www.w3.org/1999/xhtml}line'):
            words = [w.text or '' for w in line.iter('{http://www.w3.org/1999/xhtml}word')]
            res.append(dict(p=pi, x=float(line.get('xMin')), y0=float(line.get('yMin')), y1=float(line.get('yMax')), xmax=float(line.get('xMax')), t=' '.join(words)))
    return res

def render(pdf, tmp):
    subprocess.run(['pdftoppm', '-r', '144', '-gray', pdf, os.path.join(tmp, 'pg')], check=True)
    files = sorted(glob.glob(os.path.join(tmp, 'pg-*.pgm')))
    return {int(re.search(r'-(\d+)\.pgm$', f).group(1)): f for f in files}

def filled(imgs, cache, p, x, y0, y1):
    if p not in cache: cache[p] = Image.open(imgs[p])
    im = cache[p]
    cx, cy = int((x - 16.4) * 2), int((y0 + y1) / 2 * 2)
    vals = [im.getpixel((cx + dx, cy + dy)) for dx in range(-3, 4) for dy in range(-3, 4)]
    return sum(v < 128 for v in vals) > 20

SKIP = [re.compile(r'^\d+/\d+/\d+ \d+:\d+'), re.compile(r'^https?://'), re.compile(r'^A2 PEG simulacre')]
OPT = re.compile(r'^([a-d])\)\s*(.*)')
QH = re.compile(r'^(\d+)\.\s+(.*)')

def parse(pdf, kind, num):
    tmp = tempfile.mkdtemp()
    L = lines_of(pdf, tmp)
    imgs = render(pdf, tmp); cache = {}
    qs = []; cur = None; mode = None; context = []
    pre = True
    for ln in L:
        t = ln['t'].strip()
        if not t or any(r.search(t) for r in SKIP) or ln['y0'] > 805: continue
        if re.fullmatch(r'[01]/1', t) and ln['x'] > 480 and ln['y0'] < 800 and cur is not None:
            cur['score'] = int(t[0]); continue
        if t.startswith('Puntos totales') or t.startswith('Cadascuna') or t.startswith('Correo') or '@' in t: continue
        m = QH.match(t)
        if m and ln['x'] > 95 and ln['x'] < 112 and (cur is None or mode in ('opt', 'com', 'resp')) and int(m.group(1)) == (len(qs) + 1):
            stem = m.group(2)
            sc = re.search(r'\s([01])/1$', stem)
            score = None
            if sc: score = int(sc.group(1)); stem = stem[:sc.start()]
            cur = dict(n=int(m.group(1)), stem=stem, opts={}, sel=None, correct=None, expl='', score=score, ctx=' '.join(context).strip())
            context = []
            qs.append(cur); mode = 'stem'; continue
        if cur is None:
            context.append(t); continue
        if re.fullmatch(r'[01]/1', t) and mode == 'stem':
            cur['score'] = int(t[0]); continue
        if t == 'Respuesta correcta': mode = 'resp'; cur['_resp'] = ''; continue
        if t in ('Comentarios', 'Comentario'): mode = 'com'; continue
        mo = OPT.match(t)
        if mo and mode in ('stem', 'opt') and 100 < ln['x'] < 112:
            k = mo.group(1); cur['opts'][k] = mo.group(2); mode = 'opt'; cur['_last'] = k
            cur.setdefault('_geo', {})[k] = [ln['p'], ln['x'], ln['y0'], ln['y1']]
            continue
        if mode == 'stem': cur['stem'] += ' ' + t
        elif mode == 'opt':
            if ln['x'] < 100:  # back to left margin -> case text for next questions
                context.append(t); mode = 'ctx'
            else:
                cur['opts'][cur['_last']] += ' ' + t
                g = cur['_geo'][cur['_last']]
                if g[0] == ln['p']: g[3] = ln['y1']
        elif mode == 'resp': cur['_resp'] += ' ' + t
        elif mode == 'com':
            if ln['x'] < 100 and not cur['expl'] == '' and False: pass
            cur['expl'] += ' ' + t
        elif mode == 'ctx': context.append(t)
    out = []
    for q in qs:
        r = q.pop('_resp', None); q.pop('_last', None)
        for k, g in q.pop('_geo', {}).items():
            if filled(imgs, cache, *g): q['sel'] = k
        if r:
            mm = OPT.match(r.strip()); q['correct'] = mm.group(1) if mm else None
        elif q['score'] == 1: q['correct'] = q['sel']
        q['expl'] = re.sub(r'\s+', ' ', q['expl']).strip()
        q['stem'] = re.sub(r'\s+', ' ', q['stem']).strip()
        q['src'] = f'{kind}{num}'
        out.append(q)
    return out

if __name__ == "__cli__":
    allq = []
    for pdf, kind, num in json.loads(sys.argv[1]):
        qs = parse(pdf, kind, num)
        allq += qs
    json.dump(allq, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
