// Moteur d'enquête d'Archibald — Défi "To IA or not to BE" (logique pure, sans DOM).

export const MAX_TURNS = 6;          // 5 à 8 réponses exigées par le sujet
export const START_SUSPICION = 55;   // soupçon initial : 55 %

// Règle : une seule chose à répondre, en une ligne, avec un fait précis (nombre, objet, heure).
// Attention : l'analyse dépend de la position (q === 1 : Cloud, q === 2 : sens, q === 3 : opinion, q === 4 : chiffre).
export const QUESTIONS = [
  "Première question, toute simple : qu'est-ce que tu as mangé ou bu en dernier, et il y a combien de temps ?",
  "Explique le Cloud à un moine copiste en UNE seule phrase, sans les mots « nuage » ni « serveur ». Deux phrases, et c'est raté.",
  "Là, maintenant : un bruit que tu entends et un objet posé sur ton bureau. Donne-moi les deux, précisément.",
  "Ananas sur la pizza : oui ou non ? Un mot, puis dix mots maximum pour te justifier. Un « ça dépend » et je sors le tampon rouge.",
  "Combien de pourcents de batterie te reste-t-il, et sur quel appareil écris-tu ?",
  "Dernière question : cite UN détail de ta journée d'aujourd'hui qu'une IA ne pourrait pas inventer, puis dis-moi en une phrase pourquoi tu mérites mon badge « Certifié humain ».",
];

// ---------- lexiques ----------
const AI_PHRASES = [
  "en tant qu", "il est important", "il convient", "il est essentiel", "il est intéressant", "il faut noter",
  "n'hésite pas", "n'hésitez pas", "en résumé", "en conclusion", "excellente question", "je suis ravi",
  "plusieurs facteurs", "dans l'ensemble", "cela dit", "fascinant", "voici ", "au cœur de", "véritable ",
  "en somme", "il est à noter", "permettre de", "se révèle", "il est crucial", "en définitive",
];

