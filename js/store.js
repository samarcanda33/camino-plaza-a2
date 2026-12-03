// Emmagatzematge local (al mòbil de cada persona). Tot es guarda a localStorage.
const K = { profiles: "cap.profiles", current: "cap.current", active: "cap.activeTest", theme: "cap.theme" };
const read = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const COLORS = ["#3F8E7F", "#E9785F", "#5A7FB8", "#B86FA8", "#D49A2A", "#4C9A5E", "#7A6BB8", "#C2553F"];

async function hashPin(pin) {
  if (!pin) return "";
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("cap-a2:" + pin));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  } catch { return "p:" + btoa(pin); }
}

export const store = {
  profiles() { return read(K.profiles, []); },
  save(list) { write(K.profiles, list); },
  get(id) { return this.profiles().find(p => p.id === id); },
  current() { const id = read(K.current, null); return id ? this.get(id) : null; },
  setCurrent(id) { write(K.current, id); },
  logout() { write(K.current, null); },
  async create(name, pin, color) {
    const list = this.profiles();
    const p = { id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim(), color,
      pin: await hashPin(pin), created: Date.now(), results: [], errors: {} };
    list.push(p); this.save(list); return p;
  },
  async checkPin(p, pin) { return !p.pin || p.pin === await hashPin(pin); },
  update(p) { const list = this.profiles(); const i = list.findIndex(x => x.id === p.id); if (i >= 0) { list[i] = p; this.save(list); } },
  remove(id) { this.save(this.profiles().filter(p => p.id !== id)); if (read(K.current, null) === id) this.logout(); },

  totals(p) {
    const t = { tests: 0, correct: 0, wrong: 0, blank: 0, score: 0 };
    for (const r of p.results) { t.tests++; t.correct += r.correct; t.wrong += r.wrong; t.blank += r.blank; t.score += r.score; }
    t.score = Math.round(t.score * 100) / 100; return t;
  },
  pendingErrors(p, type) { return Object.values(p.errors || {}).filter(e => !e.mastered && (!type || e.type === type)); },

  // Desa el resultat d'un test i actualitza el banc d'errors
  addResult(p, res, items) {
    p.results.push(res);
    // guardem el detall de respostes només dels 40 últims tests per no omplir la memòria
    p.results.forEach((r, i) => { if (i < p.results.length - 40) delete r.answers; });
    p.errors = p.errors || {};
    for (const it of items) {
      const e = p.errors[it.q.id];
      const ok = it.chosen === it.q.answer;
      if (it.chosen !== null && it.chosen !== undefined && !ok) {
        p.errors[it.q.id] = { id: it.q.id, type: it.meta.type, topic: it.meta.topic, level: it.meta.level,
          fails: (e?.fails || 0) + 1, okStreak: 0, last: Date.now(), mastered: false };
      } else if (e && ok) {
        e.okStreak = (e.okStreak || 0) + 1; e.last = Date.now();
        if (e.okStreak >= 2) e.mastered = true; // consolidada: 2 encerts seguits
      } else if (e && !ok) { e.okStreak = 0; }
    }
    this.update(p);
  },

  active() { return read(K.active, null); },
  setActive(t) { write(K.active, t); },
  clearActive() { try { localStorage.removeItem(K.active); } catch {} },
  theme() { return read(K.theme, "auto"); },
  setTheme(v) { write(K.theme, v); },

  exportProfile(p) { const { pin, ...rest } = p; return { app: "camino-plaza-a2", version: 1, exported: new Date().toISOString(), profile: rest }; },
  importProfile(data) {
    if (!data || data.app !== "camino-plaza-a2" || !data.profile?.name) throw new Error("Fitxer no vàlid");
    const list = this.profiles(); const inc = data.profile; const ex = list.find(p => p.id === inc.id);
    if (ex) { // fusiona resultats sense duplicar
      const seen = new Set(ex.results.map(r => r.id));
      ex.results.push(...inc.results.filter(r => !seen.has(r.id))); ex.results.sort((a, b) => a.date - b.date);
      ex.errors = { ...inc.errors, ...ex.errors };
    } else list.push({ ...inc, pin: "" });
    this.save(list); return inc.name;
  },
};
