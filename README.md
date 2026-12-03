# CAMINO A LA PLAZA TEST A2

App web progressiva (PWA) per preparar les oposicions A2 de la Generalitat amb tests tipus test de 4 opcions,
correcció raonada, missatges de reforç positiu amb el teu nom, repàs d'errors i rànquing d'evolució.
Vinculada al canal [Camino a la Plaza](https://www.youtube.com/@CaminoalaPlaza). Funciona al mòbil com una app (icona a la pantalla d'inici), també sense connexió, i es publica gratis amb GitHub Pages.

- **Instruccions pas a pas** (publicar, instal·lar al mòbil, afegir resums i preguntes): [docs/INSTRUCCIONS.md](docs/INSTRUCCIONS.md)
- **Arquitectura tècnica**: [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)

## Què inclou

| Funció | Com funciona |
|---|---|
| Perfils | Cada persona crea el seu perfil (nom, color i PIN opcional). L'app la tracta pel nom a la benvinguda, als tests i als resultats. |
| Tests teòrics | 10, 25 o 50 preguntes. |
| Tests pràctics | 20, 35 o 40 preguntes (casos pràctics). |
| Nivells | PRINCIPIANTE, MEDIUM i MASTER (es poden combinar). Filtre per temes del temari (Temes 1 a 26). |
| Puntuació | Encert +1 · Error −0,25 · En blanc 0. Botó "Deixar en blanc" a cada pregunta. Nota sobre 10. |
| Correcció | "Al moment" (resultat, missatge i explicació després de cada pregunta) o "Al final". Es pot canviar durant el test. |
| Repàs d'errors | Cada error va al teu banc d'errors. Una pregunta es consolida quan l'encertes 2 vegades seguides. |
| Comptadors | Tests realitzats, encerts, errors, en blanc, punts acumulats i nota de l'últim test. |
| Rànquing | Rànquing històric de tots els perfils del dispositiu i gràfic d'evolució de la nota. |
| Dades | Es guarden al mòbil. Es poden exportar i importar (per canviar de mòbil o comparar rànquings). |

## Banc de preguntes inicial

- **420 preguntes reals** extretes dels 12 simulacres (6 teòrics × 30 i 6 pràctics × 40), amb la resposta correcta i el comentari raonat original, classificades per tema i nivell.
- **17 preguntes noves** redactades a partir dels resums dels Temes 24, 25 i 26 (els menys representats als simulacres).
- **Resums** dels Temes 1 a 26 convertits a text a `content/resums/` per generar-ne més.

## Estructura

```
index.html, manifest.webmanifest, sw.js   App i configuració PWA (offline)
css/  js/  icons/                          Disseny, lògica i icones
data/topics.json                           Llista de temes
data/index.json                            Índex del banc (es genera)
data/questions/<tipus>/<tema>-<nivell>.json  Preguntes empaquetades (es generen)
content/models/      Preguntes extretes dels models d'examen (JSON)
content/generades/   Preguntes noves generades dels resums (JSON)
content/manuals/     Preguntes que escriguis a mà (JSON)
content/resums/      Resums del temari en text (tNN.md)
tools/               Scripts: importar models, convertir resums, generar preguntes, validar i empaquetar
```

## Ordres principals

```bash
python3 tools/import_models.py ../originals-no-pujar/models/*.pdf   # models d'examen PDF -> preguntes
python3 tools/resum_to_md.py "../originals-no-pujar/resums/Tema 27.pdf"  # resum PDF -> text
python3 tools/generate_questions.py --topic t19 --type teoric --level MEDIUM --n 20  # IA
python3 tools/build.py                                     # valida i actualitza l'app
python3 tools/make_icons.py el-meu-logo.png                # posa el teu logotip
```

Per provar-la a l'ordinador: `python3 -m http.server 8000` i obre http://localhost:8000
