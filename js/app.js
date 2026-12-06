import { store, COLORS } from "./store.js";
import * as bank from "./bank.js";
import { msg } from "./messages.js";

const $app = document.getElementById("app");
const LET = ["A", "B", "C", "D"];
const PRESETS = { teoric: [10, 25, 50], practic: [20, 35, 40] };
const TYPE_NAME = { teoric: "Teòric", practic: "Pràctic", errors: "Repàs d'errors" };
const LEVEL_NAME = { PRINCIPIANTE: "Principiante", MEDIUM: "Medium", MASTER: "Master" };
// Canal de vídeos del projecte (es mostra a l'inici i a la pantalla de benvinguda)
const CHANNEL = { url: "https://www.youtube.com/@CaminoalaPlaza", name: "Camino a la Plaza" };
const channelCard = () => `<a class="btn secondary channel" href="${CHANNEL.url}" target="_blank" rel="noopener">
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="var(--accent)"/><path d="M10 9l5 3-5 3z" fill="#fff"/></svg>
  <span class="grow">Canal de YouTube<small>Vídeos del canal ${CHANNEL.name}</small></span>↗</a>
  ${bank.playlist() ? `<a class="btn secondary channel" href="${bank.playlist()}" target="_blank" rel="noopener">
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="var(--primary)"/><path d="M6 9h7M6 12h7M6 15h4M15 11l4 2.5-4 2.5z" stroke="#fff" stroke-width="1.6" fill="#fff" stroke-linecap="round"/></svg>
  <span class="grow">Vídeos del temari<small>Un vídeo per a cada tema de la part específica</small></span>↗</a>` : ""}`;
// Comptador de visites (servei gratuït Abacus, sense registre ni galetes). Compta una visita per sessió.
const COUNTER = "https://abacus.jasoncameron.dev/%s/camino-plaza-a2-samarcanda33/visites";
let visitCount = (() => { try { return +localStorage.getItem("cap.visites") || 0; } catch { return 0; } })();
const visitsHtml = () => `<p class="muted small center visits" id="visits"${visitCount ? "" : " hidden"}>👀 <b>${visitCount.toLocaleString("ca-ES")}</b> visites a l'app</p>`;
function loadVisits() {
  let first = true;
  try { first = !sessionStorage.getItem("cap.visit"); sessionStorage.setItem("cap.visit", "1"); } catch {}
  fetch(COUNTER.replace("%s", first ? "hit" : "get"), { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !Number.isFinite(d.value)) return;
    visitCount = d.value;
    try { localStorage.setItem("cap.visites", String(visitCount)); } catch {}
    const el = document.getElementById("visits");
    if (el) el.outerHTML = visitsHtml();
  }).catch(() => {});
}
// Enllaços als vídeos del canal per a cada tema (definits a data/topics.json)
const videoLinks = topicId => (bank.topic(topicId)?.videos || []).map(v =>
  `<a class="video-link" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.youtube)}" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="var(--accent)"/><path d="M10 9l5 3-5 3z" fill="#fff"/></svg>Vídeo de repàs · ${esc(v.label)}</a>`).join("");
const fmt = n => (Math.round(n * 100) / 100).toLocaleString("ca-ES", { maximumFractionDigits: 2 });
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const initials = name => name.trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
const fmtDate = t => new Date(t).toLocaleDateString("ca-ES", { day: "numeric", month: "short" });
const scoreOf = (c, w) => c - 0.25 * w;
const notaOf = (score, n) => n ? Math.max(0, score) / n * 10 : 0;

function toast(text) {
  const t = document.getElementById("toast"); t.textContent = text; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2600);
}
function render(html, { back = false } = {}) {
  $app.innerHTML = html; window.scrollTo(0, 0);
  document.getElementById("btn-back").hidden = !back;
  const p = store.current(), b = document.getElementById("btn-profile");
  b.hidden = !p; if (p) { b.textContent = initials(p.name); b.style.background = p.color; }
  document.querySelector(".actionbar")?.remove();
}
function actionbar(html) {
  document.querySelector(".actionbar")?.remove();
  const d = document.createElement("div"); d.className = "actionbar"; d.innerHTML = `<div class="inner">${html}</div>`;
  document.body.appendChild(d); return d;
}
const go = h => { location.hash = h; };

