# Arquitectura tècnica

## 1. Principi: una app estàtica, sense servidor

GitHub Pages només serveix fitxers estàtics, així que l'app és HTML + CSS + JavaScript (mòduls ES, sense
frameworks ni pas de compilació). Avantatges: publicació gratuïta, zero manteniment, càrrega molt ràpida al mòbil
i es pot obrir amb un simple enllaç.

```
GitHub (repositori)  ──push──►  GitHub Pages (https://<usuari>.github.io/<repo>/)
      ▲                                    │
      │ tools/build.py                     ▼
 content/*.json  ──►  data/index.json + data/questions/*.json  ──►  Mòbil (PWA, offline)
 content/resums/*.md ──► tools/generate_questions.py (API de Claude) ──► content/generades/*.json
 ../originals-no-pujar/models/*.pdf ──► tools/import_models.py ──► content/models/*.json
```

## 2. PWA (icona a la pantalla d'inici i funcionament offline)

- `manifest.webmanifest`: nom, colors i icones (192, 512 i "maskable" per a Android; `apple-touch-icon` per a iPhone).
- `sw.js` (service worker): desa el codi de l'app la primera vegada; després s'obre a l'instant i sense connexió.
  Els fitxers de preguntes es desen a mesura que es fan servir. `data/index.json` es consulta sempre a la xarxa
  (si n'hi ha) perquè les preguntes noves arribin soles.
- Quan canviïs el codi de l'app (no les preguntes), puja `VERSION` a `sw.js`.

## 3. Banc de 10.000 preguntes per tipus sense alentir l'app

El problema d'un fitxer únic de 20.000 preguntes és que pesaria ~15 MB i el mòbil l'hauria de descarregar i
processar sencer. La solució és **fragmentar** (sharding):

- Font editable: `content/**/*.json` (un fitxer per model d'examen o per tanda generada).
- `tools/build.py` valida, elimina duplicats i genera **un fitxer per tipus × tema × nivell**:
  `data/questions/teoric/t19-medium.json`. Amb 23 temes × 3 nivells × 2 tipus = 138 fitxers.
  Amb 10.000 preguntes per tipus, cada fitxer té ~145 preguntes (~100 KB, ~25 KB comprimit).
- `data/index.json` (pocs KB) diu quantes preguntes hi ha a cada fitxer i el seu `hash`.
- Quan comences un test, l'app només descarrega els fitxers dels temes i nivells triats. Un test de tots els temes
  en un nivell en descarrega 23 (~2 MB la primera vegada; després queden desats i no es tornen a baixar fins que canvien,
  gràcies al `?v=hash`).
- El test es reparteix entre temes (round-robin) perquè no quedi concentrat en un de sol.

Si mai superes ~50.000 preguntes, el següent pas seria fragmentar també per subtema o passar a IndexedDB; l'estructura
actual ho permet sense canviar el format de les preguntes.

## 4. Format d'una pregunta

```json
{
  "id": "T-M1-04",
  "type": "teoric",                 // teoric | practic
  "topic": "t04",                   // id de data/topics.json
  "level": "PRINCIPIANTE",          // PRINCIPIANTE | MEDIUM | MASTER
  "context": "",                    // enunciat del cas pràctic (opcional)
  "question": "Segons l'article 59 de la Llei 19/2014, les cartes de serveis...",
  "options": ["...", "...", "...", "..."],   // sempre 4
  "answer": 2,                      // 0=A, 1=B, 2=C, 3=D
  "explanation": "Explicació raonada de per què és la correcta",
  "source": "Simulacre teòric 1 · pregunta 4",
  "origin": "model",                // model | resum | manual
  "status": "revisada"              // revisada | pendent
}
```

`tools/build.py --check` el valida (també automàticament a GitHub Actions a cada push).

## 5. Classificació per tema i nivell

- **Tema**: `tools/classify.py` busca paraules clau de cada tema del temari (lleis, òrgans, eines) a l'enunciat,
  l'explicació i les opcions. Com que els simulacres segueixen l'ordre del temari, si no troba cap coincidència
  agafa el tema de la pregunta anterior. Es pot corregir a mà al JSON.
- **Nivell** (preguntes dels models): puntuació de dificultat segons llargada, negacions ("quina NO..."), opcions
  combinades ("totes les anteriors"), xifres i articles concrets; dins de cada examen es reparteix ~35% PRINCIPIANTE,
  ~40% MEDIUM i ~25% MASTER. Les preguntes generades ja neixen amb el nivell demanat.

## 6. Perfils, dades i rànquing

- Sense servidor no hi ha comptes al núvol: cada perfil es guarda al mòbil (`localStorage`), amb PIN opcional
  (desat xifrat amb SHA-256) per si diverses persones comparteixen dispositiu.
- Es desa cada resultat (data, tipus, encerts, errors, blancs, punts, nota) i el banc d'errors per pregunta.
- Rànquing: compara tots els perfils del dispositiu per la mitjana dels 10 últims tests, i mostra l'evolució.
- Per moure dades entre mòbils o comparar-se amb altres persones: **Exportar / Importar** des del perfil (fitxer JSON).
- **Fase 2 opcional**: rànquing compartit en línia amb un servei gratuït (Supabase o Firebase): login real i
  taula de resultats comuna. Requereix crear un compte en aquell servei; l'app està preparada perquè només calgui
  substituir `js/store.js`.

## 7. Generació de preguntes a escala

`tools/generate_questions.py` envia a l'API de Claude el resum del tema, 6 preguntes reals del mateix tema com a
model d'estil i la llista de preguntes ja existents (per no repetir), i demana N preguntes noves amb sortida
estructurada (JSON validat). Les desa amb `status: "pendent"` perquè les revisis abans de publicar-les.
Per arribar a 10.000 preguntes per tipus: ~145 per tema i nivell, és a dir unes 7-8 tandes de 20 per combinació.
