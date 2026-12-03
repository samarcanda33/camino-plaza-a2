# Instruccions pas a pas

## A. Publicar l'app a GitHub (només la primera vegada, uns 10 minuts)

1. Crea un compte gratuït a https://github.com si no en tens.
2. Clica **New repository** (botó verd o el "+" de dalt a la dreta).
   - Nom: per exemple `camino-plaza-a2`.
   - Tria **Public** (GitHub Pages és gratuït amb repositoris públics; vegeu l'avís de privacitat al final).
   - Clica **Create repository**.
3. Descomprimeix el ZIP a l'ordinador.
4. A la pàgina del repositori, clica **uploading an existing file** (o **Add file → Upload files**).
   Arrossega-hi **tot el contingut** de la carpeta `camino-plaza-a2` (no la carpeta en si, sinó el que hi ha a dins:
   `index.html`, `css`, `js`, `data`, `icons`, etc.). Clica **Commit changes**.
   - Nota: la càrrega web no puja carpetes que comencin per punt (`.github`, `.nojekyll`). No passa res: l'app funciona
     igual. Si vols la validació automàtica, crea el fitxer a mà: **Add file → Create new file**, nom
     `.github/workflows/valida.yml` i enganxa-hi el contingut del fitxer del ZIP.
5. Ves a **Settings → Pages**. A "Build and deployment", Source: **Deploy from a branch**; Branch: **main** i carpeta
   **/ (root)**. Clica **Save**.
6. En 1-2 minuts, a la mateixa pàgina apareixerà l'adreça: `https://<el-teu-usuari>.github.io/camino-plaza-a2/`.
   Aquest és l'enllaç per obrir-la i compartir-la.

## B. Posar-la a la pantalla d'inici del mòbil

**iPhone (Safari)**
1. Obre l'enllaç amb **Safari** (no amb Chrome ni des d'una altra app).
2. Toca el botó **Compartir** (quadrat amb fletxa amunt).
3. Tria **Afegir a la pantalla d'inici** → **Afegir**.

**Android (Chrome)**
1. Obre l'enllaç amb **Chrome**.
2. Toca el menú **⋮** → **Instal·la l'aplicació** (o **Afegeix a la pantalla d'inici**).

Des d'aleshores s'obre a pantalla completa amb la icona de la diana, i funciona sense connexió.
Per compartir-la, envia l'enllaç: cada persona crea el seu perfil al seu mòbil.

## C. Posar el teu logotip

L'app ja porta el teu logotip (`icons/logo.png`). Si algun dia el vols canviar:

- **Opció fàcil (ordinador amb Python)**: `pip install pillow` i `python3 tools/make_icons.py el-meu-logo.png`.
  Crea totes les icones a `icons/`. Puja-les i canvia `VERSION` a `sw.js` (per exemple de `"v2"` a `"v3"`).
- **Opció sense programes**: prepara la imatge en quadrat amb qualsevol editor i desa-la amb aquests noms i mides
  dins `icons/`: `icon-192.png` (192×192), `icon-512.png` (512×512), `icon-maskable-512.png` (512×512 amb marge),
  `apple-touch-icon.png` (180×180), `favicon-32.png` (32×32) i `logo.png` (512×512). Puja-les al repositori.
- Al mòbil, si ja tenies l'app instal·lada, esborra-la de la pantalla d'inici i torna-la a afegir per veure la icona nova.

## D. Afegir resums del temari

1. Desa el PDF fora de la carpeta que puges a GitHub (p. ex. a `originals-no-pujar/resums/`).
2. Executa `python3 tools/resum_to_md.py "../originals-no-pujar/resums/Tema 27 ....pdf"`.
   Crea (o amplia) `content/resums/tNN.md`. El tema es dedueix del número "Tema N" del nom del fitxer;
   si no, afegeix `--topic t19`.
3. Si el tema és nou, afegeix-lo a `data/topics.json` (copia una línia i canvia `id`, `num`, `title` i `short`).
4. Els PDF que són només imatges (com "L'arquitectura de la Generalitat") no tenen text: cal transcriure'ls a mà
   al `.md` o passar-los per OCR.

També m'ho pots enviar a mi directament i ho preparo jo.

## E. Afegir models d'examen

