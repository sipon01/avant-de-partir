"use strict";

// Transforme une phrase dictée (« Courses : les sacs et la monnaie ») en une
// liste et des objets. La dictée de l'iPhone ponctue mal : on coupe donc sur la
// ponctuation, sur « et », et devant « mon », « la », « les »… Ce qui est compris
// est toujours montré avant d'être ajouté.

// Minuscules sans accents, de même longueur que le texte pour pouvoir le découper
const aPlat = (s) => [...s].map((c) => [...c.normalize("NFD")][0]).join("")
  .toLowerCase().replace(/’/g, "'");

const majuscule = (s) => s.charAt(0).toLocaleUpperCase("fr") + s.slice(1);

const proteger = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Le nom d'une liste, au singulier comme au pluriel
const motifDuNom = (nom) => aPlat(nom).split(/\s+/)
  .map((mot) => (mot.length > 3 ? proteger(mot.replace(/s$/, "")) + "s?" : proteger(mot)))
  .join("\\s+");

// Ce qui peut précéder le nom : « pour les », « chez le », « je vais à la »…
const AVANT_NOM = "(?:(?:alors|euh|ok|bon|bonjour|ajoute[rz]?|rajoute[rz]?|mets|note[rz]?|pour|dans|sur|a|au|aux|chez|le|la|les|ma|mon|mes|de|du|des|liste|sortie|je|vais|quand|on|va|aller|prochaine)\\s+|l'|d')";

// Mots qui ne disent rien de l'objet lui-même
const REMPLISSAGE = /^(?:[\s,;:.!?\-]+|(?:il\s+(?:me\s+|nous\s+)?(?:faut|faudra|faudrait)(?:\s+que\s+je\s+prenne)?|je\s+(?:dois|vais)\s+(?:prendre|emporter|emmener)|je\s+(?:prends|emporte)|(?:il\s+)?(?:ne\s+)?(?:faut\s+)?pas\s+oublier|n'oublie[rz]?\s+pas|pense[rz]?\s+(?:a\s+)?(?:prendre\s+)?|prendre|prends|emporter|emmener|ajoute[rz]?|rajoute[rz]?|mets|note[rz]?|avec|et|puis|aussi|ensuite|alors|euh)(?![a-z0-9'\-]))+/;

const ARTICLES = /^(?:(?:le|la|les|un|une|des|du|de\s+la|mon|ma|mes|ton|ta|tes)\s+|l'|de\s+l')/;

function nettoyer(texte, motif) {
  let t = texte.trim();
  let trouve;
  while ((trouve = aPlat(t).match(motif)) && trouve[0]) t = t.slice(trouve[0].length).trim();
  return t;
}

