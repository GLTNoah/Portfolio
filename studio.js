/* =========================================
   LE STUDIO
   Un clic sur un instrument : le personnage y va, puis ajoute son jeu à la musique en cours.
   Quand les quatre instruments jouent, la platine se débloque et il peut changer de vinyle.
   Le décor vient de decor.js, le personnage de personnage.js, le son de musique.js.
========================================= */

const Studio = (() => {

const { W, D, OX, OY, P } = Decor;

/* =========================================
   CE QUI SE CLIQUE
   boite : la place prise, pour savoir où l'on clique. place : où se met le personnage.
========================================= */

const OBJETS = [
    { id: 'batterie', nom: 'La batterie', article: 'la batterie', vers: "Il s'installe à la batterie.", joue: 'à la batterie', boite: [54, 46, 0, 42, 28, 30], place: [76, 48], haut: 7, couleur: '#ff8a5c' },
    { id: 'basse', nom: 'La basse', article: 'la basse', vers: 'Il va chercher la basse.', joue: 'à la basse', boite: [13, 91, 0, 17, 16, 30], place: [42, 101], couleur: '#ffc24a' },
    { id: 'clavier', nom: 'Le clavier', article: 'le clavier', vers: "Il s'installe au clavier.", joue: 'au clavier', boite: [104, 40, 0, 32, 12, 20], place: [126, 58], dos: true, couleur: '#ffe9b0' },
    { id: 'guitare', nom: 'La guitare', article: 'la guitare', vers: 'Il va chercher la guitare.', joue: 'à la guitare', boite: [124, 84, 0, 15, 14, 28], place: [112, 98], couleur: '#7fe0d4' },
    { id: 'platine', nom: 'La platine', disque: true, boite: [18, 2, 0, 36, 16, 26], place: [51, 26], dos: true },
    { id: 'bacs', nom: 'Les bacs à vinyles', disque: true, boite: [118, 3, 0, 28, 14, 24], place: [131, 26], dos: true },
];
OBJETS.forEach((o) => {
    const [x, y, z, w, d, h] = o.boite;
    const coins = [];
    [x, x + w].forEach((cx) => [y, y + d].forEach((cy) => [z, z + h].forEach((cz) => coins.push(P(cx, cy, cz)))));
    const xs = coins.map((p) => p[0]), ys = coins.map((p) => p[1]);
    o.zone = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
});
const INSTRUMENTS = OBJETS.filter((o) => !o.disque);

/* =========================================
   RECHERCHE DE CHEMIN (A*)
========================================= */

const MARGE = 4;   // la moitié de la largeur du personnage
const OBSTACLES = Decor.meubles.filter((m) => !m.siege).map((m) => m.sol);
const CASE = 2, NX = Math.ceil(W / CASE), NY = Math.ceil(D / CASE);

function libre(x, y) {
    if (x < 5 || y < 5 || x > W - 3 || y > D - 3) return false;
    return !OBSTACLES.some(([ox, oy, ow, od]) => x > ox - MARGE && x < ox + ow + MARGE && y > oy - MARGE && y < oy + od + MARGE);
}

// Case libre la plus proche (si la destination tombe dans un meuble)
function plusProcheLibre(x, y) {
    for (let r = 0; r < 40; r += 1) for (let a = 0; a < 16; a++) {
        const ax = x + Math.cos(a * Math.PI / 8) * r, ay = y + Math.sin(a * Math.PI / 8) * r;
        if (libre(ax, ay)) return { x: ax, y: ay };
    }
    return { x, y };
}
// A* sur une grille de 2 unités, déplacements en 8 directions
function chemin(depart, arrivee) {
    const cle = (i, j) => j * NX + i;
    const si = Math.round(depart.x / CASE), sj = Math.round(depart.y / CASE);
    const ai = Math.round(arrivee.x / CASE), aj = Math.round(arrivee.y / CASE);
    const g = new Map([[cle(si, sj), 0]]), parent = new Map(), ouverts = [[0, si, sj]], fermes = new Set();
    const h = (i, j) => Math.hypot(i - ai, j - aj);
    while (ouverts.length) {
        ouverts.sort((a, b) => a[0] - b[0]);
        const [, i, j] = ouverts.shift();
        const k = cle(i, j);
        if (fermes.has(k)) continue;
        fermes.add(k);
        if (i === ai && j === aj) {
            const pts = [arrivee];
            let c2 = parent.get(k);
            while (c2 !== undefined && c2 !== cle(si, sj)) { pts.unshift({ x: (c2 % NX) * CASE, y: Math.floor(c2 / NX) * CASE }); c2 = parent.get(c2); }
            // Simplifie : on saute les points intermédiaires quand la ligne droite est libre
            const lisse = [];
            let courant = depart;
            for (let n = 0; n < pts.length; n++) {
                const suivant = pts[n + 1];
                if (!suivant || !ligneLibre(courant, suivant)) { lisse.push(pts[n]); courant = pts[n]; }
            }
            return lisse;
        }
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
            if (!di && !dj) continue;
            const ni = i + di, nj = j + dj;
            if (ni < 0 || nj < 0 || ni >= NX || nj >= NY || fermes.has(cle(ni, nj))) continue;
            if (!libre(ni * CASE, nj * CASE) && !(ni === ai && nj === aj)) continue;
            const ng = g.get(k) + Math.hypot(di, dj);
            if (ng < (g.get(cle(ni, nj)) ?? Infinity)) {
                g.set(cle(ni, nj), ng); parent.set(cle(ni, nj), k);
                ouverts.push([ng + h(ni, nj), ni, nj]);
            }
        }
    }
    return [arrivee];
}
function ligneLibre(a, b) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
    for (let k = 1; k < n; k++) if (!libre(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n)) return false;
    return true;
}

