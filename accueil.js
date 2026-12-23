/* =========================================
   ACCUEIL
   Vues, articles, studio, contact
========================================= */

const $ = (id) => document.getElementById(id);

function creerBouton(contenu, auClic) {
    const bouton = creer('button');
    bouton.type = 'button';
    bouton.append(...contenu);
    bouton.addEventListener('click', auClic);
    return bouton;
}

/* =========================================
   VUES
   Une seule page, l'adresse dit quoi afficher : index.html#projets
========================================= */

const vues = [...document.querySelectorAll('[data-vues]')];
const noms = vues.flatMap((vue) => vue.dataset.vues.split(' '));
const vueActuelle = () => {
    const demande = location.hash.slice(1);
    return noms.includes(demande) ? demande : 'accueil';
};

function afficherVue(prendreFocus) {
    const nom = vueActuelle();
    document.body.dataset.vue = nom;
    vues.forEach((vue) => { vue.hidden = !vue.dataset.vues.split(' ').includes(nom); });
    document.querySelectorAll('[data-seulement]').forEach((bloc) => { bloc.hidden = bloc.dataset.seulement !== nom; });
    // La rubrique ouverte est enfoncée : appuyer une deuxième fois ramène à l'accueil
    document.querySelectorAll('[data-lien]').forEach((lien) => {
        const ouverte = lien.dataset.lien === nom;
        lien.href = ouverte ? '#accueil' : `#${lien.dataset.lien}`;
        lien.title = ouverte ? "Revenir à l'accueil" : '';
        if (ouverte) lien.setAttribute('aria-current', 'page');
        else lien.removeAttribute('aria-current');
    });
    suivreTete();
    if (!prendreFocus) return;
    scrollTo(0, 0);
    // Le lecteur d'écran annonce le titre de la nouvelle vue
    [...document.querySelectorAll('.principal h1')].find((h1) => h1.offsetParent)?.focus({ preventScroll: true });
}

/* =========================================
   ARTICLES
========================================= */

const ids = Object.keys(ARTICLES);
$('compte-articles').textContent = `${ids.length} à lire`;
$('a-lire').append(...['studio', 'veille', 'pomodoro'].map((id) => carteArticle(id, true)));

const TYPES = ['Tous', ...new Set(ids.map((id) => ARTICLES[id].type))];
const filtres = TYPES.map((type) => {
    const nombre = type === 'Tous' ? ids.length : ids.filter((id) => ARTICLES[id].type === type).length;
    // « Fiches techniques » : sur téléphone, le premier mot suffit
    const [mot, ...suite] = (PLURIELS[type] ?? type).split(/(?<=^Fiches) /);
    const bouton = creerBouton([mot, ...suite.map((fin) => creer('span', ` ${fin}`, 'long')), ' ', creer('span', nombre, 'nombre')], () => filtrer(type));
    $('filtres').append(bouton);
    return bouton;
});
const cartes = ids.map((id) => carteArticle(id));
$('liste-articles').append(...cartes);

function filtrer(type) {
    filtres.forEach((bouton, i) => bouton.setAttribute('aria-pressed', TYPES[i] === type));
    cartes.forEach((carte, i) => { carte.hidden = type !== 'Tous' && ARTICLES[ids[i]].type !== type; });
    revenirAuDebut();
}

/* ---------- FEUILLETER, SUR TÉLÉPHONE ---------- */

const rubrique = (nom) => document.querySelector(`[data-vues="${nom}"]`);
const dansLaTete = (nom) => (barre) => rubrique(nom).querySelector('h1').after(barre);
feuilleter(rubrique('projets').querySelector('.faces'), '.fiche, .face-b > p', dansLaTete('projets'), 'les projets');
feuilleter(rubrique('competences').querySelector('.competences'), '.fiche', dansLaTete('competences'), 'les compétences');
document.querySelectorAll('.frise-piste').forEach((piste) => feuilleter(piste, 'li', (barre) => piste.before(barre), piste.previousElementSibling.textContent.toLowerCase()));
const revenirAuDebut = feuilleter($('liste-articles'), '.fiche', dansLaTete('articles'), 'les articles');
filtrer('Tous');

/* =========================================
   STUDIO
   Une ligne par piste, seize cases par ligne. La colonne allumée est celle qu'on entend.
========================================= */

const lignes = Musique.PISTES.map((piste) => {
    const ligne = creer('div', '', 'piste');
    ligne.dataset.instrument = piste.instrument;
    const nom = creerBouton([piste.nom], () => Musique.basculerPiste(piste.id));
    nom.className = 'piste-nom';
    nom.title = `Couper ou remettre : ${piste.nom.toLowerCase()}`;
    const cases = creer('div', '', 'piste-cases');
    cases.setAttribute('role', 'group');
    cases.setAttribute('aria-label', piste.nom);
    const boutons = Array.from({ length: Musique.PAS }, (_, n) => {
        const bouton = creerBouton([], () => Musique.basculerPas(piste.id, n));
        bouton.setAttribute('aria-label', `Pas ${n + 1}`);
        bouton.tabIndex = -1;
        return bouton;
    });
    cases.append(...boutons);
    ligne.append(nom, cases);
    $('sequenceur').append(ligne);
    return { id: piste.id, ligne, nom, boutons };
});