// ---------------------------------------------------------------- Perfils
function viewProfiles() {
  const list = store.profiles();
  render(`
    <section class="card hello center">
      <img src="icons/logo.png" alt="" width="84" height="84" style="border-radius:20px">
      <h1 style="margin-top:10px">Benvinguda, benvingut!</h1>
      <p class="muted">Tria el teu perfil o crea'n un de nou per començar a entrenar.</p>
    </section>
    ${list.length ? `<h2>Perfils en aquest dispositiu</h2><div class="profiles">${list.map(p => `
      <button class="profile" data-id="${p.id}">
        <span class="avatar" style="background:${p.color}">${esc(initials(p.name))}</span>
        <span style="flex:1"><b>${esc(p.name)}</b><br><span class="muted small">${p.results.length} tests fets${p.pin ? " · amb PIN" : ""}</span></span>
      </button>`).join("")}</div><div class="hr"></div>` : ""}
    <div class="menu">
      <a class="btn" href="#/nou-perfil">Crear un perfil nou</a>
      <label class="btn secondary" for="imp">Importar un perfil (fitxer)</label>
      <input type="file" id="imp" accept="application/json,.json" hidden>
      ${channelCard()}
    </div>
    <p class="muted small center" style="margin-top:16px">Les dades es guarden només en aquest mòbil. Pots exportar-les des del teu perfil.</p>
    ${visitsHtml()}`);
  $app.querySelectorAll(".profile").forEach(b => b.onclick = () => login(b.dataset.id));
  $app.querySelector("#imp").onchange = importFile;
}
async function login(id) {
  const p = store.get(id); if (!p) return;
  if (p.pin) {
    render(`<section class="card"><h2>Hola, ${esc(p.name)}!</h2><p class="muted">Introdueix el teu PIN.</p>
      <form id="f"><input class="input" id="pin" inputmode="numeric" type="password" maxlength="8" autocomplete="off" aria-label="PIN" autofocus>
      <div style="height:12px"></div><button class="btn">Entrar</button></form></section>`, { back: true });
    $app.querySelector("#f").onsubmit = async e => {
      e.preventDefault();
      if (await store.checkPin(p, $app.querySelector("#pin").value)) { store.setCurrent(p.id); go("#/inici"); }
      else toast("PIN incorrecte. Torna-ho a provar amb calma.");
    };
    return;
  }
  store.setCurrent(p.id); go("#/inici");
}
function viewNewProfile() {
  let color = COLORS[store.profiles().length % COLORS.length];
  render(`<section class="card"><h1>Nou perfil</h1>
    <form id="f">
      <div class="field"><label for="name">Com et dius?</label><input class="input" id="name" maxlength="24" placeholder="Per exemple: Claudia" required autocomplete="given-name"></div>
      <div class="field"><label for="pin">PIN (opcional)</label><input class="input" id="pin" inputmode="numeric" type="password" maxlength="8" placeholder="4 xifres si comparteixes el mòbil" autocomplete="off"></div>
      <div class="field"><span class="label">Color</span><div class="colors">${COLORS.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Color ${c}" aria-pressed="${c === color}"></button>`).join("")}</div></div>
      <button class="btn">Començar</button>
    </form></section>`, { back: true });
  $app.querySelectorAll(".colors button").forEach(b => b.onclick = () => {
    color = b.dataset.c; $app.querySelectorAll(".colors button").forEach(x => x.setAttribute("aria-pressed", x === b));
  });
  $app.querySelector("#f").onsubmit = async e => {
    e.preventDefault(); const name = $app.querySelector("#name").value.trim(); if (!name) return;
    const p = await store.create(name, $app.querySelector("#pin").value.trim(), color);
    store.setCurrent(p.id); toast(`Perfil creat. Som-hi, ${p.name}!`); go("#/inici");
  };
}
async function importFile(e) {
  const f = e.target.files[0]; if (!f) return;
  try { const name = store.importProfile(JSON.parse(await f.text())); toast(`Perfil de ${name} importat.`); route(); }
  catch { toast("No s'ha pogut llegir el fitxer."); }
}

// ---------------------------------------------------------------- Inici
function viewHome(p) {
  const t = store.totals(p), pend = store.pendingErrors(p).length, last = p.results.at(-1);
  render(`
    <section class="card hello">
      <h1>Hola, ${esc(p.name)}!</h1>
      <p class="muted" style="margin:0">${esc(msg("welcome", p.name))}</p>
    </section>
    <section class="card" aria-label="Els teus comptadors">
      <div class="stats">
        <div class="stat"><b>${t.tests}</b><span>Tests realitzats</span></div>
        <div class="stat ok"><b>${t.correct}</b><span>Encerts</span></div>
        <div class="stat ko"><b>${t.wrong}</b><span>Errors</span></div>
        <div class="stat bl"><b>${t.blank}</b><span>En blanc</span></div>
        <div class="stat"><b>${fmt(t.score)}</b><span>Punts acumulats</span></div>
        <div class="stat"><b>${last ? fmt(last.nota) : "–"}</b><span>Nota últim test</span></div>
      </div>
    </section>
    ${store.active() ? `<a class="btn warm" href="#/test" style="margin-bottom:10px">Continuar el test que tens a mitges</a>` : ""}
    <div class="menu">
      <a class="btn" href="#/config/teoric"><span class="grow">Test teòric<small>10, 25 o 50 preguntes</small></span>›</a>
      <a class="btn" href="#/config/practic"><span class="grow">Test pràctic<small>20, 35 o 40 preguntes</small></span>›</a>
      <a class="btn soft" href="#/errors"><span class="grow">Repassar errors<small>${pend ? `${pend} preguntes per consolidar` : "Encara no n'hi ha cap"}</small></span>›</a>
      <a class="btn secondary" href="#/ranquing"><span class="grow">Rànquing i evolució<small>El teu progrés al llarg del temps</small></span>›</a>
      <a class="btn secondary" href="#/historial"><span class="grow">Historial de tests<small>Revisa qualsevol test anterior</small></span>›</a>
      ${channelCard()}
    </div>
    <p class="muted small center" style="margin-top:16px">Banc actual: ${bank.available("teoric", [], bank.LEVELS)} preguntes teòriques i ${bank.available("practic", [], bank.LEVELS)} pràctiques.</p>
    ${visitsHtml()}`);
}

// ---------------------------------------------------------------- Configuració del test
function viewConfig(p, type) {
  const saved = JSON.parse(localStorage.getItem("cap.cfg." + type) || "null") || {};
  const cfg = { n: PRESETS[type].includes(saved.n) ? saved.n : PRESETS[type][0], levels: saved.levels?.length ? saved.levels : ["PRINCIPIANTE"],
    topics: saved.topics || [], mode: saved.mode || "moment" };
  const draw = () => {
    const counts = bank.countByTopic(type, cfg.levels);
    const avail = bank.available(type, cfg.topics, cfg.levels), total = bank.available(type, cfg.topics, bank.LEVELS);
    render(`
      <h1>Test ${TYPE_NAME[type].toLowerCase()}</h1>
      <section class="card">
        <div class="field"><span class="label">Nombre de preguntes</span>
          <div class="seg" role="group">${PRESETS[type].map(n => `<button data-n="${n}" aria-pressed="${cfg.n === n}">${n}</button>`).join("")}</div></div>
        <div class="field"><span class="label">Nivell de dificultat</span>
          <div class="seg levels" role="group">${bank.LEVELS.map(l => `<button data-l="${l}" aria-pressed="${cfg.levels.includes(l)}">${l}</button>`).join("")}</div>
          <p class="muted small" style="margin:6px 0 0">Pots marcar-ne més d'un per barrejar nivells.</p></div>
        <div class="field"><span class="label">Correcció</span>
          <div class="seg" role="group"><button data-m="moment" aria-pressed="${cfg.mode === "moment"}">Al moment</button><button data-m="final" aria-pressed="${cfg.mode === "final"}">Al final</button></div>
          <p class="muted small" style="margin:6px 0 0">${cfg.mode === "moment" ? "Veuràs si l'has encertada i l'explicació després de cada pregunta." : "Fas tot el test seguit i ho revises tot en acabar."} Ho pots canviar durant el test.</p></div>
        <details class="topics" ${cfg.topics.length ? "open" : ""}>
          <summary>Temes <span class="pill">${cfg.topics.length ? cfg.topics.length + " triats" : "Tots"}</span></summary>
          <div class="chips" style="margin-top:8px">
            <button class="chip" data-t="" aria-pressed="${!cfg.topics.length}">Tots els temes</button>
            ${bank.topics().filter(t => counts[t.id]).map(t => `<button class="chip" data-t="${t.id}" aria-pressed="${cfg.topics.includes(t.id)}">T${t.num} · ${esc(t.short)}<span class="n">${counts[t.id]}</span></button>`).join("")}
          </div>
        </details>
      </section>
      <p class="muted small center">${avail} preguntes disponibles amb aquests filtres${avail < cfg.n && total >= cfg.n ? ` · es completarà amb altres nivells` : ""}${total < cfg.n ? ` · el test tindrà ${total} preguntes` : ""}.</p>`, { back: true });
    actionbar(`<button class="btn" id="start" ${total ? "" : "disabled"}>Començar, ${esc(p.name)}!</button>`).querySelector("#start").onclick = start;
    $app.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { cfg.n = +b.dataset.n; draw(); });
    $app.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { cfg.mode = b.dataset.m; draw(); });
    $app.querySelectorAll("[data-l]").forEach(b => b.onclick = () => {
      const l = b.dataset.l; cfg.levels = cfg.levels.includes(l) ? cfg.levels.filter(x => x !== l) : [...cfg.levels, l];
      if (!cfg.levels.length) cfg.levels = [l]; draw();
    });
    $app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => {
      const t = b.dataset.t; cfg.topics = !t ? [] : cfg.topics.includes(t) ? cfg.topics.filter(x => x !== t) : [...cfg.topics, t]; draw();
      $app.querySelector("details.topics").open = true;
    });
  };
  const start = async () => {
    localStorage.setItem("cap.cfg." + type, JSON.stringify(cfg));
    const { items, filled } = await bank.buildTest({ type, topicIds: cfg.topics, levels: cfg.levels, n: cfg.n });
    if (!items.length) return toast("No hi ha preguntes amb aquests filtres.");
    if (filled) toast("Hem completat el test amb preguntes d'altres nivells.");
    startTest({ type, mode: cfg.mode, levels: cfg.levels, topics: cfg.topics, items });
  };
  draw();
}
function startTest({ type, mode, levels, topics, items }) {
  store.setActive({ id: "r" + Date.now().toString(36), type, mode, levels, topics, started: Date.now(), cur: 0,
    items: items.map(x => ({ q: x.q, meta: x.meta, chosen: undefined, revealed: false })) });
  go("#/test");
}

// ---------------------------------------------------------------- Test
function viewTest(p) {
  const T = store.active(); if (!T) return go("#/inici");
  const save = () => store.setActive(T);
  const draw = () => {
    const it = T.items[T.cur], q = it.q, n = T.items.length;
    const answered = T.items.filter(x => x.chosen !== undefined).length;
    const showFb = T.mode === "moment" && it.revealed;
    const optClass = i => !showFb ? "" : i === q.answer ? "correct" : i === it.chosen ? "wrong" : "";
    let fb = "";
    if (showFb) {
      const kind = it.chosen === null ? "bl" : it.chosen === q.answer ? "ok" : "ko";
      const m = msg(kind === "ok" ? "correct" : kind === "ko" ? "wrong" : "blank", p.name);
      it.msg ||= m;
      fb = `<div class="feedback ${kind}" role="status"><div class="msg">${esc(it.msg)}</div>
        <div class="explain">${kind !== "ok" ? `<p style="margin-bottom:6px"><b>Resposta correcta: ${LET[q.answer]}.</b> ${esc(q.options[q.answer])}</p>` : ""}${esc(q.explanation)}${q.source ? `<span class="src">${esc(q.source)}</span>` : ""}${videoLinks(it.meta.topic)}</div></div>`;
    }
    render(`
      <div class="test-head">
        <span class="pill">${TYPE_NAME[T.type]} · ${T.cur + 1}/${n}</span>
        <div class="seg" style="grid-auto-columns:auto;padding:3px" role="group" aria-label="Mode de correcció">
          <button data-m="moment" aria-pressed="${T.mode === "moment"}" style="min-height:36px;padding:4px 10px;font-size:.8rem">Al moment</button>
          <button data-m="final" aria-pressed="${T.mode === "final"}" style="min-height:36px;padding:4px 10px;font-size:.8rem">Al final</button>
        </div>
      </div>
      <div class="progress" aria-hidden="true"><i style="width:${answered / n * 100}%"></i></div>
      <section class="card">
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          <span class="tag">T${esc(bank.topics().find(t => t.id === it.meta.topic)?.num || "")} · ${esc(bank.topicName(it.meta.topic))}</span>
          <span class="tag">${it.meta.level}</span>
        </div>
        ${q.context ? `<div class="context">${esc(q.context)}</div>` : ""}
        <div class="question">${esc(q.question)}</div>
        <div class="options">${q.options.map((o, i) => `
          <button class="opt ${optClass(i)}" data-i="${i}" aria-pressed="${it.chosen === i}" ${showFb ? "disabled" : ""}>
            <span class="letter">${LET[i]}</span><span>${esc(o)}</span></button>`).join("")}
        </div>
        ${fb}
      </section>
      <p class="muted small center">${esc(p.name)}, en blanc no resta: si dubtes molt, la pots deixar.</p>
      <details class="card"><summary class="small" style="cursor:pointer;font-weight:600">Totes les preguntes (${answered}/${n} respostes)</summary>
        <div class="qnav">${T.items.map((x, i) => {
          const cls = T.mode === "moment" && x.revealed ? (x.chosen === null ? "blank" : x.chosen === x.q.answer ? "ok" : "ko") : x.chosen === null ? "blank" : x.chosen !== undefined ? "answered" : "";
          return `<button data-go="${i}" class="${cls} ${i === T.cur ? "current" : ""}" aria-label="Pregunta ${i + 1}">${i + 1}</button>`; }).join("")}</div>
        <div style="height:12px"></div><button class="btn secondary" id="finish2">Acabar el test ara</button>
      </details>`);
    const last = T.cur === n - 1;
    let bar;
    if (showFb) bar = `<button class="btn secondary narrow" id="prev" aria-label="Anterior" ${T.cur ? "" : "disabled"}>‹</button><button class="btn" id="next">${last ? "Veure resultats" : "Següent"}</button>`;
    else bar = `<button class="btn secondary narrow" id="prev" aria-label="Anterior" ${T.cur ? "" : "disabled"}>‹</button>
      <button class="btn secondary" id="blank">Deixar en blanc</button>
      <button class="btn" id="next">${T.mode === "moment" ? "Corregir" : last ? "Acabar" : "Següent"}</button>`;
    const ab = actionbar(bar);
    const nextBtn = ab.querySelector("#next");
    if (T.mode === "moment" && !showFb) nextBtn.disabled = it.chosen === undefined || it.chosen === null;
    $app.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      if (showFb) return; it.chosen = +b.dataset.i; save();
      if (T.mode === "moment") { it.revealed = true; save(); justAnswered = true; }
      draw();
    });
    ab.querySelector("#blank")?.addEventListener("click", () => {
      it.chosen = null; save();
      if (T.mode === "moment") { it.revealed = true; save(); justAnswered = true; draw(); } else advance();
    });
    nextBtn.onclick = () => {
      if (T.mode === "moment" && !it.revealed) { it.revealed = true; save(); return draw(); }
      advance();
    };
    ab.querySelector("#prev").onclick = () => { if (T.cur) { T.cur--; save(); draw(); } };
    $app.querySelectorAll("[data-go]").forEach(b => b.onclick = () => { T.cur = +b.dataset.go; save(); draw(); });
    $app.querySelectorAll("[data-m]").forEach(b => b.onclick = () => {
      T.mode = b.dataset.m;
      if (T.mode === "moment") T.items.forEach(x => { if (x.chosen !== undefined) x.revealed = true; });
      save(); draw(); toast(T.mode === "moment" ? "Correcció al moment activada" : "Correcció al final activada");
    });
    $app.querySelector("#finish2").onclick = finish;
    if (showFb && justAnswered) { justAnswered = false; $app.querySelector(".feedback")?.scrollIntoView({ behavior: "smooth", block: "center" }); }
  };
  let justAnswered = false;
  const advance = () => {
    if (T.cur < T.items.length - 1) { T.cur++; save(); draw(); }
    else finish();
  };
  let armed = false;
  const finish = () => {
    const pending = T.items.filter(x => x.chosen === undefined).length;
    if (pending && !armed) { // confirmació dins l'app: cal tocar dues vegades
      armed = true; setTimeout(() => { armed = false; }, 5000);
      return toast(`Tens ${pending} preguntes sense respondre (comptaran com a blanc). Torna a tocar per acabar.`);
    }
    finishTest(p, T);
  };
  draw();
}
function finishTest(p, T) {
  let c = 0, w = 0, b = 0;
  for (const x of T.items) { if (x.chosen === undefined) x.chosen = null; if (x.chosen === null) b++; else if (x.chosen === x.q.answer) c++; else w++; }
  const n = T.items.length, score = scoreOf(c, w);
  const res = { id: T.id, date: Date.now(), type: T.type, mode: T.mode, levels: T.levels, topics: T.topics, n, correct: c, wrong: w, blank: b,
    score, nota: Math.round(notaOf(score, n) * 100) / 100, secs: Math.round((Date.now() - T.started) / 1000),
    answers: T.items.map(x => ({ id: x.q.id, c: x.chosen, m: x.meta })) };
  store.addResult(p, res, T.items);
  sessionStorage.setItem("cap.lastItems", JSON.stringify(T.items.map(x => ({ q: x.q, meta: x.meta, chosen: x.chosen }))));
  store.clearActive();
  go("#/resultat/" + res.id);
}

// ---------------------------------------------------------------- Resultats
async function viewResult(p, id) {
  const r = p.results.find(x => x.id === id); if (!r) return go("#/inici");
  let items = null;
  try { const s = JSON.parse(sessionStorage.getItem("cap.lastItems") || "null"); if (s && s.length === r.n && s[0].q.id === r.answers?.[0]?.id) items = s; } catch {}
  if (!items && r.answers) items = await rehydrate(r.answers);
  const kind = r.nota >= 7 ? "finishHigh" : r.nota >= 5 ? "finishMid" : "finishLow";
  let filter = "all";
  const draw = () => {
    const list = (items || []).filter(x => filter === "all" || (filter === "ko" ? x.chosen !== null && x.chosen !== x.q.answer : filter === "bl" ? x.chosen === null : x.chosen === x.q.answer));
    render(`
      <section class="card score">
        <div class="sub">${TYPE_NAME[r.type]} · ${fmtDate(r.date)} · ${Math.floor(r.secs / 60)} min</div>
        <div class="big" style="margin:8px 0">${fmt(r.nota)}</div>
        <div class="sub">nota sobre 10 · ${fmt(r.score)} punts de ${r.n}</div>
        <p style="margin:12px 0 0;font-weight:650">${esc(msg(kind, p.name))}</p>
      </section>
      <section class="card"><div class="stats">
        <div class="stat ok"><b>${r.correct}</b><span>Encerts (+${r.correct})</span></div>
        <div class="stat ko"><b>${r.wrong}</b><span>Errors (−${fmt(r.wrong * 0.25)})</span></div>
        <div class="stat bl"><b>${r.blank}</b><span>En blanc (0)</span></div>
      </div></section>
      ${items ? `<h2>Correcció raonada</h2>
      <div class="seg" role="group" style="margin-bottom:12px">
        ${[["all", "Totes"], ["ko", "Errors"], ["bl", "Blanc"], ["ok", "Encerts"]].map(([k, l]) => `<button data-f="${k}" aria-pressed="${filter === k}">${l}</button>`).join("")}
      </div>
      ${list.map(x => reviewCard(x, items.indexOf(x) + 1)).join("") || `<p class="empty">Cap pregunta en aquest filtre.</p>`}` : ""}`, { back: false });
    const ab = actionbar(`${r.wrong ? `<button class="btn soft" id="rep">Repetir els errors</button>` : ""}<a class="btn" href="#/inici">Inici</a>`);
    ab.querySelector("#rep")?.addEventListener("click", () => {
      const wrong = items.filter(x => x.chosen !== null && x.chosen !== x.q.answer);
      startTest({ type: "errors", mode: "moment", levels: [], topics: [], items: wrong });
    });
    $app.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { filter = b.dataset.f; draw(); });
  };
  draw();
}
function reviewCard(x, num) {
  const q = x.q, k = x.chosen === null ? "bl" : x.chosen === q.answer ? "ok" : "ko";
  return `<article class="card review-item ${k}">
    <div class="small muted" style="margin-bottom:4px">${num}. ${esc(bank.topicName(x.meta.topic))} · ${x.meta.level}</div>
    ${q.context ? `<div class="context small">${esc(q.context)}</div>` : ""}
    <div style="font-weight:600;margin-bottom:6px">${esc(q.question)}</div>
    ${k !== "ok" ? `<div class="ans-line">${k === "bl" ? "En blanc" : `Has respost <b>${LET[x.chosen]}</b>: ${esc(q.options[x.chosen])}`}</div>` : ""}
    <div class="ans-line" style="color:var(--ok)"><b>Correcta ${LET[q.answer]}:</b> ${esc(q.options[q.answer])}</div>
    <div class="explain muted" style="margin-top:6px">${esc(q.explanation)}${q.source ? `<span class="src">${esc(q.source)}</span>` : ""}</div>
    ${k !== "ok" ? videoLinks(x.meta.topic) : ""}
  </article>`;
}
async function rehydrate(answers) {
  const errs = answers.map(a => ({ id: a.id, ...a.m }));
  const { items } = await bank.buildErrorTest(errs.map(e => ({ ...e, fails: 0, last: 0 })), errs.length);
  const m = new Map(items.map(x => [x.q.id, x]));
  return answers.filter(a => m.has(a.id)).map(a => ({ ...m.get(a.id), chosen: a.c }));
}

// ---------------------------------------------------------------- Repàs d'errors
function viewErrors(p) {
  let type = "", n = 10, mode = "moment";
  const draw = () => {
    const pend = store.pendingErrors(p, type), all = Object.values(p.errors || {}), mastered = all.filter(e => e.mastered).length;
    const byTopic = {}; pend.forEach(e => byTopic[e.topic] = (byTopic[e.topic] || 0) + 1);
    render(`<h1>Repàs d'errors</h1>
      <section class="card">
        <p>${pend.length ? `${esc(p.name)}, tens <b>${pend.length}</b> preguntes per consolidar. Una pregunta queda consolidada quan l'encertes <b>2 vegades seguides</b>.` : `${esc(p.name)}, no tens errors pendents. Fantàstic!`}</p>
        <div class="stats"><div class="stat ko"><b>${pend.length}</b><span>Per consolidar</span></div><div class="stat ok"><b>${mastered}</b><span>Consolidades</span></div></div>
      </section>
      ${pend.length || type ? `<section class="card">
        <div class="field"><span class="label">Tipus</span><div class="seg">${[["", "Tots"], ["teoric", "Teòric"], ["practic", "Pràctic"]].map(([k, l]) => `<button data-t="${k}" aria-pressed="${type === k}">${l}</button>`).join("")}</div></div>
        <div class="field"><span class="label">Preguntes</span><div class="seg">${[10, 20, 40].map(k => `<button data-n="${k}" aria-pressed="${n === k}">${k}</button>`).join("")}</div></div>
        <div class="field"><span class="label">Correcció</span><div class="seg"><button data-m="moment" aria-pressed="${mode === "moment"}">Al moment</button><button data-m="final" aria-pressed="${mode === "final"}">Al final</button></div></div>
        ${Object.keys(byTopic).length ? `<p class="small muted" style="margin:0">Temes amb més errors: ${Object.entries(byTopic).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t, c]) => `${esc(bank.topicName(t))} (${c})`).join(", ")}</p>` : ""}
      </section>` : ""}`, { back: true });
    if (pend.length) actionbar(`<button class="btn" id="go">Repassar ${Math.min(n, pend.length)} preguntes</button>`).querySelector("#go").onclick = async () => {
      const { items } = await bank.buildErrorTest(pend, n);
      if (!items.length) return toast("No s'han trobat aquestes preguntes al banc actual.");
      startTest({ type: "errors", mode, levels: [], topics: [], items });
    };
    $app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { type = b.dataset.t; draw(); });
    $app.querySelectorAll("[data-n]").forEach(b => b.onclick = () => { n = +b.dataset.n; draw(); });
    $app.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
  };
  draw();
}

// ---------------------------------------------------------------- Rànquing i evolució
function viewRanking(p) {
  let sel = p.id, typeF = "";
  const draw = () => {
    const rows = store.profiles().map(x => {
      const rs = x.results, last10 = rs.slice(-10), t = store.totals(x);
      const avg = last10.length ? last10.reduce((a, r) => a + r.nota, 0) / last10.length : 0;
      const first = rs.slice(0, 5), lastF = rs.slice(-5);
      const trend = rs.length >= 6 ? lastF.reduce((a, r) => a + r.nota, 0) / lastF.length - first.reduce((a, r) => a + r.nota, 0) / first.length : null;
      return { x, tests: rs.length, avg, best: Math.max(0, ...rs.map(r => r.nota)), score: t.score, trend };
    }).sort((a, b) => b.avg - a.avg || b.tests - a.tests);
    const who = store.get(sel) || p;
    const series = who.results.filter(r => !typeF || r.type === typeF);
    render(`<h1>Rànquing i evolució</h1>
      <section class="card">
        <h2>Rànquing històric</h2>
        <p class="small muted">Ordenat per la nota mitjana dels 10 últims tests de cada perfil d'aquest dispositiu.</p>
        <div style="overflow-x:auto"><table class="rank">
          <thead><tr><th>#</th><th>Perfil</th><th class="num">Tests</th><th class="num">Mitjana</th><th class="num">Millor</th><th class="num">Evolució</th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr class="${r.x.id === p.id ? "me" : ""}">
            <td><span class="medal">${i + 1}</span></td><td><b>${esc(r.x.name)}</b></td><td class="num">${r.tests}</td>
            <td class="num">${r.tests ? fmt(r.avg) : "–"}</td><td class="num">${r.tests ? fmt(r.best) : "–"}</td>
            <td class="num">${r.trend === null ? "–" : (r.trend >= 0 ? "+" : "") + fmt(r.trend)}</td></tr>`).join("")}</tbody>
        </table></div>
      </section>
      <section class="card">
        <h2>Evolució de la nota</h2>
        <div class="field" style="margin-bottom:10px">${store.profiles().length > 1 ? `<select class="input" id="who" aria-label="Perfil">${store.profiles().map(x => `<option value="${x.id}" ${x.id === sel ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>` : ""}</div>
        <div class="seg" style="margin-bottom:12px">${[["", "Tots"], ["teoric", "Teòric"], ["practic", "Pràctic"], ["errors", "Repàs"]].map(([k, l]) => `<button data-t="${k}" aria-pressed="${typeF === k}">${l}</button>`).join("")}</div>
        ${series.length ? chart(series) : `<p class="empty">Quan facis tests, aquí veuràs com millores, ${esc(who.name)}.</p>`}
      </section>`, { back: true });
    $app.querySelector("#who")?.addEventListener("change", e => { sel = e.target.value; draw(); });
    $app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { typeF = b.dataset.t; draw(); });
    bindChart();
  };
  draw();
}
// Gràfic de línia d'una sola sèrie (nota 0–10 per test) amb tooltip en passar el dit
function chart(series) {
  const W = 600, H = 260, L = 34, R = 12, T = 14, B = 30;
  const pts = series.slice(-40);
  const x = i => L + (pts.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (pts.length - 1));
  const y = v => T + (10 - v) * (H - T - B) / 10;
  const grid = [0, 5, 10].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="1"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="12" fill="var(--text-2)">${v}</text>`).join("");
  const pass = `<line x1="${L}" x2="${W - R}" y1="${y(5)}" y2="${y(5)}" stroke="var(--text-2)" stroke-dasharray="4 4" stroke-width="1"/>`;
  const path = pts.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(r.nota).toFixed(1)}`).join(" ");
  const dots = pts.map((r, i) => `<circle cx="${x(i)}" cy="${y(r.nota)}" r="5" fill="var(--primary)" stroke="var(--surface)" stroke-width="2"/>`).join("");
  const labels = [0, pts.length - 1].filter((v, i, a) => a.indexOf(v) === i).map(i => `<text x="${x(i)}" y="${H - 8}" text-anchor="${i ? "end" : "start"}" font-size="12" fill="var(--text-2)">${fmtDate(pts[i].date)}</text>`).join("");
  const data = JSON.stringify(pts.map((r, i) => ({ x: x(i), y: y(r.nota), t: `${fmtDate(r.date)} · ${TYPE_NAME[r.type]} · nota ${fmt(r.nota)} (${r.correct}✓ ${r.wrong}✗ ${r.blank}○)` })));
  return `<div class="chart-wrap" data-pts='${esc(data)}' data-w="${W}">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolució de la nota en els últims ${pts.length} tests">${grid}${pass}
      <path d="${path}" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots}${labels}
      <line class="cross" x1="0" x2="0" y1="${T}" y2="${H - B}" stroke="var(--text-2)" stroke-width="1" opacity="0"/>
      <rect x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent" class="hit"/></svg>
    <div class="chart-tip"></div></div>
    <p class="small muted" style="margin-top:6px">Línia discontínua: el 5. Toca el gràfic per veure cada test.</p>
    <table class="sr-only"><caption>Notes per test</caption>${pts.map(r => `<tr><td>${fmtDate(r.date)}</td><td>${fmt(r.nota)}</td></tr>`).join("")}</table>`;
}
function bindChart() {
  const wrap = $app.querySelector(".chart-wrap"); if (!wrap) return;
  const pts = JSON.parse(wrap.dataset.pts), W = +wrap.dataset.w, svg = wrap.querySelector("svg"), tip = wrap.querySelector(".chart-tip"), cross = svg.querySelector(".cross");
  const show = ev => {
    const r = svg.getBoundingClientRect(), cx = (ev.clientX - r.left) * W / r.width;
    let best = pts[0]; for (const p of pts) if (Math.abs(p.x - cx) < Math.abs(best.x - cx)) best = p;
    cross.setAttribute("x1", best.x); cross.setAttribute("x2", best.x); cross.setAttribute("opacity", 1);
    tip.textContent = best.t; tip.style.left = (best.x * r.width / W) + "px"; tip.style.top = (best.y * r.width / W) + "px"; tip.style.opacity = 1;
  };
  svg.addEventListener("pointermove", show); svg.addEventListener("pointerdown", show);
  svg.addEventListener("pointerleave", () => { tip.style.opacity = 0; cross.setAttribute("opacity", 0); });
}

// ---------------------------------------------------------------- Historial i perfil
function viewHistory(p) {
  const rs = [...p.results].reverse();
  render(`<h1>Historial</h1>${rs.length ? rs.map(r => `
    <a class="card" href="#/resultat/${r.id}" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit">
      <div style="flex:1"><b>${TYPE_NAME[r.type]}</b> · ${r.n} preguntes<br><span class="small muted">${fmtDate(r.date)} · ${r.correct} encerts · ${r.wrong} errors · ${r.blank} en blanc</span></div>
      <div style="font-size:1.4rem;font-weight:800;color:var(--primary)">${fmt(r.nota)}</div></a>`).join("") : `<p class="empty">Encara no has fet cap test, ${esc(p.name)}. Quan vulguis, som-hi!</p>`}`, { back: true });
}
function viewProfile(p) {
  const theme = store.theme();
  render(`<section class="card hello" style="display:flex;gap:14px;align-items:center">
      <span class="avatar" style="background:${p.color};width:56px;height:56px;font-size:1.2rem">${esc(initials(p.name))}</span>
      <div><h1 style="margin:0">${esc(p.name)}</h1><span class="muted small">Perfil creat el ${new Date(p.created).toLocaleDateString("ca-ES")}</span></div></section>
    <section class="card"><div class="field"><span class="label">Aparença</span>
      <div class="seg">${[["auto", "Automàtica"], ["light", "Clara"], ["dark", "Fosca"]].map(([k, l]) => `<button data-th="${k}" aria-pressed="${theme === k}">${l}</button>`).join("")}</div></div></section>
    <div class="menu">
      <button class="btn secondary" id="switch">Canviar de perfil</button>
      <button class="btn secondary" id="exp">Exportar les meves dades</button>
      <button class="btn ghost" id="del">Esborrar aquest perfil</button>
    </div>
    <p class="small muted center" style="margin-top:14px">L'exportació crea un fitxer que pots importar en un altre mòbil o compartir per comparar rànquings.</p>`, { back: true });
  $app.querySelectorAll("[data-th]").forEach(b => b.onclick = () => { store.setTheme(b.dataset.th); applyTheme(); viewProfile(p); });
  $app.querySelector("#switch").onclick = () => { store.logout(); go("#/perfils"); };
  $app.querySelector("#exp").onclick = () => {
    const blob = new Blob([JSON.stringify(store.exportProfile(p))], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `camino-plaza-${p.name.toLowerCase().replace(/\W+/g, "-")}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  let armedDel = false;
  $app.querySelector("#del").onclick = e => {
    if (!armedDel) { armedDel = true; e.currentTarget.textContent = `Toca de nou per esborrar ${p.name} i tot el seu historial`; return; }
    store.remove(p.id); go("#/perfils");
  };
}
function applyTheme() { const t = store.theme(); if (t === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.dataset.theme = t; }

// ---------------------------------------------------------------- Router
async function route() {
  const [, view, arg] = (location.hash || "#/inici").split("/");
  const p = store.current();
  if (!p && !["perfils", "nou-perfil"].includes(view)) return viewProfiles();
  switch (view) {
    case "perfils": return viewProfiles();
    case "nou-perfil": return viewNewProfile();
    case "config": return viewConfig(p, arg === "practic" ? "practic" : "teoric");
    case "test": return viewTest(p);
    case "resultat": return viewResult(p, arg);
    case "errors": return viewErrors(p);
    case "ranquing": return viewRanking(p);
    case "historial": return viewHistory(p);
    case "perfil": return viewProfile(p);
    default: return viewHome(p);
  }
}
document.getElementById("btn-back").onclick = () => history.length > 1 ? history.back() : go("#/inici");
document.getElementById("btn-profile").onclick = () => go("#/perfil");
window.addEventListener("hashchange", route);
applyTheme();
loadVisits();
bank.init().then(route).catch(e => {
  $app.innerHTML = `<div class="card"><h2>No s'han pogut carregar les preguntes</h2><p class="muted">Comprova la connexió i torna-ho a provar.</p><p class="small muted">${esc(e.message)}</p></div>`;
});
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