/* =========================================
   LE PERSONNAGE
========================================= */

const perso = { x: 104, y: 104, etapes: [], etat: 'repos', objet: null, regard: -1, dos: false, arrivee: null, vinyle: null, mission: null };
const sansAnimation = matchMedia('(prefers-reduced-motion: reduce)'), tactile = matchMedia('(pointer: coarse)');

function marcherVers(point, arrivee = null) {
    const cible = libre(point.x, point.y) ? point : plusProcheLibre(point.x, point.y);
    perso.etapes = chemin({ x: perso.x, y: perso.y }, cible);
    perso.etat = 'marche';
    perso.objet = null;
    perso.arrivee = arrivee;
    perso.vinyle = null;            // le disque qu'il porte, s'il va en changer
    perso.mission = null;
    Musique.finirDirect();
}

function avancer(dt) {
    if (!perso.etapes.length) return;
    let pas = sansAnimation.matches ? Infinity : 64 * dt;
    while (perso.etapes.length && pas > 0) {
        const etape = perso.etapes[0];
        const dx = etape.x - perso.x, dy = etape.y - perso.y, distance = Math.hypot(dx, dy);
        // À l'écran, x - y va vers la droite et x + y vers le bas
        if (Math.abs(dx - dy) > 0.5) perso.regard = dx - dy > 0 ? 1 : -1;
        if (Math.abs(dx + dy) > 0.5) perso.dos = dx + dy < 0;
        if (distance <= pas) {
            perso.x = etape.x;
            perso.y = etape.y;
            perso.etapes.shift();
            pas -= distance;
        } else {
            perso.x += dx / distance * pas;
            perso.y += dy / distance * pas;
            pas = 0;
        }
    }
    if (perso.etapes.length) return;
    const suite = perso.arrivee;
    perso.arrivee = null;
    perso.etat = 'repos';
    if (suite) suite();
}

/* =========================================
   CLICS
========================================= */

// Rien ne change au moment du clic : tout se passe quand le personnage arrive
function toucher(o) {
    Musique.reveiller();                        // le navigateur n'autorise le son qu'après un clic
    if (o.disque) return changerDeVinyle(o);
    if (perso.objet === o) return Musique.jouerEnDirect(o.id);
    message(o.vers, 6000);
    allerA(o, () => {
        messageJusqua = 0;
        Musique.jouerEnDirect(o.id);
    });
}
function allerA(o, suite) {
    marcherVers({ x: o.place[0], y: o.place[1] }, () => {
        perso.objet = o;
        perso.dos = Boolean(o.dos);
        perso.regard = o.dos ? 1 : -1;
        suite();
    });
}

