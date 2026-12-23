"use strict";

const CLE = "avant-de-partir/v1";
// Au-delà de ce délai, une liste commencée repart de zéro : des coches
// restées d'une sortie précédente feraient croire que tout est vérifié.
const DUREE_COCHES = 30 * 60 * 1000;

const ICONES = {
  courses: '<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  medecin: '<path d="M12 20s-8-4.7-8-10.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5C20 15.3 12 20 12 20z"/><path d="M12 10v5M9.5 12.5h5"/>',
  travail: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V5h6v3M4 13h16"/>',
  voyage: '<rect x="6" y="7" width="12" height="13" rx="2"/><path d="M9 7V4h6v3M10 11v5M14 11v5"/>',
  autre: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  micro: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  croix: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  coche: '<circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.5 3.5L17 9"/>'
};

const SORTIES_DE_DEPART = [
  { id: "courses", nom: "Courses" },
  { id: "medecin", nom: "Médecin" },
  { id: "travail", nom: "Travail" },
  { id: "voyage", nom: "Voyage" }
];

const TOUJOURS = { id: "toujours", nom: "Toujours avec moi" };

const DEPART = {
  toujours: ["Clés", "Téléphone", "Portefeuille", "Lunettes"],
  courses: ["Sacs de courses", "Liste de courses"],
  medecin: ["Carte Vitale", "Carte de mutuelle", "Ordonnance"],
  travail: ["Badge", "Repas"],
  voyage: ["Billets", "Carte d’identité", "Médicaments", "Chargeur"]
};

const ecran = document.getElementById("ecran");
const message = document.getElementById("message");

let compteur = 0;
const nouvelId = () => Date.now().toString(36) + (compteur++).toString(36) + Math.random().toString(36).slice(2, 6);
const objet = (texte) => ({ id: nouvelId(), texte });

/* ---------- Données ---------- */

const copierSorties = () => SORTIES_DE_DEPART.map((s) => ({ ...s }));

function donneesDeDepart() {
  const sorties = copierSorties();
  const objets = {};
  for (const g of [TOUJOURS, ...sorties]) objets[g.id] = DEPART[g.id].map(objet);
  return { sorties, objets, ponctuels: [], coches: {} };
}

function charger() {
  try {
    const d = JSON.parse(localStorage.getItem(CLE));
    if (d && d.objets) {
      // Les données de la première version n'enregistraient pas les sorties
      if (!Array.isArray(d.sorties)) d.sorties = copierSorties();
      if ([TOUJOURS, ...d.sorties].every((g) => Array.isArray(d.objets[g.id]))) {
        d.ponctuels = d.ponctuels || [];
        d.coches = d.coches || {};
        return d;
      }
    }
  } catch (e) { /* données illisibles : on repart des listes de départ */ }
  return donneesDeDepart();
}

const trouverSortie = (id) => donnees.sorties.find((s) => s.id === id);

function enregistrer() {
  try {
    localStorage.setItem(CLE, JSON.stringify(donnees));
  } catch (e) {
    annoncer("Impossible d’enregistrer sur ce téléphone. Libère un peu de place puis réessaie.");
  }
}

let donnees = charger();
enregistrer();

// Copie gardée juste après « tu peux partir », pour pouvoir revenir à la liste
let dernierDepart = null;

function session(id) {
  const s = donnees.coches[id];
  if (s && Date.now() - s.quand < DUREE_COCHES) return s;
  return (donnees.coches[id] = { faits: [], passes: [], quand: Date.now() });
}

/* ---------- Construction de l'écran ---------- */

function el(balise, attributs = {}, ...enfants) {
  const n = document.createElement(balise);
  for (const [cle, valeur] of Object.entries(attributs)) {
    if (cle.startsWith("on")) n.addEventListener(cle.slice(2), valeur);
    else if (valeur === true) n.setAttribute(cle, "");
    else if (valeur !== false && valeur != null) n.setAttribute(cle, valeur);
  }
  n.append(...enfants.filter((e) => e != null && e !== false));
  return n;
}

