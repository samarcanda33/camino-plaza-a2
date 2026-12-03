// Accés al banc de preguntes. Només es descarreguen els fitxers (tema + nivell) que calen.
const cache = new Map();
let INDEX = null, TOPICS = null;

async function getJSON(url) {
  if (cache.has(url)) return cache.get(url);
  const p = fetch(url).then(r => { if (!r.ok) throw new Error(url + " " + r.status); return r.json(); });
  cache.set(url, p);
  try { return await p; } catch (e) { cache.delete(url); throw e; }
}

export async function init() {
  [INDEX, TOPICS] = await Promise.all([getJSON("data/index.json"), getJSON("data/topics.json")]);
  return { index: INDEX, topics: TOPICS.topics };
}
export const topics = () => TOPICS.topics;
export const topic = id => TOPICS.topics.find(t => t.id === id);
export const playlist = () => TOPICS.playlist;
export const topicName = id => TOPICS.topics.find(t => t.id === id)?.short || id;
export const LEVELS = ["PRINCIPIANTE", "MEDIUM", "MASTER"];

export function available(type, topicIds, levels) {
  return INDEX.shards.filter(s => s.type === type && (!topicIds.length || topicIds.includes(s.topic)) && levels.includes(s.level))
    .reduce((a, s) => a + s.count, 0);
}
export function countByTopic(type, levels) {
  const m = {}; for (const s of INDEX.shards) if (s.type === type && levels.includes(s.level)) m[s.topic] = (m[s.topic] || 0) + s.count; return m;
}

async function loadShards(shards) {
  const out = [];
  const lists = await Promise.all(shards.map(s => getJSON(`data/${s.file}?v=${s.hash}`)));
  lists.forEach((qs, i) => { const s = shards[i]; for (const q of qs) out.push({ q, meta: { type: s.type, topic: s.topic, level: s.level } }); });
  return out;
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Construeix un test equilibrat entre temes. Si falten preguntes del nivell triat, completa amb altres nivells.
export async function buildTest({ type, topicIds, levels, n, avoid = new Set() }) {
  const pick = lv => INDEX.shards.filter(s => s.type === type && (!topicIds.length || topicIds.includes(s.topic)) && lv.includes(s.level));
  let pool = (await loadShards(pick(levels))).filter(x => !avoid.has(x.q.id));
  let filled = false;
  if (pool.length < n) {
    const rest = LEVELS.filter(l => !levels.includes(l));
    if (rest.length) { pool = pool.concat(shuffle((await loadShards(pick(rest))).filter(x => !avoid.has(x.q.id)))); filled = true; }
  }
  // repartiment per temes (round-robin) perquè el test no quedi concentrat en un sol tema
  const byTopic = {};
  for (const x of shuffle(pool.slice(0, pool.length))) (byTopic[x.meta.topic] ||= []).push(x);
  const groups = shuffle(Object.values(byTopic));
  const chosen = [];
  while (chosen.length < n && groups.some(g => g.length)) for (const g of groups) { if (g.length && chosen.length < n) chosen.push(g.shift()); }
  return { items: shuffle(chosen), filled, available: pool.length };
}

// Test de repàs a partir del banc d'errors
export async function buildErrorTest(errors, n) {
  const need = new Map();
  for (const e of errors) { const s = INDEX.shards.find(x => x.type === e.type && x.topic === e.topic && x.level === e.level); if (s) need.set(s.file, s); }
  const all = await loadShards([...need.values()]);
  const ids = new Map(errors.map(e => [e.id, e]));
  const list = all.filter(x => ids.has(x.q.id));
  // primer les més fallades i les més antigues
  list.sort((a, b) => (ids.get(b.q.id).fails - ids.get(a.q.id).fails) || (ids.get(a.q.id).last - ids.get(b.q.id).last));
  return { items: shuffle(list.slice(0, n)) };
}