/* ---------- CHANGER DE VINYLE ----------
   La platine est bloquée tant que les quatre instruments ne jouent pas.
   Ensuite il choisit un vinyle dans les bacs, le porte jusqu'à la platine et le pose. */

const PLATINE = OBJETS.find((o) => o.id === 'platine'), BACS = OBJETS.find((o) => o.id === 'bacs');
const jouent = () => INSTRUMENTS.filter((o) => Musique.instrumentEntendu(o.id));
const groupeComplet = () => jouent().length === INSTRUMENTS.length;
const suivant = () => (Musique.morceau.disque + 1) % Musique.DISQUES.length;

function changerDeVinyle(o) {
    if (!groupeComplet()) {
        const absents = INSTRUMENTS.filter((i) => !Musique.instrumentEntendu(i.id));
        message(absents.length === INSTRUMENTS.length ? 'Faites jouer les quatre instruments pour débloquer la platine.' : `Il manque ${liste(absents.map((i) => i.article))} pour débloquer la platine.`, 4000);
        cadenas = { objet: o, jusqua: performance.now() + 2500 };
        return;
    }
    if (perso.mission) return;                  // il est déjà en route
    const numero = suivant(), mission = {};
    // Un clic ailleurs annule la suite : il ne pose que le vinyle de la mission en cours
    const siEncore = (suite) => () => { if (perso.mission === mission) suite(); };
    const poser = siEncore(() => {
        perso.mission = null;
        Musique.choisirDisque(numero);
        const { nom, style, tempo } = Musique.disque();
        message(`Nouveau disque : ${nom}. ${style}, ${tempo} battements par minute.`, 5000);
        feter();
    });
    const porter = siEncore(() => {
        message(`Il va poser « ${Musique.DISQUES[numero].nom} » sur la platine.`, 6000);
        allerA(PLATINE, () => {
            perso.vinyle = null;
            envoler({ de: mains(), vers: PLATEAU, duree: 420, vinyle: numero, fin: poser });
        });
        perso.vinyle = numero;
        perso.mission = mission;
    });
    message('Il choisit un vinyle dans les bacs.', 6000);
    allerA(BACS, () => envoler({ de: SORTIE_BAC, vers: mains(), duree: 400, vinyle: numero, fin: porter }));
    perso.mission = mission;
}

/* =========================================
   DESSIN
========================================= */

const DECALAGE = 22;   // marge vide à gauche du décor, coupée à l'affichage
const ecran = document.getElementById('ecran-studio');
const ctx = ecran.getContext('2d');
const info = document.getElementById('studio-info');
let survol = null, messageJusqua = 0;

function message(texte, duree) {
    info.textContent = texte;
    messageJusqua = performance.now() + duree;
}

const liste = (mots) => (mots.length > 1 ? `${mots.slice(0, -1).join(', ')} et ${mots.at(-1)}` : mots[0]);
const phrase = (texte) => texte[0].toUpperCase() + texte.slice(1);
function dire(t) {
    if (t < messageJusqua) return;
    const groupe = jouent(), complet = groupe.length === INSTRUMENTS.length;
    let texte = `${tactile.matches ? 'Touchez' : 'Cliquez sur'} un instrument, le personnage va en jouer.`;
    if (survol?.disque) texte = complet ? `${survol.nom} : changer de vinyle` : `Platine bloquée : ${groupe.length} instrument${groupe.length > 1 ? 's' : ''} sur 4`;
    else if (survol) texte = `${survol.nom} : en jouer`;
    else if (complet) texte = `Tout le groupe joue « ${Musique.disque().nom} »${perso.objet?.joue ? `, et il improvise ${perso.objet.joue}` : ''}.`;
    else if (groupe.length) texte = `${phrase(liste(groupe.map((o) => o.article)))} ${groupe.length > 1 ? 'jouent' : 'joue'}. Ajoutez un autre instrument.`;
    if (info.textContent !== texte) info.textContent = texte;
}

const pixel = (point, couleur, l = 1, h = 1) => { ctx.fillStyle = couleur; ctx.fillRect(Math.round(point[0]), Math.round(point[1]), l, h); };