function icone(nom, classe) {
  const gabarit = document.createElement("template");
  gabarit.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nom]}</svg>`;
  const svg = gabarit.content.firstChild;
  if (classe) svg.setAttribute("class", classe);
  return svg;
}

let minuterie;
function annoncer(texte, annuler, duree = 7000) {
  clearTimeout(minuterie);
  message.replaceChildren(el("span", {}, texte));
  if (annuler) {
    message.append(el("button", { type: "button", onclick: () => { effacerMessage(); annuler(); } }, "Annuler"));
  }
  minuterie = setTimeout(effacerMessage, duree);
}
function effacerMessage() { message.replaceChildren(); }

function champAjout(id, etiquette, exemple, ajouter, etiquetteVisible, action = "Ajouter") {
  const saisie = el("input", {
    id, type: "text", placeholder: exemple, maxlength: "60",
    autocomplete: "off", autocapitalize: "sentences", enterkeyhint: "done"
  });
  const bouton = el("button", { type: "submit", class: "bouton", disabled: true }, action);
  saisie.addEventListener("input", () => { bouton.disabled = !saisie.value.trim(); });
  const formulaire = el("form", {
    class: "ajout",
    onsubmit: (e) => {
      e.preventDefault();
      const texte = saisie.value.trim().replace(/\s+/g, " ");
      // « true » : vider le champ et garder le clavier ouvert pour enchaîner
      if (texte && ajouter(texte)) {
        saisie.value = "";
        bouton.disabled = true;
        saisie.focus();
      }
    }
  }, saisie, bouton);
  const nom = el("label", { for: id, class: "titre-champ" }, etiquette);
  if (!etiquetteVisible) saisie.setAttribute("aria-label", etiquette);
  return el("div", {}, etiquetteVisible ? nom : null, formulaire);
}

/* ---------- Accueil ---------- */

function accueil() {
  const installee = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);

  const sorties = donnees.sorties.length
    ? el("ul", { class: "groupe" }, ...donnees.sorties.map((s) =>
      el("li", {},
        el("button", { type: "button", class: "sortie", onclick: () => aller(`#/liste/${s.id}`) },
          icone(ICONES[s.id] ? s.id : "autre"), el("span", { class: "nom" }, s.nom), icone("chevron", "chevron")))))
    : el("div", {},
      el("p", {}, "Aucune sortie pour l’instant."),
      el("button", { type: "button", class: "bouton principal", onclick: () => aller("#/modifier") }, "Créer une sortie"));

  const ponctuels = donnees.ponctuels.length
    ? el("ul", { class: "groupe" }, ...donnees.ponctuels.map((o) =>
      el("li", {},
        el("span", { class: "objet" }, texteObjet(o)),
        boutonRetirer(o, () => retirerObjet("ponctuels", o, afficher)))))
    : null;

  return [
    el("h1", { tabindex: "-1" }, "Tu vas où ?"),
    derniereVerification(),
    sorties,
    el("button", { type: "button", class: "sortie seul", onclick: () => ouvrirDictee() },
      icone("micro"), el("span", { class: "nom" }, "Dicter des objets"), icone("chevron", "chevron")),
    el("section", {},
      champAjout("ponctuel", "Pour la prochaine sortie", "Rendre un livre…", (texte) => {
        donnees.ponctuels.push(objet(texte));
        enregistrer();
        afficher();
        annoncer("C’est noté pour la prochaine sortie.");
      }, true),
      ponctuels && el("div", { style: "margin-top: var(--e2)" }, ponctuels)),
    iphone && !installee
      ? el("p", { class: "astuce" }, "Pour installer l’application : dans Safari, touche Partager, puis « Sur l’écran d’accueil ».")
      : null,
    el("button", { type: "button", class: "lien centre bas", onclick: () => aller("#/modifier") }, "Modifier les listes")
  ];
}

/* ---------- Vérification ---------- */