// Au clavier : une seule case dans l'ordre de tabulation, puis les flèches
let curseur = [0, 0];
lignes[0].boutons[0].tabIndex = 0;
function placerCurseur(l, n) {
    lignes[curseur[0]].boutons[curseur[1]].tabIndex = -1;
    curseur = [l, n];
    lignes[l].boutons[n].tabIndex = 0;
}
$('sequenceur').addEventListener('focusin', ({ target }) => {
    lignes.forEach(({ boutons }, l) => { if (boutons.includes(target)) placerCurseur(l, boutons.indexOf(target)); });
});
$('sequenceur').addEventListener('keydown', (e) => {
    const pas = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
    if (!pas || !e.target.closest('.piste-cases')) return;
    e.preventDefault();
    const [l, n] = curseur;
    placerCurseur((l + pas[0] + lignes.length) % lignes.length, (n + pas[1] + Musique.PAS) % Musique.PAS);
    lignes[curseur[0]].boutons[curseur[1]].focus();
});

/* ---------- LA TÊTE DE LECTURE ---------- */

let colonne = -1, suivi = false;
function allumer(pas) {
    if (pas === colonne) return;
    lignes.forEach(({ boutons }) => {
        boutons[colonne]?.classList.remove('entendue');
        boutons[pas]?.classList.add('entendue');
    });
    colonne = pas;
}
function suivreTete() {
    if (suivi) return;
    const boucle = () => {
        suivi = Musique.enCours() && document.body.dataset.vue === 'studio';
        allumer(suivi ? Musique.suivre().pas : -1);
        if (suivi) requestAnimationFrame(boucle);
    };
    boucle();
}

const disques = Musique.DISQUES.map((disque, numero) => {
    const cadre = creer('span', '', 'disque-pochette');
    cadre.dataset.motif = disque.pochette;
    const bouton = creerBouton([cadre, creer('strong', disque.nom), creer('small', disque.style)], () => Musique.choisirDisque(numero));
    $('disques').append(bouton);
    return bouton;
});

Musique.quandChange(() => {
    const { morceau } = Musique, joue = Musique.enCours();
    lignes.forEach(({ id, ligne, nom, boutons }) => {
        const active = morceau.actives.has(id);
        ligne.classList.toggle('coupee', !active);
        nom.setAttribute('aria-pressed', active);
        boutons.forEach((b, n) => b.setAttribute('aria-pressed', morceau.pistes[id][n]));
    });
    disques.forEach((b, n) => b.setAttribute('aria-pressed', n === morceau.disque));
    $('studio-lecture').textContent = joue ? 'Arrêter' : 'Lecture';
    $('studio-tempo').value = morceau.tempo;
    $('studio-tempo-valeur').textContent = `${morceau.tempo} bpm`;
    $('etat-studio').textContent = joue ? 'Ouvrir le mixeur' : 'À vous de jouer';
    $('studio-notes').textContent = Musique.grilleVide() ? 'Remettre les notes' : 'Effacer les notes';
    suivreTete();
});

$('studio-lecture').addEventListener('click', Musique.basculer);
$('studio-notes').addEventListener('click', Musique.effacerOuRemettre);
$('studio-tempo').addEventListener('input', (e) => Musique.reglerTempo(Number(e.target.value)));

/* ---------- PARTAGER ---------- */

// Le bouton dit ce qui s'est passé, puis reprend son texte
function confirmer(bouton, texte) {
    const depart = (bouton.dataset.texte ??= bouton.textContent);
    bouton.textContent = texte;
    clearTimeout(bouton.minuterie);
    bouton.minuterie = setTimeout(() => { bouton.textContent = depart; }, 2500);
}
async function copier(bouton, texte, reussite) {
    try {
        await navigator.clipboard.writeText(texte);
        confirmer(bouton, reussite);
    } catch (erreur) {
        confirmer(bouton, 'Copie impossible');
    }
}

$('studio-lien').addEventListener('click', (e) => {
    copier(e.currentTarget, `${location.origin}${location.pathname}?morceau=${Musique.encoder()}#studio`, 'Lien copié');
});

if (Lecteur.partage) $('studio-intro').textContent = 'On vous a envoyé un morceau. Lancez la lecture, puis changez ce que vous voulez.';

/* =========================================
   CONTACT
========================================= */

$('copier-mail').addEventListener('click', (e) => copier(e.currentTarget, 'nhguillot@gmail.com', 'Copié'));

/* =========================================
   SUITE DE LA PAGE
   Sans barre de défilement, ce bouton dit qu'il reste quelque chose plus bas
========================================= */

function majSuite() {
    const reste = document.documentElement.scrollHeight - innerHeight - scrollY;
    $('suite').hidden = reste < 48;
}
$('suite').addEventListener('click', () => scrollBy({ top: innerHeight * 0.75 }));
addEventListener('scroll', majSuite, { passive: true });
addEventListener('resize', majSuite);
new ResizeObserver(majSuite).observe(document.body);

addEventListener('hashchange', () => {
    // « Aller au contenu » n'est pas une rubrique : le navigateur s'en occupe
    if (location.hash !== '#contenu') afficherVue(true);
});
afficherVue(false);
racine.classList.remove('attente');