function choisirPose(t, pas) {
    if (perso.etat === 'marche') return `${perso.dos ? 'dos' : 'face'}-pas${Math.floor(t / 100) % 4}`;
    const o = perso.objet, temps = pas < 0 ? 0 : Math.floor(pas / 2) % 2;
    const anime = pas >= 0 && !sansAnimation.matches;
    if (o?.disque) return `clavier${anime ? temps : 0}`;
    if (o && Musique.instrumentEntendu(o.id)) return `${o.id}${anime ? temps : 0}`;
    if (perso.dos) return 'dos';
    if (anime) return `ecoute${Math.floor(pas / 4) % 2}`;
    return !sansAnimation.matches && t % 3600 < 140 ? 'cligne' : 'face';
}

// Ce qu'il tient en main n'est plus sur son support
const enMain = () => (perso.etat !== 'marche' && perso.objet && Musique.instrumentEntendu(perso.objet.id) ? perso.objet.id : null);

/* ---------- Ce qui bouge avec la musique ---------- */

const notes = [], dernierCoup = {};
const poserNote = (x, y, t, couleur) => notes.push({ x: x - 8 + ((notes.length * 5 + Math.floor(t / 90)) % 17), y, t, couleur });
const TETES = { batterie: P(75, 60, 34), basse: P(28, 99, 36), clavier: P(120, 46, 24), guitare: P(132, 96, 32) };

function lancerNotes(t, coups) {
    if (sansAnimation.matches) return;
    Musique.PISTES.forEach(({ id, instrument }) => {
        if (coups[id] === undefined || coups[id] === dernierCoup[id]) return;
        dernierCoup[id] = coups[id];
        if (id === 'charley' || notes.length > 26) return;
        poserNote(...TETES[instrument], t, INSTRUMENTS.find((o) => o.id === instrument).couleur);
    });
    // Celles du personnage partent de sa tête
    if (coups.direct !== undefined && coups.direct !== dernierCoup.direct) {
        dernierCoup.direct = coups.direct;
        const [x, y] = P(perso.x, perso.y);
        poserNote(x, y - 36, t, '#ffffff');
    }
}
function dessinerNotes(t) {
    for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i], age = (t - n.t) / 1300;
        if (age >= 1) { notes.splice(i, 1); continue; }
        if (age < 0) continue;
        const x = Math.round(n.x + Math.sin(age * 7 + n.x) * 2), y = Math.round(n.y - age * 26);
        ctx.globalAlpha = Math.min(1, (1 - age) * 1.8);
        // Une croche : une tête, une hampe, un crochet
        pixel([x, y + 4], n.couleur, 2, 2);
        pixel([x + 2, y], n.couleur, 1, 5);
        pixel([x + 3, y + 1], n.couleur);
        ctx.globalAlpha = 1;
    }
}

/* ---------- Le groupe est au complet, le vinyle change ---------- */

const PLATEAU = P(41.6, 10, 17.6);              // le centre du disque sur la platine
const SORTIE_BAC = P(132, 10, 29);              // là où le prochain vinyle sort des bacs
const ETIQUETTES = ['#e8452e', '#35a79c', '#f2b33d', '#b05a8c'];        // une couleur par disque
const enVol = [], ondes = [];
let cadenas = null, debloquee = false;
const mains = () => { const [x, y] = P(perso.x, perso.y); return [x, y - 41]; };

// Quelque chose part d'un point, passe au-dessus de la pièce et arrive à un autre
function envoler({ fin, ...vol }) {
    if (sansAnimation.matches) return fin?.();
    enVol.push({ t: performance.now(), retard: 0, fin, ...vol });
}
function feter() {
    if (sansAnimation.matches) return;
    const t = performance.now();
    ondes.push(t, t + 170, t + 340);
    INSTRUMENTS.forEach(({ couleur }, i) => [0, 1].forEach((n) => notes.push({ x: PLATEAU[0] - 16 + i * 9 + n * 4, y: PLATEAU[1] - 2 - n * 5, t: t + n * 180 + i * 60, couleur })));
}