function etat(id) {
  const s = session(id);
  const ponctuels = donnees.ponctuels.filter((o) => !s.passes.includes(o.id));
  const tous = [...ponctuels, ...donnees.objets[TOUJOURS.id], ...donnees.objets[id]];
  const faits = tous.filter((o) => s.faits.includes(o.id)).length;
  return { s, ponctuels, total: tous.length, faits };
}

function partir(id) {
  const { s } = etat(id);
  dernierDepart = { id, ponctuels: [...donnees.ponctuels], coches: structuredCloneSimple(s) };
  donnees.dernier = { id, nom: trouverSortie(id).nom, quand: Date.now() };
  remettreAZero(id);
  effacerMessage();
  location.replace(`#/fini/${id}`);
}

// Retire les pense-bêtes cochés et décoche la liste pour la prochaine fois
function remettreAZero(id) {
  const { s } = etat(id);
  donnees.ponctuels = donnees.ponctuels.filter((o) => !s.faits.includes(o.id));
  delete donnees.coches[id];
  enregistrer();
}

const structuredCloneSimple = (v) => JSON.parse(JSON.stringify(v));

// « Est-ce que j'ai bien vérifié ? » : seulement pour le jour même, pour
// qu'une vérification de la veille ne rassure pas à tort.
function derniereVerification() {
  const d = donnees.dernier;
  if (!d) return null;
  const quand = new Date(d.quand);
  if (quand.toDateString() !== new Date().toDateString()) return null;
  // Espaces insécables : « 17 h 33 » ne doit pas se couper en deux
  const heure = `${quand.getHours()}\u00a0h\u00a0${String(quand.getMinutes()).padStart(2, "0")}`;
  return el("p", { class: "verifie" }, icone("coche"),
    el("span", {}, `${d.nom} : tout vérifié aujourd’hui à ${heure}`));
}

function liste(id) {
  const sortie = trouverSortie(id);
  const { s, ponctuels, total, faits } = etat(id);

  const texteAvancement = el("p", { class: "discret", "aria-live": "polite" });
  const jauge = el("span");
  const terminer = el("button", { type: "button", class: "bouton principal", onclick: () => partir(id) }, "Je peux partir");

  function majAvancement() {
    const e = etat(id);
    texteAvancement.textContent = `${e.faits} sur ${e.total} ${e.faits > 1 ? "vérifiés" : "vérifié"}`;
    jauge.style.transform = `scaleX(${e.total ? e.faits / e.total : 0})`;
    terminer.hidden = !(e.total && e.faits === e.total);
    return e;
  }

  function ligne(o, ponctuel) {
    const caseACocher = el("input", { type: "checkbox" });
    caseACocher.checked = s.faits.includes(o.id);
    caseACocher.addEventListener("change", () => {
      const courante = session(id);
      courante.faits = courante.faits.filter((x) => x !== o.id);
      if (caseACocher.checked) courante.faits.push(o.id);
      courante.quand = Date.now();
      // Décocher veut dire qu'il manque quelque chose : l'accueil ne doit plus dire « tout vérifié »
      if (!caseACocher.checked && donnees.dernier && donnees.dernier.id === id) delete donnees.dernier;
      enregistrer();
      const e = majAvancement();
      // Courte pause pour voir la dernière coche avant l'écran vert
      if (e.total && e.faits === e.total) {
        setTimeout(() => {
          const apres = etat(id);
          if (location.hash === `#/liste/${id}` && apres.total && apres.faits === apres.total) partir(id);
        }, 350);
      }
    });
    return el("li", { class: ponctuel && "ponctuel" },
      el("label", { class: "ligne" }, caseACocher, texteObjet(o)),
      ponctuel && el("button", {
        type: "button", class: "lien", "aria-label": `Pas cette fois : ${o.texte}`,
        onclick: () => {
          session(id).passes.push(o.id);
          enregistrer();
          afficher();
          annoncer("Gardé pour une autre sortie.", () => {
            const c = session(id);
            c.passes = c.passes.filter((x) => x !== o.id);
            enregistrer();
            afficher();
          });
        }
      }, "Pas cette fois"));
  }

  const bloc = (titre, objets, ponctuel) => objets.length
    ? el("section", {}, el("h2", {}, titre), el("ul", { class: "groupe" }, ...objets.map((o) => ligne(o, ponctuel))))
    : null;

  majAvancement();

  return [
    el("div", { class: "entete" },
      el("button", {
        type: "button", class: "lien",
        onclick: () => {
          // Quitter une liste entièrement cochée (après « Revoir la liste ») la termine
          const e = etat(id);
          if (e.total && e.faits === e.total) remettreAZero(id);
          aller("#/");
        }
      }, "‹ Accueil"),
      el("button", { type: "button", class: "lien", onclick: () => aller(`#/liste/${id}/modifier`) }, "Modifier")),
    el("h1", { tabindex: "-1" }, sortie.nom),
    total
      ? el("div", { class: "avancement" }, el("div", { class: "barre", "aria-hidden": "true" }, jauge), texteAvancement)
      : el("p", {}, "Cette liste est vide. Ajoute ce qu’il ne faut pas oublier."),
    bloc("Juste cette fois", ponctuels, true),
    bloc("Toujours avec moi", donnees.objets.toujours),
    bloc(`Pour cette sortie`, donnees.objets[id]),
    total
      ? terminer
      : el("button", { type: "button", class: "bouton principal", onclick: () => aller(`#/liste/${id}/modifier`) }, "Ajouter des objets")
  ];
}