// Découpe la suite en morceaux, un par objet
function morceaux(texte) {
  const plat = aPlat(texte);
  const coupure = /[,;:!?\n]+|\.+(?=\s|$)|\s+(?:et\s+puis|et\s+aussi|et|puis|aussi|ensuite)(?=\s)|\s+(?=(?:(?:mon|ma|mes|le|la|les|un|une)\s|l'))/g;
  // Après ces mots, un article fait partie du nom : « la clé de la voiture »
  const lie = /(?:^|\s)(?:de|a|pour|dans|sur|sous|chez|avec|en|pres|cote|tous|toutes|tout|et|puis|aussi|ensuite|faut|faudra|prendre|prends|oublier|pas|ajoute|mets)$/;

  const resultat = [];
  let debut = 0;
  for (const m of plat.matchAll(coupure)) {
    if (!m[0].trim() && lie.test(plat.slice(0, m.index))) continue;
    resultat.push(texte.slice(debut, m.index));
    debut = m.index + m[0].length;
  }
  resultat.push(texte.slice(debut));
  return resultat;
}

// « les clés dans le bol » : le nom, puis l'endroit
function enObjet(morceau) {
  let t = nettoyer(nettoyer(morceau, REMPLISSAGE), ARTICLES);
  t = t.replace(/[\s.\-]+$/, "");
  let ou = "";
  const endroit = aPlat(t).match(/\s+(?:(?:qui\s+(?:est|sont)\s+)?(?:rangee?s?\s+)?)((?:dans|sur|sous|pres\s+d|a\s+cote\s+d).+)$/);
  if (endroit) {
    ou = majuscule(t.slice(endroit.index + endroit[0].length - endroit[1].length).trim());
    t = t.slice(0, endroit.index).trim();
  }
  if (!t) return null;
  const objet = { texte: majuscule(t).slice(0, 60) };
  if (ou) objet.ou = ou.slice(0, 60);
  return objet;
}

// Cherche le nom d'une liste au début (« Pour les courses… ») ou à la fin (« … pour le travail »)
function trouverListe(texte, listes) {
  const plat = aPlat(texte);
  const parLongueur = [...listes].sort((a, b) => b.nom.length - a.nom.length);
  for (const l of parLongueur) {
    for (const nom of [l.nom, ...(l.alias || [])]) {
      const m = plat.match(new RegExp(`^\\s*${AVANT_NOM}*?${motifDuNom(nom)}(?![a-z0-9])`));
      if (m) return { id: l.id, reste: texte.slice(m[0].length) };
    }
  }
  for (const l of parLongueur) {
    for (const nom of [l.nom, ...(l.alias || [])]) {
      const m = plat.match(new RegExp(`\\s+(?:pour|dans|a|sur|chez)\\s+(?:(?:la|le|les|liste|sortie|de|des|du)\\s+|l'|d')*${motifDuNom(nom)}[\\s.!]*$`));
      if (m) return { id: l.id, reste: texte.slice(0, m.index) };
    }
  }
  return null;
}

/*
 * Renvoie :
 *   liste  : id de la liste reconnue, sinon null
 *   nom    : nom proposé pour une nouvelle liste, sinon null
 *   sur    : vrai si la nouvelle liste a été demandée clairement
 *   tete   : l'objet que ce nom serait, si ce n'est pas une nouvelle liste
 *   objets : les objets compris
 */
function comprendre(dictee, listes) {
  const texte = dictee.normalize("NFC").replace(/[ \t ]+/g, " ").trim();
  const vide = { liste: null, nom: null, sur: false, tete: null, objets: [] };
  if (!texte) return vide;
  const enObjets = (t) => morceaux(t).map(enObjet).filter(Boolean);

  const demande = aPlat(texte).match(/^\s*(?:(?:cree[rz]?|ajoute[rz]?|fais)\s+)?(?:une\s+)?nouvelle\s+(?:liste|sortie)\s*:?\s*/);
  const suite = demande ? texte.slice(demande[0].length) : texte;

  if (!demande) {
    const connue = trouverListe(texte, listes);
    if (connue) return { ...vide, liste: connue.id, objets: enObjets(connue.reste) };
  }

  // Liste inconnue : le début de la phrase est peut-être son nom
  const fin = aPlat(suite).match(/\s*(?:[,;:.!?\n]|(?=\s(?:il\s+(?:me\s+)?faut|je\s+(?:dois|prends|vais\s+prendre)|prendre)\s))\s*/);
  const debut = fin ? suite.slice(0, fin.index) : demande ? suite : "";
  const nom = nettoyer(debut, new RegExp(`^(?:${AVANT_NOM})`));
  const sur = !!nom && (!!demande || /^\s*(?::|il\s|je\s|prendre\s)/.test(aPlat(suite.slice(fin.index))));

  if (!nom || nom.length > 30 || (!demande && nom.split(" ").length > 3)) {
    return { ...vide, objets: enObjets(suite) };
  }
  const reste = fin ? suite.slice(fin.index + fin[0].length) : "";
  return { ...vide, nom: majuscule(nom), sur, tete: demande ? null : enObjet(debut), objets: enObjets(reste) };
}

if (typeof module !== "undefined") module.exports = { comprendre };