// Au moment où le quatrième instrument démarre, chacun envoie une note vers la platine
function surveillerGroupe() {
    const complet = groupeComplet();
    if (complet && !debloquee) {
        if (!perso.mission) message('Le groupe est au complet : la platine est débloquée.', 5000);
        INSTRUMENTS.forEach((o, i) => envoler({ de: TETES[o.id], vers: PLATEAU, duree: 850, retard: i * 110, couleur: o.couleur, fin: i === INSTRUMENTS.length - 1 ? feter : null }));
    }
    debloquee = complet;
}

function dessinerVinyle([cx, cy], numero, t) {
    const x0 = Math.round(cx), y0 = Math.round(cy), tour = t / 260;
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
        const r = Math.hypot(x, y);
        if (r > 5.4) continue;
        const reflet = Math.abs(Math.sin(Math.atan2(y, x) - tour)) < 0.3;
        pixel([x0 + x, y0 + y], r < 0.6 ? '#fff6dc' : r < 2.3 ? ETIQUETTES[numero] : r > 4.6 ? '#080506' : reflet ? '#8a7a78' : '#241b1e');
    }
}

function dessinerVols(t) {
    for (let i = enVol.length - 1; i >= 0; i--) {
        const v = enVol[i], age = (t - v.t - v.retard) / v.duree;
        if (age < 0) continue;
        if (age >= 1) { enVol.splice(i, 1); v.fin?.(); continue; }
        const haut = Math.min(v.de[1], v.vers[1]) - 26;
        const place = (a) => [0, 1].map((k) => (1 - a) ** 2 * v.de[k] + 2 * a * (1 - a) * (k ? haut : (v.de[0] + v.vers[0]) / 2) + a * a * v.vers[k]);
        if (v.vinyle !== undefined) { dessinerVinyle(place(age), v.vinyle, t); continue; }
        // Une note et sa traînée
        for (let k = 6; k > 0; k--) if (age - k * 0.035 > 0) { ctx.globalAlpha = 0.75 - k * 0.1; pixel(place(age - k * 0.035), v.couleur, 2, 2); }
        ctx.globalAlpha = 1;
        const [x, y] = place(age).map(Math.round);
        pixel([x - 2, y], '#ffffff', 3, 3);
        pixel([x, y - 6], v.couleur, 1, 7);
        pixel([x + 1, y - 6], v.couleur, 3, 2);
    }
    // Des cercles posés à plat, qui s'élargissent autour du plateau
    for (let i = ondes.length - 1; i >= 0; i--) {
        const age = (t - ondes[i]) / 700;
        if (age >= 1) { ondes.splice(i, 1); continue; }
        if (age < 0) continue;
        ctx.globalAlpha = 1 - age;
        for (let a = 0; a < 44; a++) { const s = a * Math.PI / 22, r = 8 + age * 22; pixel([PLATEAU[0] + Math.cos(s) * r, PLATEAU[1] + Math.sin(s) * r / 2], a % 2 ? '#ffbe55' : '#fff0c8'); }
        ctx.globalAlpha = 1;
    }
}

