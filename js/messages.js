// Missatges de reforç positiu. {n} es substitueix pel nom del perfil.
// Afegeix-ne tants com vulguis: l'app en tria un a l'atzar sense repetir l'anterior.
export const MSG = {
  correct: [
    "Molt bé, {n}! Pas a pas cap a la plaça.",
    "Perfecte, {n}! Aquest punt ja és teu.",
    "Així es fa, {n}! Es nota que t'ho has treballat.",
    "Genial, {n}! Una més a la butxaca.",
    "Bravo, {n}! La diana cada cop és més a prop.",
    "Encertada, {n}! Constància i cap: la combinació guanyadora.",
    "Molt ben vist, {n}! Segueix amb aquest ritme tranquil.",
    "Sí, {n}! Aquesta ja no se t'escapa.",
  ],
  wrong: [
    "Ànims, {n}! Cada error és una oportunitat per assegurar el punt.",
    "Calma, {n}: ara que ho has vist, el dia de l'examen ho encertaràs.",
    "Bon intent, {n}! Llegeix l'explicació i quedarà fixat.",
    "Cap problema, {n}. Equivocar-se avui és encertar demà.",
    "Respira, {n}. Aquesta pregunta anirà al teu repàs i la dominaràs.",
    "Ho estàs fent bé, {n}: aprendre també és això.",
    "Endavant, {n}! Un detall més que tens controlat a partir d'ara.",
  ],
  blank: [
    "Bona decisió, {n}: en blanc no resta. Mira l'explicació i la propera la saps.",
    "Prudència intel·ligent, {n}! Ara ja saps la resposta.",
    "Està bé deixar-la, {n}. Aprofita l'explicació per guanyar aquest punt la pròxima vegada.",
  ],
  finishHigh: [
    "Impressionant, {n}! Aquesta nota és de plaça.",
    "Excel·lent feina, {n}! Estàs on volies ser.",
  ],
  finishMid: [
    "Molt bona feina, {n}! Vas pel bon camí.",
    "Bon test, {n}! Repassa els errors i el pròxim serà encara millor.",
  ],
  finishLow: [
    "Gràcies per no rendir-te, {n}. Cada test suma i et fa avançar.",
    "Avui has sembrat, {n}. Repassa els errors amb calma i veuràs el progrés.",
  ],
  welcome: [
    "Avui és un bon dia per sumar punts, {n}.",
    "Cada test et porta una mica més a prop de la plaça, {n}.",
    "Petits passos, grans resultats. Som-hi, {n}!",
    "La constància és el teu superpoder, {n}.",
  ],
};
const last = {};
export function msg(kind, name) {
  const list = MSG[kind] || [""];
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && i === last[kind]) i = (i + 1) % list.length;
  last[kind] = i;
  return list[i].replaceAll("{n}", name || "");
}