1. Desa els PDF corregits (exportats de Google Forms) a `originals-no-pujar/models/`. El nom ha de contenir `teoric` o
   `practic` i el número del simulacre (p. ex. `A2 PEG simulacre pràctic 7.pdf`).
2. Executa `python3 tools/import_models.py ../originals-no-pujar/models/*.pdf`.
   L'script llegeix l'enunciat, les 4 opcions, la resposta correcta (també detecta l'opció marcada quan l'has
   encertat) i el comentari, i classifica per tema i nivell. Si una pregunta es va deixar en blanc i el PDF no mostra
   la correcta, l'avisa: afegeix-la al diccionari `MANUAL` de l'script.
3. Executa `python3 tools/build.py` i puja els canvis.

## F. Fer créixer el banc de preguntes (fins a 10.000 per tipus)

**Amb l'API de Claude (automàtic):**
1. `pip install anthropic pydantic`
2. Inicia sessió: `ant auth login` (compte de la Claude Console; no cal crear cap clau). Alternativa: crea una clau
   a https://console.anthropic.com i fes `export ANTHROPIC_API_KEY=...`.
3. Genera una tanda: `python3 tools/generate_questions.py --topic t19 --type practic --level MEDIUM --n 20`
4. Revisa el fitxer creat a `content/generades/` (pots corregir o esborrar preguntes; canvia `status` a `revisada`).
5. `python3 tools/build.py` i puja els canvis a GitHub. Els mòbils veuen les preguntes noves en obrir l'app.

Per omplir-ho tot de cop (Linux/Mac):
```bash
for t in t01 t02 t04 t05 t06 t07 t08 t09 t12 t14 t15 t16 t17 t18 t19 t20 t21 t22 t23 t24 t25 t26; do
  for ty in teoric practic; do for lv in PRINCIPIANTE MEDIUM MASTER; do
    python3 tools/generate_questions.py --topic $t --type $ty --level $lv --n 20
  done; done; done
python3 tools/build.py
```
Cada volta afegeix ~2.600 preguntes. Les crides a l'API tenen cost (es paga per ús a la Claude Console);
prova primer amb un tema per veure'n la qualitat i el cost.

**A mà:** crea un fitxer a `content/manuals/` (p. ex. `t20-permisos.json`) amb una llista de preguntes en el format
de `docs/ARQUITECTURA.md` i executa `python3 tools/build.py`. Si alguna cosa no quadra, l'script t'indica quina
pregunta i què falla.

**Amb mi:** envia'm resums o models i et retorno les preguntes ja en format i classificades.

## G. Pujar canvis a GitHub

- **Des del web**: entra a la carpeta del repositori, **Add file → Upload files**, arrossega els fitxers canviats
  (sobretot `data/` i `content/`) i **Commit changes**.
- **Amb GitHub Desktop** (recomanat si fas canvis sovint): https://desktop.github.com, clona el repositori, copia-hi
  els fitxers i clica **Commit** i **Push**.

## H. Privacitat (important)

- En un repositori **públic**, qualsevol persona amb l'enllaç pot veure les preguntes i els fitxers que hi pugis.
  Per això els PDF originals són a la carpeta `originals-no-pujar/` del ZIP, separada de l'app: no la pugis. Si els simulacres o
  resums són material d'una acadèmia, comprova que els pots compartir abans de publicar-los.
- Si vols el repositori **privat**, GitHub Pages requereix un pla de pagament (GitHub Pro). Alternativa gratuïta:
  Netlify o Cloudflare Pages connectats a un repositori privat.
- Els resultats i perfils mai surten del mòbil de cada persona, llevat que els exporti.

## I. Provar-la a l'ordinador abans de publicar

Dins la carpeta: `python3 -m http.server 8000` i obre http://localhost:8000 al navegador.
(Fer doble clic a `index.html` no funciona perquè el navegador bloqueja la lectura dels fitxers de preguntes.)

## J. Vídeos del canal

Cada tema de `data/topics.json` té el camp `videos` amb l'identificador del vídeo de YouTube de la llista
"Cos Gestió General A2 - Part Específica". L'app mostra l'enllaç "Vídeo de repàs" a l'explicació de cada pregunta
(correcció al moment) i a les preguntes fallades o en blanc del resum final. Per afegir o canviar un vídeo, copia
l'identificador (el que va després de `watch?v=` a l'enllaç) al tema corresponent.
