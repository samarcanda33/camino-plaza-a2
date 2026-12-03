"""Classificació automàtica de preguntes per tema i nivell (heurística editable).

Les paraules clau surten del temari (resums Temes 1-26). Si una pregunta no té cap
coincidència, s'assigna el tema de la pregunta anterior del mateix examen, perquè
els simulacres segueixen l'ordre del temari.
"""
import re, unicodedata

KEYWORDS = {
    "t01": ["agenda 2030", "ods", "desenvolupament sostenible", "alianca catalunya 2030", "objectius de desenvolupament", "consell assessor per al desenvolupament sostenible", "5p", "partenariat"],
    "t02": ["avaluacio de politiques", "avaluacio d'impacte", "avaluacio economica", "teoria del canvi", "iies", "impacte economic i social", "ivalua", "memoria d'avaluacio", "avaluacio ex ante", "avaluacio ex post", "contrafactual", "avaluacio de la implementacio", "avaluacio de necessitats", "avaluacio del disseny", "avaluacio"],
    "t04": ["carta de serveis", "cartes de serveis", "indicador", "enquesta de satisfaccio", "enquestes de satisfaccio", "compromisos de qualitat", "qualitat dels serveis"],
    "t05": ["revisio d'ofici", "recurs d'alcada", "recurs de reposicio", "recurs extraordinari de revisio", "lesivitat", "nul de ple dret", "nul·litat", "anul·labilitat", "recurs administratiu", "revocacio", "rectificacio d'errors", "via administrativa", "acte ferm", "actes ferms", "comissio juridica assessora"],
    "t06": ["29/1998", "contencios", "via de fet", "sentencia", "jurisdiccio", "jutjat", "tribunal superior de justicia", "mesures cautelars", "inactivitat de l'administracio", "legitimacio"],
    "t07": ["e-notum", "enotum", "portasignatures", "eacat", "seu electronica", "e-copia", "ecopia", "canal empresa", "tramitador", "gestor d'expedients", "registre electronic", "via oberta", "mux", "e-tram", "etram", "petició generica", "peticio generica", "tauler d'edictes", "eines de tramitacio", "aplicacio mobil", "aplicacions mobils", "multisignatura", "conferencia sectorial", "formulari", "portal corporatiu", "notificacio electronica", "notificacions electroniques", "expedient electronic", "arxiu electronic", "idcat mobil"],
    "t08": ["76/1996", "gestio documental", "documentacio administrativa", "documents administratius", "arxiu", "cnaatd", "avaluacio i tria", "taules d'avaluacio", "quadre de classificacio", "10/2001", "transferencia", "eliminacio de documents", "document essencial", "documents essencials", "custodia"],
    "t09": ["lcsp", "9/2017", "contracte", "contractes", "licitacio", "licitador", "licitadors", "plecs", "adjudicacio", "organ de contractacio", "procediment obert", "procediment restringit", "procediment negociat", "contracte menor", "valor estimat", "compra publica", "16/2008", "sara", "poder adjudicador", "solvencia", "mesa de contractacio", "criteris d'adjudicacio", "oferta"],
    "t12": ["garantia definitiva", "garantia provisional", "execucio del contracte", "modificacio del contracte", "resolucio del contracte", "penalitats", "subcontractacio", "cessio del contracte", "recepcio", "termini de garantia", "concessio de serveis", "concessio d'obres", "contracte de serveis", "contracte d'obres", "contracte de subministrament", "revisio de preus", "expedient de contractacio", "acord marc", "sistema dinamic", "central de compres", "encarrecs a mitjans propis", "mitja propi"],
    "t14": ["conveni", "convenis", "40/2015 art. 47", "article 47.1 de la llei 40/2015", "article 109 de la llei 26/2010", "protocol general d'actuacio"],
    "t15": ["subvencio", "subvencions", "lgs", "38/2003", "raisc", "beneficiari", "beneficiaria", "bases reguladores", "ajut", "ajuts", "concurrencia competitiva", "entitat col·laboradora", "reintegrament", "justificacio"],
    "t16": ["patrimoni", "domini public", "bens demanials", "bens patrimonials", "expropiacio", "reversio", "justipreu", "jurat d'expropiacio", "ocupacio temporal", "declaracio d'utilitat publica", "inventari general"],
    "t17": ["pressupost", "pressupostos", "pressupostari", "pressupostaria", "contracte programa", "programa pressupostari", "credit", "credits", "estructura pressupostaria", "classificacio economica", "classificacio funcional", "romanent", "modificacions pressupostaries", "transferencia de credit", "pluriennal"],
    "t18": ["intervencio general", "fiscalitzacio", "sindicatura de comptes", "tribunal de comptes", "control financer", "funcio interventora", "auditoria publica", "control permanent", "oficina antifrau", "comptabilitat", "compte general", "reparament", "omissio de la funcio interventora"],
    "t19": ["relacio de llocs de treball", "rlt", "plantilla", "estructura de personal", "organs competents en materia de personal", "funcio publica", "secretaria d'administracio i funcio publica", "direccio general de funcio publica", "oferta d'ocupacio publica", "cos de", "escala", "grup a2", "lloc de treball", "llocs de treball", "provisio", "concurs de merits", "lliure designacio", "funcionari interi", "personal laboral", "personal eventual"],
    "t20": ["permis", "permisos", "lactancia", "jornada", "vacances", "incapacitat temporal", "reduccio de jornada", "conciliacio", "teletreball", "flexibilitat horaria", "llicencia", "llicencies", "maternitat", "paternitat", "naixement", "assumptes personals", "trebep", "dies de lliure disposicio"],
    "t21": ["retribucio", "retribucions", "complement de desti", "complement especific", "trienni", "triennis", "sou base", "paga extraordinaria", "pagues extraordinaries", "indemnitzacio per rao del servei", "indemnitzacions per rao del servei", "dietes", "quilometratge", "gratificacio", "carrera professional", "productivitat"],
    "t22": ["registre general de personal", "situacio administrativa", "situacions administratives", "excedencia", "serveis especials", "servei actiu", "suspensio de funcions", "expectativa de desti", "serveis en altres administracions", "reingres", "inscripcio registral"],
    "t23": ["31/1995", "prevencio de riscos", "riscos laborals", "seguretat i salut", "delegats de prevencio", "delegat de prevencio", "comite de seguretat", "servei de prevencio", "vigilancia de la salut", "accident de treball", "inspeccio de treball", "avaluacio de riscos", "equips de proteccio"],
    "t24": ["atencio ciutadana", "oac", "012", "76/2020", "omnicanal", "cita previa", "oficina d'atencio", "oficines d'atencio", "canal presencial", "canal telefonic", "assistencia en l'us de mitjans electronics", "registre de funcionaris habilitats", "funcionari habilitat", "queixes i suggeriments"],
    "t25": ["interoperabilitat", "pica", "via oberta", "esquema nacional d'interoperabilitat", "eni", "cataleg de dades", "europa interoperable", "2024/903", "intermediacio de dades", "consorci aoc", "aoc", "plataforma d'integracio", "dades que ja obren en poder"],
    "t26": ["signatura electronica", "signatures electroniques", "certificat", "certificats", "idcat", "cl@ve", "clave", "segell electronic", "segell d'organ", "eidas", "identificacio electronica", "t-cat", "tcat", "valid", "signatura avancada", "signatura qualificada", "codi segur de verificacio", "csv", "sistemes d'identificacio", "sistemes de signatura", "prestador de serveis de confianca"],
}