/* ---------- Modification ---------- */

// Nom, et en dessous l'endroit où il est rangé
function texteObjet(o) {
  return el("span", { class: "texte" },
    el("span", { class: "nom" }, o.texte),
    o.ou && el("span", { class: "ou" }, o.ou));
}

function boutonRetirer(o, action) {
  return el("button", { type: "button", class: "retirer", "aria-label": `Retirer ${o.texte}`, onclick: action },
    icone("croix"));
}

function retirerObjet(groupe, o, redessiner) {
  const lire = () => (groupe === "ponctuels" ? donnees.ponctuels : donnees.objets[groupe]);
  const ecrire = (v) => {
    if (groupe === "ponctuels") donnees.ponctuels = v;
    else donnees.objets[groupe] = v;
    enregistrer();
  };
  const place = lire().findIndex((x) => x.id === o.id);
  ecrire(lire().filter((x) => x.id !== o.id));
  redessiner();
  annoncer(`« ${o.texte} » retiré.`, () => {
    const v = [...lire()];
    v.splice(place, 0, o);
    ecrire(v);
    afficher();
  });
}

function creerSortie(nom) {
  if (donnees.sorties.some((s) => s.nom.toLocaleLowerCase("fr") === nom.toLocaleLowerCase("fr"))) {
    annoncer("Cette sortie existe déjà.");
    return;
  }
  const sortie = { id: nouvelId(), nom };
  donnees.sorties.push(sortie);
  donnees.objets[sortie.id] = [];
  enregistrer();
  aller(`#/modifier/${sortie.id}`);
}

function supprimerSortie(sortie) {
  const place = donnees.sorties.indexOf(sortie);
  const objets = donnees.objets[sortie.id];
  donnees.sorties.splice(place, 1);
  delete donnees.objets[sortie.id];
  delete donnees.coches[sortie.id];
  enregistrer();
  aller("#/modifier");
  // Plus long qu'un simple retrait : toute une liste est en jeu
  annoncer(`« ${sortie.nom} » supprimée.`, () => {
    donnees.sorties.splice(place, 0, sortie);
    donnees.objets[sortie.id] = objets;
    enregistrer();
    afficher();
  }, 15000);
}

function ligneListe(groupe) {
  return el("li", {},
    el("button", { type: "button", class: "sortie", onclick: () => aller(`#/modifier/${groupe.id}`) },
      el("span", { class: "nom" }, groupe.nom),
      el("span", { class: "compte" }, String(donnees.objets[groupe.id].length)),
      icone("chevron", "chevron")));
}

