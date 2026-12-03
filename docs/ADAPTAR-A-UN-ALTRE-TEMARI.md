# Adaptar l'app a un altre temari

Aquesta app es pot reutilitzar per a qualsevol oposició o temari. El codi de l'app (`index.html`, `css/`, `js/`, `sw.js`)
no s'ha de tocar: tot el que depèn del temari és en fitxers de dades i en un parell de constants.

## Prompt per enganxar en un altre projecte de Claude

Puja el ZIP `camino-plaza-a2.zip` al nou projecte, juntament amb els resums i els models d'examen del nou temari,
i enganxa aquest missatge:

```
Adjunto el ZIP d'una PWA de tests d'oposicions ja feta i funcionant ("camino-plaza-a2"). Vull la mateixa app per a
un altre temari. Llegeix primer docs/ADAPTAR-A-UN-ALTRE-TEMARI.md i docs/ARQUITECTURA.md del ZIP i segueix aquests passos:
1. Crea data/topics.json nou a partir de l'índex dels resums que t'adjunto (un tema per resum).
2. Converteix els resums a content/resums/tNN.md amb tools/resum_to_md.py.
3. Importa els models d'examen amb tools/import_models.py (adapta KEYWORDS de tools/classify.py als temes nous
   i el diccionari MANUAL si hi ha preguntes en blanc sense resposta visible).
4. Esborra el contingut antic de content/models/ i content/generades/ i genera preguntes noves dels resums,
   amb el mateix format, repartides entre PRINCIPIANTE, MEDIUM i MASTER.
5. Canvia el nom de l'app, el logotip, el canal/vídeos i el nombre de preguntes per test segons et digui.
6. Executa tools/build.py, prova l'app i lliura'm el ZIP nou amb les instruccions per publicar-la a GitHub Pages.
Nom de la nova app: <NOM>. Tests teòrics de <X, Y, Z> preguntes i pràctics de <X, Y, Z>.
```

## Què cal canviar (llista completa)

| Què | On | Com |
|---|---|---|
| Temes | `data/topics.json` | Una entrada per tema: `id` (t01, t02...), `num` (número del tema al temari, p. ex. "9-11"), `title`, `short` (nom curt per als botons), `block`. Opcional: `videos` i `playlist`. |
| Resums | `content/resums/tNN.md` | `python3 tools/resum_to_md.py resum.pdf --topic tNN`. Esborra els `.md` antics. |
| Preguntes dels models | `content/models/*.json` | Esborra els antics. `python3 tools/import_models.py models/*.pdf` (format de PDF de Google Forms corregit). |
| Preguntes generades | `content/generades/*.json` | Esborra les antigues. `tools/generate_questions.py` o a mà amb el format de `docs/ARQUITECTURA.md`. |
| Classificació automàtica | `tools/classify.py` → `KEYWORDS` | Paraules clau de cada tema nou (lleis, òrgans, conceptes). |
| Respostes no visibles | `tools/import_models.py` → `MANUAL` | Buida-ho i omple-ho amb les preguntes del nou temari que es van deixar en blanc. |
| Nom de l'app | `index.html` (`<title>`, capçalera `brand-text`), `manifest.webmanifest` (`name`, `short_name`) | Text. |
| Logotip | `icons/` | `python3 tools/make_icons.py logo.png` |
| Canal de YouTube | `js/app.js` → constant `CHANNEL` | URL i nom; per amagar-lo, esborra les crides a `channelCard()`. |
| Vídeos per tema | `data/topics.json` → `videos: [{"label": "Tema 4", "youtube": "ID"}]` i `playlist` | Opcional. |
| Preguntes per test | `js/app.js` → constant `PRESETS` | Ara: `teoric: [10, 25, 50]`, `practic: [20, 35, 40]`. |
| Puntuació | `js/app.js` → `scoreOf` | Ara: encert +1, error −0,25, blanc 0. |
| Missatges motivadors | `js/messages.js` | Afegeix o canvia frases; `{n}` és el nom del perfil. |
| Colors | `css/app.css` → `:root` | Variables `--primary`, `--accent`, etc. (i el bloc fosc). |

Després de tot: `python3 tools/build.py` (valida i empaqueta), puja `VERSION` a `sw.js` i publica.

## Important

- Les preguntes dels models d'examen i els resums són del temari concret: no els barregis amb un temari nou.
- Si el repositori de GitHub és públic, les preguntes es poden veure. Els PDF originals no s'han de pujar.