# Pes més alt per a les paraules clau molt específiques (llei o eina concreta)
def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return s.replace("’", "'").replace("l.l", "l·l")

_NK = {t: [norm(k) for k in ks] for t, ks in KEYWORDS.items()}

def topic_scores(text):
    t = " " + norm(text) + " "
    sc = {}
    for tid, ks in _NK.items():
        s = 0
        for k in ks:
            if re.search(r"(?<![a-z0-9])" + re.escape(k) + r"(?![a-z0-9])", t):
                s += 1 + len(k) / 12  # paraules clau llargues = més específiques
        if s: sc[tid] = s
    return sc

def classify_topic(stem, options, expl, prev=None):
    # l'enunciat i l'explicació pesen més que les opcions
    sc = topic_scores(stem + " " + expl)
    so = topic_scores(" ".join(options))
    for k, v in so.items(): sc[k] = sc.get(k, 0) + v * 0.4
    if not sc: return prev or "t00"
    best = max(sc.items(), key=lambda kv: kv[1])
    return best[0]

def difficulty_score(qtype, stem, options, expl):
    """Puntuació de dificultat (llargada, negacions, opcions combinades, xifres, articles)."""
    txt = stem + " " + " ".join(options)
    n = len(txt)
    pts = min(n / 400, 2.5)
    if re.search(r"\b(incorrecta|no és|no correspon|no s'inclou|no figura|excepte)\b", stem, re.I): pts += 1
    if re.search(r"(totes les|cap de les|les dues|tots els anteriors|totes les anteriors)", " ".join(options), re.I): pts += 1
    nums = re.findall(r"\d[\d.,]*\s*(?:€|euros|dies|mesos|anys|%|hores)", " ".join(options))
    if len(nums) >= 3: pts += 1
    if re.search(r"\b(art\.|article|apartat)\s*\d", stem, re.I): pts += 1
    return pts

def levels_by_quantile(scores, cut=(0.35, 0.75)):
    """Reparteix nivells per quantils: ~35% PRINCIPIANTE, ~40% MEDIUM, ~25% MASTER."""
    order = sorted(range(len(scores)), key=lambda i: scores[i])
    out = [None] * len(scores)
    for rank, i in enumerate(order):
        f = rank / max(1, len(scores) - 1)
        out[i] = "PRINCIPIANTE" if f < cut[0] else ("MEDIUM" if f < cut[1] else "MASTER")
    return out