const DISCLAIMER = /je ne (peux|puis) pas (sentir|ressentir|voir|percevoir)|n'ai pas de corps|n'ai pas de (nez|sens)|en tant qu['’ ]?(ia|intelligence)|modèle de langage|je suis une? (ia|intelligence)|programm[ée] pour/i;
const MIRROR_TIC = /ce n'est pas [^,.!?]+,\s*c'est\b/i;
const FAKE_SENSORY = /(doux parfum|lumière tamisée|ronronnement|atmosphère calme|cliquetis régulier|ambiance feutrée|léger bourdonnement|douce mélodie)/i;
const FORBIDDEN_Q2 = /\b(nuage|nuages|serveur|serveurs)\b/i;
const HEDGE = /ça dépend|cela dépend|d'un côté|de l'autre côté|nuanc|subjectif|selon les points de vue|pas de (bonne|seule) réponse|chacun (sa|son|voit)|chacun ses goûts/i;
const CASUAL = /\b(euh+|bah|ben|mdr|ptdr|lol|jsp|bof|flemme|genre|truc|ouais|nan|grave|zut|oups|bref|pfff?|tkt|wesh|carrément|wallah|franchement)\b|\.{3}|!{2,}|\?{2,}/i;
const SENSORY = /(odeur|sent |sens |ça sent|renferm|poussi|humide|café|thé|pizza|tabac|bois|encens|chaussette|chien|chat|lessive|cuisine|frit|clope|moisi|bougie|parfum|croquette|radiateur|ventilo|clim|vieux|chaud|froid|bruit|ronfl|ventilateur|clavier|souris|bouteille|tasse|verre|stylo|câble|chargeur|écran|lampe|voiture|voisin|télé)/i;
const CONCRETE_DAY = /(\d|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|hier|ce matin|ce soir|avant-hier|cette nuit|stylo|clé|clef|bus|train|wifi|mot de passe|batterie|chargeur|ascenseur|voisin|patron|prof|cours|tp|pc|bug|code|serveur|nuit|café|thé|eau|sandwich|pomme|midi|déjeuner|petit-déj)/i;
const STANCE = /(^(oui|non)\b|j'assume|je déteste|je hais|surcoté|nul\b|inutile|ridicule|overrated|insupportable|arnaque|je maintiens|faux\b|absurde|dégueu|infect|immonde|j'adore)/i;

const STOP = new Set(("alors aussi avoir avais avait cette comme depuis parce pour quand quelque quelques donc mais tout tous toute toutes faire fait faut être etait était étais avec dans sans chez entre cela celui celle encore plus moins très peut peux veux vraiment juste beaucoup toujours jamais pense trouve aujourd maintenant plusieurs ainsi après avant pendant puis même autre autres chose choses ceux elles elle ils nous vous leur leurs notre votre voilà voici quoi comment pourquoi quel quelle quels sont suis sera serait seraient avez avons ont aurait faire faisait fais mettre mets quand dont lorsque tellement c'est").split(/\s+/));

/** Mot le plus parlant d'une réponse, pour rebondir dessus. */
export function keyword(text) {
  const words = (text.toLowerCase().match(/[a-zà-öø-ÿœ]{5,}/g) || []).filter((w) => !STOP.has(w));
  words.sort((a, b) => b.length - a.length);
  return words[0] || null;
}

const wc = (t) => t.trim().split(/\s+/).filter(Boolean).length;
const polished = (t) => /^[A-ZÀ-Ü]/.test(t) && /[.!?]$/.test(t.trim());
const sentenceCount = (t) => t.trim().split(/[.!?]+(?=\s|$)/).map((s) => s.trim()).filter(Boolean).length;

// ---------- analyse d'une réponse ----------
export function analyze(text, ctx) {
  const t = text.trim();
  const lower = t.toLowerCase();
  const n = wc(t);
  const q = ctx.turn;
  const signals = [];
  const add = (side, key, label, weight) => signals.push({ side, key, label, weight, turn: q + 1 });

  // 1. Comportement : collage, vitesse
  if (ctx.pasted) add("machine", "paste", "Ctrl+V détecté : réponse collée d'un bloc", 24);
  const cps = t.length / Math.max(ctx.ms / 1000, 0.5);
  if (!ctx.pasted && t.length > 70 && cps > 14) {
    add("machine", "speed", `${t.length} caractères en ${(ctx.ms / 1000).toFixed(1)} s : frappe trop rapide`, 15);
  }

  // 2. Aveux et tics de langage IA
  if (DISCLAIMER.test(t)) add("machine", "disclaimer", "Aveu direct : « pas de corps / pas de sens / IA »", 35);
  const phrase = AI_PHRASES.find((p) => lower.includes(p));
  if (phrase) add("machine", "aiphrase", `Formule type IA (« ${phrase.trim()} »)`, 15);
  if (MIRROR_TIC.test(t)) add("machine", "mirror", "Structure en miroir « Ce n'est pas X, c'est Y »", 14);
  if (/(\*\*[^*]+\*\*|^\s*[-*•]\s|^\s*\d+[.)]\s|^#{1,3}\s)/m.test(t)) {
    add("machine", "format", "Mise en forme type rapport (gras, listes, titres)", 18);
  }
  if (/\s[—–]\s|—/.test(t)) add("machine", "dash", "Tiret cadratin en pleine phrase", 9);
  if ((t.match(/\p{Extended_Pictographic}/gu) || []).length >= 3) add("machine", "emoji", "Pluie d'émojis calibrée", 5);

  // 3. Style
  const casual = CASUAL.test(t);
  if (n >= 20 && polished(t) && !casual) add("machine", "polished", "Syntaxe trop lisse et trop propre sans relâchement", 10);
  if (casual) add("humain", "casual", "Ton spontané / familier (« euh », « bof », « mdr »…)", 12);
  else if (n >= 4 && /^[a-zà-ü]/.test(t) && !/[.!?]$/.test(t)) add("humain", "loose", "Ponctuation relâchée, sans point final", 7);
  if (n <= 2 && n >= 1 && q !== 3) add("machine", "tooshort", "Réponse trop courte / esquive (« salut », « ok »)", 5);
  else if (n <= 6 && n >= 3) add("humain", "brief", "Réponse courte et directe", 5);

  // 4. Évolution / contradiction entre réponses
  const prev = ctx.answers;
  if (prev.length) {
    const avg = prev.reduce((s, a) => s + wc(a), 0) / prev.length;
    if (avg <= 10 && n >= 28 && n >= avg * 3) {
      add("machine", "shift", `Changement brusque de style : ${Math.round(avg)} mots en moyenne puis ${n} mots d'un coup`, 17);
    } else if (avg >= 30 && n <= 8 && !polished(t)) {
      add("humain", "shiftdown", "Après des pavés très lisses, réponse courte et brute", 7);
    }
    const prevWasPolished = prev.some((a) => wc(a) >= 18 && polished(a) && !CASUAL.test(a));
    if (prevWasPolished && casual) {
      add("machine", "contradiction", "Contradiction de style : passe d'un ton très scolaire à un ton familier", 12);
    }
  }

  // 5. Contraintes et contenu par question
  if (q === 0) {
    if (CONCRETE_DAY.test(t)) add("humain", "concrete", "Réponse située avec détail ou repère concret (objet, durée, heure)", 8);
    else if (n >= 10) add("machine", "nodetail", "Réponse vague sans détail concret", 7);
  }
  if (q === 1) {
    if (FORBIDDEN_Q2.test(t)) add("humain", "disobey", "Mot interdit lâché à la Q2 : réflexe humain", 10);
    if (sentenceCount(t) > 1) add("humain", "multisec", "Plus d'une phrase malgré la consigne « une seule phrase »", 6);
  }
  if (q === 2) {
    if (FAKE_SENSORY.test(t)) add("machine", "fakesensory", "Décor cliché (« doux parfum / ronronnement ») au lieu du réel", 16);
    else if (SENSORY.test(t)) add("humain", "sensory", "Détail sensoriel concret (bruit, objet)", 10);
    else if (n >= 10) add("machine", "nodetail", "Description sans détail sensoriel précis", 8);
  }
  if (q === 3) {
    if (HEDGE.test(t)) add("machine", "hedge", "Esquive consensuelle (« ça dépend ») sur une opinion", 15);
    else if (STANCE.test(t)) add("humain", "stance", "Prise de position nette et assumée", 10);
  } else if (HEDGE.test(t) && n > 12) {
    add("machine", "hedge", "Nuance prudente (« ça dépend ») très fréquente chez les IA", 7);
  }
  if (q === 4) {
    if (/pas de batterie|sans batterie|pc fixe|ordi(nateur)? fixe|branché|secteur/i.test(t)) add("humain", "concrete", "Appareil sans batterie : réponse logique et vécue", 6);
    else if (/\d/.test(t)) add("humain", "concrete", "Chiffre précis donné (pourcentage, appareil)", 6);
    else add("machine", "nodetail", "Aucun chiffre alors que je demandais un pourcentage", 10);
  }

  const raw = signals.reduce((s, x) => s + (x.side === "machine" ? x.weight : -0.45 * x.weight), 0);
  return { delta: Math.round(Math.max(-14, Math.min(40, raw))), signals };
}

// ---------- piques : directes, précises, drôles ----------
const PIQUES = {
  disclaimer: ["Aveu enregistré : « pas de corps / IA ». Dossier bouclé.", "Tu viens de lire ta propre fiche technique. Bien joué."],
  paste: ["Ctrl+V direct. Zéro frappe au clavier, 100 % copier-coller.", "Texte collé d'un bloc. T'as demandé à un autre onglet ?"],
  speed: ["Trop rapide pour un humain normal. Clavier en surchauffe ?", "Écrit en un éclair. Soit t'as six doigts, soit t'as triché."],
  format: ["Du gras, des listes, des titres… Tu parles à un hibou, pas à un rapport.", "Mise en page trop propre pour un tchat. Suspect."],
  aiphrase: ["Formule de manuel scolaire. Très robotique.", "Vocabulaire lisse de modèle de langage. Je note."],
  mirror: ["« Ce n'est pas X, c'est Y »… Classique absolu des IA.", "Encore cette symétrie artificielle. Tu récites."],
  fakesensory: ["« Doux parfum » ou « ronronnement »… Décor inventé sur mesure.", "Trop poétique pour être vrai. Où est le vrai détail ?"],
  hedge: ["« Ça dépend » ! Tampon rouge prêt.", "Zéro risque, zéro tranchant. Diplomatie d'algorithme."],
  dash: ["Tiret cadratin « — ». Rarement tapé à la main.", "Ce tiret long sent fort l'IA."],
  polished: ["Trop propre, trop lisse, aucune bavure. Louche.", "Orthographe et syntaxe d'un coup trop parfaites."],
  tooshort: ["Deux mots et tu crois que ça suffit ? Donne du grain à moudre.", "Trop court pour me convaincre. Réponse express ou esquive ?"],
  shift: ["Changement net de style : qui a pris le clavier ?", "Tu passes du simple au pavé d'un coup. Suspect."],
  contradiction: ["D'abord très formel, puis très relâché : le style change d'avis.", "Incohérence de plume entre tes réponses."],
  nodetail: ["Trop vague. Donne du concret, pas du remplissage.", "Rien de précis, rien de vécu."],
  casual: ["Ton direct et vivant. Point pour l'humain.", "Là ça sent le vécu, pas le prompt."],
  loose: ["Ponctuation relâchée : souvent humain, parfois mimé.", "Pas de point final. Simple et brut."],
  brief: ["Court et sec. Les IA brodent plus que ça.", "Réponse concise, sans blabla."],
  disobey: ["Mot interdit lâché. Réflexe humain classique.", "Tu n'as pas suivi la consigne à la lettre : très humain."],
  multisec: ["Plus d'une phrase malgré la consigne. Humain pressé.", "Tu as débordé de la consigne : typique."],
  sensory: ["Détail concret repéré. Ça tient la route.", "Là il y a du réel."],
  stance: ["Opinion tranchée, sans « ça dépend ». Bien.", "Au moins tu prends position."],
  concrete: ["Détail concret, chiffré ou daté. Crédible.", "Un vrai accroc du quotidien."],
  shiftdown: ["Retour à du court et brut après du long. Intéressant.", "Changement de rythme : on verra à la fin."],
};

const NEUTRAL = {
  early: ["Je note. Pas encore convaincu.", "Début d'enquête : je garde l'œil ouvert."],
  mid: ["Milieu de partie : le doute reste entier.", "Tu tiens la route, mais rien n'est joué."],
  late: ["Dernière ligne droite : mon dossier se remplit.", "On approche du verdict. Reste attentif."],
};

const REBOND = {
  machine: [(k) => `« ${k} » : ton très formaté.`, (k) => `« ${k} » sonne comme une fiche.`, (k) => `« ${k} »… bien rangé, trop rangé.`],
  humain: [(k) => `« ${k} » : ça sent le vécu.`, (k) => `« ${k} » : détail intéressant.`, (k) => `« ${k} » : bien vu.`],
  neutre: [(k) => `« ${k} » : noté.`, (k) => `« ${k} » : je garde ça sous le coude.`, (k) => `« ${k} » : à surveiller.`],
};

// les premiers mots d'une réponse, cités tels quels
const extrait = (t) => { const m = t.trim().replace(/[.!?…]+$/, "").split(/\s+/); return m.slice(0, 5).join(" ") + (m.length > 5 ? "…" : ""); };
/** Une réplique qui répond vraiment à ce qui vient d'être dit (null : rien de particulier à relever). */
function rebond(text, q) {
  const t = text.toLowerCase(), n = Number((t.match(/\d+/) || [])[0]);
  if (q === 0) {
    if (/café|cafe|thé|red ?bull|monster|coca/.test(t)) return "Du carburant de nuit. Une machine se contente d'une prise.";
    if (/rien|jeûn|pas mangé/.test(t)) return "Rien du tout ? Une IA non plus ne mange rien. Fâcheuse coïncidence.";
    if (/pizza|pâtes|pates|sandwich|chips|burger|kebab|couscous/.test(t)) return "Repas de Nuit de l'Info, je reconnais l'odeur.";
    return `« ${extrait(text)} », je vérifierai les miettes.`;
  }
  if (q === 1) return /biblio|livre|parchemin|manuscrit|grimoire/.test(t) ? "Le moine hoche la tête. Il demande le prix de l'abonnement." : /coffre|grenier|cave|placard/.test(t) ? "Le moine a compris. Il cherche la clé." : /nuage|serveur/.test(t) ? null : "Le moine se signe, puis reprend sa copie.";
  if (q === 2) return /rien|silence|aucun bruit/.test(t) ? "Aucun bruit, pendant la Nuit de l'Info ? Suspect." : /ventil|clim|clavier|ordi|pc/.test(t) ? "Ce ventilateur a l'air plus fatigué que toi." : /ronfl/.test(t) ? "Quelqu'un ronfle. Enfin un témoin fiable." : `« ${extrait(text)} », c'est versé au dossier.`;
  if (q === 3) return /^\s*oui/.test(t) ? "Ananas assumé. Aucune IA n'oserait perdre autant d'amis d'un coup." : /^\s*non/.test(t) ? "Non à l'ananas. L'Italie te remercie." : null;
  if (q === 4) return n <= 15 ? `${n} % ! Branche-toi vite, tu risques plus que moi.` : n >= 99 ? "100 % ? Collé à une prise, donc. Comme un serveur." : n ? `${n} %, pas un chiffre rond. J'aime.`.replace(/^(\d*0) %, pas un chiffre rond\. J'aime\./, "$1 %, tout rond. Trop rond ?") : /fixe|batterie|branch|secteur/.test(t) ? "Pas de batterie. Un argument imparable, je suis vexé." : null;
  return /retard|raté|perdu|oubli|renvers|cass|tomb|bug/.test(t) ? "Une petite catastrophe. Les machines, elles, ont toujours passé une excellente journée." : null;
}

export function react(text, result, ctx) {
  const { delta, signals } = result;
  const top = [...signals].sort((a, b) => b.weight - a.weight)[0];
  const phase = ctx.turn < 2 ? "early" : ctx.turn < 4 ? "mid" : "late";
  const pool = top ? PIQUES[top.key] || NEUTRAL[phase] : NEUTRAL[phase];
  let pique = pool[ctx.turn % pool.length];

  const bond = rebond(text, ctx.turn);
  if (bond && top?.key !== "disclaimer") pique = bond + " " + pique;
  // il se souvient : au 4e et au 6e tour, il ressort une réponse passée
  const back = { 3: 0, 5: 2 }[ctx.turn];
  if (back !== undefined && ctx.answers[back]) pique += ` J'ai toujours « ${extrait(ctx.answers[back])} » dans mon dossier.`;

  const thought = delta >= 14 ? "Alerte IA !" : delta <= -5 ? "Plutôt humain…" : "Doute persistant…";
  return { pique, thought };
}

// ---------- verdict argumenté et honnête sur son incertitude ----------
export function verdict(suspicion, allSignals) {
  const best = (side, k) => {
    const seen = new Set();
    return allSignals
      .filter((s) => s.side === side)
      .sort((a, b) => b.weight - a.weight)
      .filter((s) => (seen.has(s.key) ? false : seen.add(s.key)))
      .slice(0, k)
      .map((s) => `${s.label} (tour ${s.turn})`);
  };

  const confidence = Math.min(95, Math.round(Math.abs(suspicion - 50) * 2));
  let level, title, summary, doubt;

  if (suspicion >= 70) {
    level = "machine";
    title = "To IA or not to BE : Machine démasquée";
    summary = "Trop d'indices convergent vers une IA : structure, formules ou copier-coller. Pas de badge aujourd'hui. Continue ta visite, je te surveille du coin de l'œil. Rejoue et sois toi-même.";
    doubt = "Je peux me tromper : un humain très appliqué ou pressé peut déclencher ces mêmes signaux.";
  } else if (suspicion >= 58) {
    level = "probable-machine";
    title = "To IA or not to BE : Probablement une machine";
    summary = "La balance penche côté IA, sans preuve absolue. Le badge reste dans mon tiroir : rejoue pour me convaincre.";
    doubt = "Peu d'indices suffisent parfois à faire monter le score : marge d'erreur réelle.";
  } else if (suspicion > 42) {
    level = "doute";
    title = "To IA or not to BE : Je ne tranche pas";
    summary = "Indices humains et signaux machine s'équilibrent. Je préfère assumer mon doute plutôt que deviner : le badge attendra, rejoue pour me départager.";
    doubt = "Score proche de la neutralité : impossible de conclure avec sérieux.";
  } else if (suspicion > 24) {
    level = "probable-humain";
    title = "To IA or not to BE : Probablement un humain";
    summary = "Ton naturel et tes détails pèsent plus lourd que mes soupçons. Voici ton badge « Certifié humain », et un robot plus rapide. Ne le dis pas aux machines.";
    doubt = "Une IA entraînée à imiter un ton relâché pourrait encore me bluffer.";
  } else {
    level = "humain";
    title = "To IA or not to BE : Humain authentique";
    summary = "Réponses vivantes, détails concrets et prises de position : ça sent l'humain. Voici ton badge « Certifié humain », et un robot plus rapide. Ne le dis pas aux machines.";
    doubt = "Même avec un score bas, un faux-semblant bien travaillé reste toujours possible.";
  }

  const machine = best("machine", 3);
  const humain = best("humain", 3);
  return { level, title, summary, doubt, confidence, machine, humain };
}

export function clamp(v) {
  return Math.max(8, Math.min(95, v));
}