function pageListes() {
  return [
    el("div", { class: "entete" },
      el("button", { type: "button", class: "lien", onclick: () => aller("#/") }, "‹ Accueil")),
    el("h1", { tabindex: "-1" }, "Mes listes"),
    el("ul", { class: "groupe" }, ...[TOUJOURS, ...donnees.sorties].map(ligneListe)),
    champAjout("nouvelle-sortie", "Nouvelle sortie", "Piscine, chez Mamie…", creerSortie, true, "Créer")
  ];
}

// Les objets d'une liste : on ajoute en haut, on touche un objet pour le changer
function pageObjets(groupe, retour, libelleRetour, lienToujours) {
  let ouvert = null;
  const zone = el("div");

  function champ(id, etiquette, valeur, exemple, changer) {
    const saisie = el("input", {
      id, type: "text", value: valeur, placeholder: exemple, maxlength: "60",
      autocomplete: "off", autocapitalize: "sentences", enterkeyhint: "done"
    });
    // Enregistré à chaque lettre : rien à perdre si l'application se ferme
    saisie.addEventListener("input", () => {
      changer(saisie.value.trim());
      enregistrer();
    });
    return el("div", {}, el("label", { for: id }, etiquette), saisie);
  }

  function editeur(o) {
    return el("li", { class: "editeur" },
      el("form", {
        onsubmit: (e) => {
          e.preventDefault();
          ouvert = null;
          dessiner();
        }
      },
        champ("edit-nom", "Nom", o.texte, "", (v) => { if (v) o.texte = v; }),
        champ("edit-ou", "Où se trouve-t-il ?", o.ou || "", "Bol de l’entrée", (v) => { o.ou = v; }),
        el("button", { type: "submit", class: "bouton" }, "Terminé")));
  }

  function ligne(o) {
    if (o.id === ouvert) return editeur(o);
    return el("li", {},
      el("button", {
        type: "button", class: "objet",
        onclick: () => {
          ouvert = o.id;
          dessiner();
          // L'endroit manque souvent : on y va directement
          document.getElementById(o.ou ? "edit-nom" : "edit-ou").focus();
        }
      }, texteObjet(o)),
      boutonRetirer(o, () => retirerObjet(groupe.id, o, dessiner)));
  }

  function dessiner() {
    const objets = donnees.objets[groupe.id];
    zone.replaceChildren(objets.length
      ? el("ul", { class: "groupe" }, ...objets.map(ligne))
      : el("p", { class: "discret" }, "Rien pour l’instant."));
  }

  dessiner();

  return [
    el("div", { class: "entete" },
      el("button", { type: "button", class: "lien", onclick: () => aller(retour) }, libelleRetour)),
    el("h1", { tabindex: "-1" }, groupe.nom),
    champAjout("ajout", "Ajouter un objet", "Écrire ici…", (texte) => {
      donnees.objets[groupe.id].push(objet(texte));
      enregistrer();
      dessiner();
      return true;
    }),
    el("button", { type: "button", class: "lien centre", onclick: () => ouvrirDictee(groupe.id) }, "Dicter plusieurs objets"),
    zone,
    donnees.objets[groupe.id].length
      ? el("p", { class: "discret" }, "Touche un objet pour le renommer ou noter où il est rangé.")
      : null,
    lienToujours
      ? el("button", { type: "button", class: "sortie seul", onclick: () => aller(lienToujours) },
        el("span", { class: "nom" }, TOUJOURS.nom),
        el("span", { class: "compte" }, String(donnees.objets[TOUJOURS.id].length)),
        icone("chevron", "chevron"))
      : null,
    groupe !== TOUJOURS
      ? el("button", { type: "button", class: "lien centre bas", onclick: () => supprimerSortie(groupe) }, "Supprimer cette sortie")
      : null
  ];
}

/* ---------- Dictée ---------- */