// Platine débloquée : le prochain vinyle sort des bacs et attend qu'on le choisisse
function prochainVinyle(t) {
    if (perso.vinyle !== null) return dessinerVinyle(mains(), perso.vinyle, sansAnimation.matches ? 0 : t);
    if (!debloquee || enVol.length) return;
    const souffle = sansAnimation.matches ? 0 : Math.sin(t / 420), [x, y] = SORTIE_BAC, centre = [x, y + souffle * 1.6];
    const halo = ctx.createRadialGradient(...centre, 3, ...centre, 15);
    halo.addColorStop(0, `rgba(255, 200, 100, ${0.6 + souffle * 0.15})`);
    halo.addColorStop(1, 'rgba(255, 200, 100, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(Math.round(x) - 15, Math.round(y) - 17, 30, 34);
    dessinerVinyle(centre, suivant(), sansAnimation.matches ? 0 : t);
}

// Bloquée : un cadenas, et quatre voyants qui s'allument avec les instruments
const CADENAS = ['..###..', '.#...#.', '.#...#.', '#######', '#ooooo#', '#oo#oo#', '#ooooo#', '#######'];
function dessinerCadenas(t) {
    const montre = t < (cadenas?.jusqua ?? 0) ? cadenas.objet : survol?.disque ? survol : null;
    if (!montre || debloquee) return false;
    const refus = cadenas && !sansAnimation.matches ? Math.max(0, cadenas.jusqua - 2000 - t) : 0;       // il secoue la tête au clic
    const x = Math.round((montre.zone.x0 + montre.zone.x1) / 2 - 3 + Math.sin(refus / 26) * (refus ? 2 : 0)), y = Math.round(montre.zone.y0) - 9;
    ctx.fillStyle = 'rgba(15, 9, 8, 0.82)';
    ctx.fillRect(x - 3, y - 2, 13, 16);
    CADENAS.forEach((ligne, j) => [...ligne].forEach((signe, i) => { if (signe !== '.') pixel([x + i, y + j], signe === '#' ? '#ffbe55' : '#b06a24'); }));
    INSTRUMENTS.forEach((o, i) => pixel([x - 2 + i * 3, y + 10], Musique.instrumentEntendu(o.id) ? o.couleur : '#54443e', 2, 2));
    return true;
}

const NEON = P(64, 0, 34);
function lumieres(t) {
    if (!Musique.enCours()) return;
    // Les haut-parleurs et la grosse caisse poussent, les cymbales brillent, les touches s'enfoncent
    const { eclat } = Musique;
    ctx.globalAlpha = eclat('grosse') * 0.9;
    [P(24.3, 79.5, 6.4), P(109.5, 12.3, 6.4)].forEach(([x, y]) => { pixel([x - 1, y - 2], '#ffb070', 3, 5); });
    if (enMain() !== 'batterie' || perso.objet) { const [x, y] = P(75, 68.6, 9.4); pixel([x - 1, y - 2], '#fff0c8', 3, 4); }
    ctx.globalAlpha = eclat('charley', 0.12);
    [[-4, 0], [0, -2], [3, 1]].forEach(([dx, dy]) => { const [x, y] = P(55, 60, 18.4); pixel([x + dx, y + dy], '#fffbe0', 2, 1); });
    ctx.globalAlpha = eclat('claire', 0.14);
    pixel([P(61, 67, 13)[0] - 3, P(61, 67, 13)[1] - 1], '#ffffff', 6, 2);
    ctx.globalAlpha = eclat('clavier', 0.5);
    [2, 5, 7, 10].forEach((k) => pixel(P(106 + k * 2, 49.4, 17.2), '#ff9a58', 2, 1));
    ctx.globalAlpha = eclat('basse', 0.3) * 0.8;
    pixel([P(23.2, 99, 7)[0] - 2, P(23.2, 99, 7)[1] - 2], '#ffd98a', 3, 4);
    ctx.globalAlpha = eclat('guitare', 0.3) * 0.8;
    pixel(P(136, 93.2, 6), '#ffd98a', 2, 3);
    // Le néon respire avec le son
    const force = Musique.niveaux(4).reduce((a, b) => a + b, 0) / 4;
    ctx.globalAlpha = Math.min(0.5, force * 0.6);
    const halo = ctx.createRadialGradient(...NEON, 2, ...NEON, 30);
    halo.addColorStop(0, 'rgba(255, 110, 170, 0.8)');
    halo.addColorStop(1, 'rgba(255, 110, 170, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(NEON[0] - 30, NEON[1] - 30, 60, 60);
    ctx.globalAlpha = 1;
}

// Deux reflets font le tour du disque quand il tourne
let angle = 0.8;
function platine() {
    if (Musique.enCours() && !sansAnimation.matches) angle += 0.09;
    ctx.fillStyle = 'rgba(255, 236, 206, 0.6)';
    for (const a of [angle, angle + Math.PI]) for (const q of [2.8, 3.8, 4.8]) ctx.fillRect(...P(41.6 + Math.cos(a) * q, 10 + Math.sin(a) * q, 17.7).map(Math.round), 1, 1);
}

function fleche(t) {
    if (dessinerCadenas(t) || !survol) return;
    const x = Math.round((survol.zone.x0 + survol.zone.x1) / 2);
    const y = Math.round(survol.zone.y0) - 5 - (Math.floor(t / 300) % 2);
    [['#050403', 3, -1, 4], ['#ffbe55', 2, -1, 3]].forEach(([couleur, demi, dy, lignes]) => {
        ctx.fillStyle = couleur;
        for (let k = 0; k < lignes && demi - k >= 0; k++) ctx.fillRect(x - demi + k, y + dy + k, (demi - k) * 2 + 1, 1);
    });
}

function dessiner(t) {
    const { pas, coups } = Musique.suivre();
    ctx.setTransform(1, 0, 0, 1, -DECALAGE, 0);
    ctx.clearRect(0, 0, 320, 192);
    ctx.drawImage(Decor.fond, 0, 0);

    const main = enMain();
    const meubles = Decor.meubles.filter((m) => !m.tenu || m.tenu !== main);
    // Un meuble passe derrière le personnage si celui-ci est plus près de nous
    const derriere = ({ sol: [x, y, w, d] }) => perso.x > x + w || perso.y > y + d;
    meubles.filter(derriere).forEach((m) => ctx.drawImage(m.calque, 0, 0));
    platine();
    const [sx, sy] = P(perso.x, perso.y).map(Math.round);
    // De face il est dessiné tourné vers la gauche, de dos vers la droite
    // À la batterie, son siège est plus haut
    Personnage.dessiner(ctx, sx, sy - (perso.objet?.haut ?? 0), choisirPose(t, pas), perso.dos ? perso.regard < 0 : perso.regard > 0);
    meubles.filter((m) => !derriere(m)).forEach((m) => ctx.drawImage(m.calque, 0, 0));

    ctx.drawImage(Decor.lumiere, 0, 0);
    lumieres(t);
    if (pas >= 0) lancerNotes(t, coups);
    dessinerNotes(t);
    dessinerVols(t);
    prochainVinyle(t);
    fleche(t);
}

// On ne dessine que si la pièce est à l'écran, et trente fois par seconde au plus
let visible = false, prochaine = 0, avant = 0;
function boucler(t) {
    if (!visible) return;
    if (t >= prochaine) {
        prochaine = t + 32;
        avancer(Math.min(0.2, (t - avant) / 1000));
        avant = t;
        surveillerGroupe();
        dire(t);
        dessiner(t);
    }
    requestAnimationFrame(boucler);
}
new IntersectionObserver(([entree]) => {
    const etait = visible;
    visible = entree.isIntersecting;
    if (visible && !etait) { avant = performance.now(); requestAnimationFrame(boucler); }
}).observe(ecran);

/* =========================================
   SOURIS
========================================= */

function versScene(e) {
    // La pièce garde ses proportions : il peut rester une marge autour, dans le canvas
    const r = ecran.getBoundingClientRect();
    const echelle = Math.min(r.width / ecran.width, r.height / ecran.height);
    const margeX = (r.width - ecran.width * echelle) / 2, margeY = (r.height - ecran.height * echelle) / 2;
    return [(e.clientX - r.left - margeX) / echelle + DECALAGE, (e.clientY - r.top - margeY) / echelle];
}

// Point de l'écran -> position au sol (l'inverse de la projection)
function versSol([x, y]) {
    const a = x - OX, b = (y - OY) * 2;
    const sx = (a + b) / 2, sy = (b - a) / 2;
    return sx < 5 || sy < 5 || sx > W - 3 || sy > D - 3 ? null : { x: sx, y: sy };
}

const profondeur = ({ boite: [x, y, , w, d] }) => x + w + y + d;
function objetSous([x, y]) {
    return OBJETS.filter(({ zone: z }) => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1)
        .sort((a, b) => profondeur(b) - profondeur(a))[0] ?? null;
}

ecran.addEventListener('pointermove', (e) => {
    survol = e.pointerType === 'touch' ? null : objetSous(versScene(e));
    ecran.style.cursor = survol ? 'pointer' : '';
});
ecran.addEventListener('pointerleave', () => { survol = null; });
ecran.addEventListener('click', (e) => {
    const point = versScene(e), o = objetSous(point), sol = versSol(point);
    if (o) toucher(o);
    else if (sol) {
        messageJusqua = 0;
        marcherVers(sol);
    }
});

return { message };
})();