// La voix passe par le micro du clavier de l'iPhone : la reconnaissance vocale
// du navigateur n'est pas fiable dans une application posée sur l'écran d'accueil.
function ouvrirDictee(id) {
  effacerMessage();
  // Affichage immédiat, dans le geste du doigt : sinon l'iPhone n'ouvre pas le clavier
  history.pushState({ dictee: true }, "", id ? `#/dicter/${id}` : "#/dicter");
  afficher();
  scrollTo(0, 0);
  document.getElementById("dictee").focus();
}

function ajouterDictee(idListe, nouveauNom, objets) {
  let groupe = idListe === TOUJOURS.id ? TOUJOURS : trouverSortie(idListe);
  let creee = false;
  if (!groupe) {
    groupe = donnees.sorties.find((s) => aPlat(s.nom) === aPlat(nouveauNom));
    if (!groupe) {
      groupe = { id: nouvelId(), nom: nouveauNom };
      donnees.sorties.push(groupe);
      donnees.objets[groupe.id] = [];
      creee = true;
    }
  }
  const ajoutes = objets.map((o) => ({ ...o, id: nouvelId() }));
  donnees.objets[groupe.id].push(...ajoutes);
  enregistrer();
  aller(groupe === TOUJOURS ? "#/modifier/toujours" : `#/liste/${groupe.id}`);

  const combien = `${ajoutes.length} objet${ajoutes.length > 1 ? "s" : ""}`;
  annoncer(creee ? `Liste « ${groupe.nom} » créée.` : `${combien} dans « ${groupe.nom} ».`, () => {
    if (creee) {
      donnees.sorties = donnees.sorties.filter((s) => s.id !== groupe.id);
      delete donnees.objets[groupe.id];
      delete donnees.coches[groupe.id];
      enregistrer();
      aller("#/");
    } else {
      const retires = ajoutes.map((o) => o.id);
      donnees.objets[groupe.id] = donnees.objets[groupe.id].filter((o) => !retires.includes(o.id));
      enregistrer();
      afficher();
    }
  }, 15000);
}

function pageDictee(idDepart) {
  const listes = [{ ...TOUJOURS, alias: ["toujours"] }, ...donnees.sorties];
  const retires = new Set();
  let choisie = null; // liste choisie à la main
  const zone = el("div", { class: "resultat" });

  const saisie = el("textarea", {
    id: "dictee", rows: "3", placeholder: "Courses : les sacs et la monnaie",
    autocomplete: "off", autocapitalize: "sentences"
  });
  saisie.addEventListener("input", montrer);

  // Ce qui est compris s'affiche au fur et à mesure, avant d'ajouter quoi que ce soit
  function montrer() {
    const r = comprendre(saisie.value, listes);
    if (!saisie.value.trim()) return zone.replaceChildren();

    let id = choisie ?? r.liste ?? (r.sur ? "nouvelle" : idDepart) ?? "";
    if (id === "nouvelle" && !r.nom) id = idDepart ?? "";
    const groupe = listes.find((l) => l.id === id);

    const compris = (id === "nouvelle" ? r.objets : [r.tete, ...r.objets]).filter(Boolean);
    const presents = groupe
      ? [...donnees.objets[TOUJOURS.id], ...(donnees.objets[groupe.id] || [])]
      : [];
    const vus = new Set(presents.map((o) => aPlat(o.texte)));
    const lignes = [];
    const aAjouter = [];
    for (const o of compris) {
      const cle = aPlat(o.texte);
      if (retires.has(cle)) continue;
      const deja = vus.has(cle);
      if (!deja) aAjouter.push(o);
      vus.add(cle);
      lignes.push(el("li", {},
        el("span", { class: "objet" }, texteObjet(deja ? { texte: o.texte, ou: "Déjà noté" } : o)),
        boutonRetirer(o, () => { retires.add(cle); montrer(); })));
    }

    const option = (valeur, texte) => el("option", { value: valeur }, texte);
    const menu = el("select", { id: "dictee-liste" },
      option("", "Choisir une liste…"),
      r.nom ? option("nouvelle", `Nouvelle liste : ${r.nom}`) : null,
      ...listes.map((l) => option(l.id, l.nom)));
    menu.value = id;
    menu.addEventListener("change", () => { choisie = menu.value; montrer(); });

    const creation = id === "nouvelle" && !aAjouter.length;
    const n = aAjouter.length;
    zone.replaceChildren(
      el("div", {}, el("label", { for: "dictee-liste", class: "titre-champ" }, "Dans quelle liste ?"), menu),
      lignes.length
        ? el("ul", { class: "groupe" }, ...lignes)
        : el("p", { class: "discret" }, "Dis maintenant ce qu’il faut prendre."),
      el("button", {
        type: "button", class: "bouton principal",
        disabled: !id || !(n || creation),
        onclick: () => ajouterDictee(id, r.nom, aAjouter)
      }, creation ? "Créer la liste" : n > 1 ? `Ajouter ${n} objets` : "Ajouter"));
  }

  // Retour à l'écran d'où l'on vient
  const retour = () => {
    effacerMessage();
    if (history.state && history.state.dictee) history.back();
    else aller("#/");
  };

  return [
    el("div", { class: "entete" },
      el("button", { type: "button", class: "lien", onclick: retour }, "‹ Retour")),
    el("h1", { tabindex: "-1" }, "Dicter"),
    el("div", {},
      el("label", { for: "dictee", class: "titre-champ" }, "Dis la liste, puis ce qu’il faut prendre"),
      saisie),
    el("p", { class: "discret" }, "Touche le micro du clavier et parle. Dis « et » entre deux objets."),
    zone
  ];
}

/* ---------- Tu peux partir ---------- */

function fini() {
  return [
    icone("coche"),
    el("h1", { tabindex: "-1" }, "C’est bon, tu peux partir"),
    el("p", {}, "Tu as tout vérifié. Bonne sortie !"),
    el("button", { type: "button", class: "bouton principal", onclick: () => aller("#/") }, "Terminé"),
    el("button", {
      type: "button", class: "lien centre",
      onclick: () => {
        const d = dernierDepart;
        donnees.ponctuels = d.ponctuels;
        donnees.coches[d.id] = { ...d.coches, quand: Date.now() };
        dernierDepart = null;
        enregistrer();
        location.replace(`#/liste/${d.id}`);
      }
    }, "Revoir la liste")
  ];
}

/* ---------- Navigation ---------- */

function aller(adresse) {
  effacerMessage();
  location.hash = adresse;
}

function afficher() {
  const [, page = "", id, sous] = location.hash.split("/");
  const sortie = trouverSortie(id);
  let contenu;
  if (page === "liste" && sortie) {
    if (sous === "modifier") {
      contenu = pageObjets(sortie, `#/liste/${id}`, "‹ Retour", `#/liste/${id}/toujours`);
    } else if (sous === "toujours") {
      contenu = pageObjets(TOUJOURS, `#/liste/${id}/modifier`, "‹ Retour");
    } else contenu = liste(id);
  } else if (page === "modifier") {
    const groupe = id === TOUJOURS.id ? TOUJOURS : sortie;
    contenu = groupe ? pageObjets(groupe, "#/modifier", "‹ Mes listes") : pageListes();
  } else if (page === "dicter") {
    contenu = pageDictee(sortie || id === TOUJOURS.id ? id : undefined);
  } else if (page === "fini" && dernierDepart) contenu = fini();
  else contenu = accueil();

  const estFini = page === "fini" && !!dernierDepart;
  ecran.className = estFini ? "fini" : "";
  document.body.classList.toggle("fini-ouvert", estFini);
  ecran.replaceChildren(...contenu.filter(Boolean));
}

addEventListener("hashchange", () => {
  afficher();
  scrollTo(0, 0);
  ecran.querySelector("h1").focus({ preventScroll: true });
});

// Au retour dans l'application, les coches et la vérification trop anciennes sont effacées
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  // Ne pas redessiner pendant une saisie : le texte serait perdu
  const saisieEnCours = [...ecran.querySelectorAll("input[type=text], textarea")].some((i) => i.value);
  if (!saisieEnCours && !ecran.classList.contains("fini")) afficher();
});

afficher();

if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
