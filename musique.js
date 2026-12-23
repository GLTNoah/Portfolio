/* =========================================
   LA MUSIQUE
   Une boîte à rythmes et trois instruments, sans aucun fichier audio :
   chaque son est calculé par le navigateur avec Web Audio.
   Ici, le morceau, les sons et le tempo. Rien ne touche à la page.
========================================= */

const Musique = (() => {

const PAS = 16;          // une mesure : quatre temps, quatre pas par temps
const MESURES = 4;       // un accord par mesure, puis on recommence

const PISTES = [
    { id: 'grosse', nom: 'Grosse caisse', instrument: 'batterie' },
    { id: 'claire', nom: 'Caisse claire', instrument: 'batterie' },
    { id: 'charley', nom: 'Charleston', instrument: 'batterie' },
    { id: 'basse', nom: 'Basse', instrument: 'basse' },
    { id: 'clavier', nom: 'Clavier', instrument: 'clavier' },
    { id: 'guitare', nom: 'Guitare', instrument: 'guitare' },
];

/* =========================================
   LES QUATRE DISQUES
   Un x : la note est jouée. Un point : silence.
   Les notes sont des numéros MIDI : 60 est le do du milieu, 61 le do dièse.
========================================= */

const DISQUES = [
    {
        nom: 'Samedi soir', style: 'Disco', pochette: 'damier', tempo: 112, swing: 0.04,
        accords: [[57, 60, 64, 67], [57, 60, 62, 66], [55, 59, 62, 66], [52, 55, 59, 64]],
        basses: [33, 38, 31, 36],
        gamme: [57, 60, 62, 64, 67, 69, 72, 74, 76, 79],
        phrase: [5, 4, 5, 3, 4, 2, 3, 1, 5, 4, 6, 5, 4, 3, 2, 1],
        sons: { caisse: 0.26, claire: 'nette', basse: 'ronde', clavier: 'cuivres', guitare: 0.45, echo: 0.12 },
        motif: {
            grosse: 'x...x...x...x...',
            claire: '....x.......x...',
            charley: 'x.x.x.x.x.x.x.x.',
            basse: 'x.x.x.xxx.x.x.x.',
            clavier: '...x..x....x..x.',
            guitare: 'x..x..x.x..x.x..',
        },
    },
    {
        nom: 'Dimanche matin', style: 'Hip-hop', pochette: 'vagues', tempo: 84, swing: 0.24,
        accords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
        basses: [41, 40, 38, 36],
        gamme: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81],
        phrase: [4, 4, 3, 2, 5, 4, 3, 2, 3, 2, 4, 3, 2, 1, 0, 2],
        sons: { caisse: 0.32, claire: 'douce', basse: 'ronde', clavier: 'piano', guitare: 0.3, echo: 0.2, craquement: 0.018 },
        motif: {
            grosse: 'x......x..x.....',
            claire: '....x.......x...',
            charley: 'x.x.x.x.x.x.x.x.',
            basse: 'x......x..x...x.',
            clavier: 'x.....x.........',
            guitare: '..x..x....x..x..',
        },
    },
    {
        nom: 'Route de nuit', style: 'Pop synthé', pochette: 'lune', tempo: 104, swing: 0,
        accords: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]],
        basses: [33, 41, 36, 31],
        gamme: [57, 60, 62, 64, 67, 69, 72, 74, 76, 79],
        phrase: [5, 6, 8, 6, 5, 6, 8, 9, 5, 6, 8, 6, 7, 6, 5, 4],
        sons: { caisse: 0.3, claire: 'nette', basse: 'synthe', clavier: 'nappe', guitare: 0.7, echo: 0.34 },
        motif: {
            grosse: 'x...x...x...x...',
            claire: '....x.......x...',
            charley: '..x...x...x...x.',
            basse: 'x.x.x.x.x.x.x.x.',
            clavier: 'x...............',
            guitare: 'x.x.x.x.x.x.xx.x',
        },
    },
    {
        nom: 'Dernier métro', style: 'Rap', pochette: 'bandes', tempo: 140, swing: 0,
        accords: [[60, 63, 67], [56, 60, 63], [56, 60, 65], [55, 58, 62]],
        basses: [36, 32, 41, 31],
        gamme: [60, 63, 65, 67, 70, 72, 75, 77, 79, 82],
        phrase: [5, 5, 3, 4, 5, 3, 2, 1, 3, 5, 4, 3, 2, 1, 0, 1],
        sons: { caisse: 0.42, claire: 'mains', basse: 'grave', clavier: 'sombre', guitare: 0.35, echo: 0.3 },
        motif: {
            grosse: 'x.....x...x.....',
            claire: '........x.......',
            charley: 'x.x.x.x.x.x.xxx.',
            basse: 'x.....x...x.....',
            clavier: 'x...............',
            guitare: '..x...x..x..x...',
        },
    },
];

/* =========================================
   LE MORCEAU EN COURS
========================================= */

const morceau = { disque: 0, tempo: 112, pistes: {}, actives: new Set() };
const ecouteurs = [];
const prevenir = () => ecouteurs.forEach((f) => f());

const lireMotif = (texte) => [...texte].map((signe) => signe === 'x');

function charger(numero) {
    morceau.disque = numero;
    morceau.tempo = DISQUES[numero].tempo;
    remettreNotes();
}
// Les notes écrites sur le disque, pour toutes les pistes ou seulement certaines
function remettreNotes(pistes = PISTES) {
    pistes.forEach(({ id }) => { morceau.pistes[id] = lireMotif(DISQUES[morceau.disque].motif[id]); });
}
const toutActiver = () => PISTES.forEach(({ id }) => morceau.actives.add(id));
const aDesNotes = ({ id }) => morceau.pistes[id].some(Boolean);
const pistesDe = (nom) => PISTES.filter((p) => p.instrument === nom);

charger(0);
toutActiver();

/* ---------- Un morceau tient dans une courte adresse ----------
   0-112-1111-1010-... : le disque, le tempo, seize pas par piste, les pistes actives */

const FORME = /^[0-3]-\d{2,3}(-[0-9a-f]{4}){6}-[0-9a-f]{2}$/;
const enBits = (cases) => cases.reduce((somme, plein, i) => somme | (plein ? 1 << i : 0), 0);

function encoder() {
    const pas = PISTES.map(({ id }) => enBits(morceau.pistes[id]).toString(16).padStart(4, '0'));
    const actives = enBits(PISTES.map(({ id }) => morceau.actives.has(id))).toString(16).padStart(2, '0');
    return [morceau.disque, morceau.tempo, ...pas, actives].join('-');
}

// Ce code vient d'une adresse : n'importe qui peut l'écrire. On vérifie sa forme avant de s'en servir.
function decoder(code) {
    if (!FORME.test(code ?? '')) return false;
    const [disque, tempo, ...reste] = code.split('-');
    const actives = parseInt(reste.pop(), 16);
    morceau.disque = Number(disque);
    morceau.tempo = borner(Number(tempo));
    PISTES.forEach(({ id }, n) => {
        const bits = parseInt(reste[n], 16);
        morceau.pistes[id] = Array.from({ length: PAS }, (_, i) => Boolean(bits & (1 << i)));
        if (actives & (1 << n)) morceau.actives.add(id);
        else morceau.actives.delete(id);
    });
    if (!morceau.actives.size) toutActiver();
    return true;
}
const borner = (tempo) => Math.min(170, Math.max(60, Math.round(tempo) || 100));

/* =========================================
   LES SONS
   Chaque fonction joue une note à l'instant t, dans la sortie donnée.
========================================= */

const hertz = (note) => 440 * 2 ** ((note - 69) / 12);

// Le volume monte vite, puis retombe
function enveloppe(ctx, t, force, duree, attaque = 0.003) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(force, t + attaque);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attaque + duree);
    return gain;
}

function onde(ctx, type, frequence, t, fin, justesse = 0) {
    const source = ctx.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(frequence, t);
    source.detune.value = justesse;
    source.start(t);
    source.stop(fin);
    return source;
}

function filtre(ctx, type, frequence, q = 0.7) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequence;
    f.Q.value = q;
    return f;
}

// Du souffle : la matière des cymbales et de la caisse claire
const souffles = new Map();
function souffle(ctx, t, duree) {
    if (!souffles.has(ctx.sampleRate)) {
        const tampon = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), donnees = tampon.getChannelData(0);
        for (let i = 0; i < donnees.length; i++) donnees[i] = Math.random() * 2 - 1;
        souffles.set(ctx.sampleRate, tampon);
    }
    const source = ctx.createBufferSource();
    source.buffer = souffles.get(ctx.sampleRate);
    source.start(t, Math.random() * 0.5, duree + 0.05);
    return source;
}

function grosse(ctx, sortie, t, { caisse }) {
    const corps = onde(ctx, 'sine', 155, t, t + caisse + 0.1);
    corps.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    corps.connect(enveloppe(ctx, t, 1, caisse)).connect(sortie);
    souffle(ctx, t, 0.01).connect(filtre(ctx, 'bandpass', 2600)).connect(enveloppe(ctx, t, 0.25, 0.012, 0.001)).connect(sortie);
}

function claire(ctx, sortie, t, { claire: genre }) {
    if (genre === 'mains') {
        // Des mains : trois claquements presque ensemble
        [0, 0.011, 0.023].forEach((retard, n) => souffle(ctx, t + retard, 0.2).connect(filtre(ctx, 'bandpass', 1500, 0.9)).connect(enveloppe(ctx, t + retard, 1.4, n === 2 ? 0.2 : 0.012, 0.001)).connect(sortie));
        return;
    }
    const douce = genre === 'douce';
    const peau = onde(ctx, 'triangle', douce ? 180 : 215, t, t + 0.2);
    peau.frequency.exponentialRampToValueAtTime(douce ? 120 : 150, t + 0.08);
    peau.connect(enveloppe(ctx, t, 0.55, 0.11)).connect(sortie);
    souffle(ctx, t, 0.2).connect(filtre(ctx, 'bandpass', douce ? 1500 : 2700, 0.6)).connect(enveloppe(ctx, t, douce ? 0.5 : 0.62, douce ? 0.13 : 0.17, 0.001)).connect(sortie);
}

function charley(ctx, sortie, t, sons, pas) {
    // Ouvert sur le contretemps, fermé ailleurs
    const ouvert = pas % 4 === 2;
    souffle(ctx, t, 0.2).connect(filtre(ctx, 'highpass', 7600)).connect(enveloppe(ctx, t, ouvert ? 0.8 : 0.55, ouvert ? 0.11 : 0.035, 0.001)).connect(sortie);
}

const saturation = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4));

function basse(ctx, sortie, t, { basse: genre }, note, longueur) {
    const f = hertz(note);
    if (genre === 'grave') {
        // Une basse de rap : un son pur, long, légèrement écrasé
        const son = onde(ctx, 'sine', f * 1.6, t, t + 0.95), chaleur = ctx.createWaveShaper();
        son.frequency.exponentialRampToValueAtTime(f, t + 0.04);
        chaleur.curve = saturation;
        son.connect(enveloppe(ctx, t, 0.95, 0.85, 0.004)).connect(chaleur).connect(sortie);
        return;
    }
    const synthe = genre === 'synthe', duree = Math.min(longueur * 1.7, 0.42);
    const passe = filtre(ctx, 'lowpass', 900, synthe ? 4 : 1.5);
    passe.frequency.setValueAtTime(synthe ? 1400 : 820, t);
    passe.frequency.exponentialRampToValueAtTime(synthe ? 260 : 210, t + duree);
    const sortieNote = enveloppe(ctx, t, synthe ? 0.6 : 0.85, duree, 0.006);
    onde(ctx, synthe ? 'sawtooth' : 'triangle', f, t, t + duree + 0.1).connect(passe);
    onde(ctx, synthe ? 'square' : 'sawtooth', f, t, t + duree + 0.1, 5).connect(passe);
    passe.connect(sortieNote).connect(sortie);
}

const CLAVIERS = {
    piano:   { ondes: [['sine', 1, 0], ['sine', 2, 4], ['triangle', 1, -4]], force: 0.10, duree: 1.3, attaque: 0.006, clair: [2400, 800] },
    cuivres: { ondes: [['sawtooth', 1, -7], ['sawtooth', 1, 7]], force: 0.17, duree: 0.22, attaque: 0.012, clair: [3000, 800] },
    nappe:   { ondes: [['sawtooth', 1, -10], ['sawtooth', 1, 10]], force: 0.16, duree: 2.1, attaque: 0.08, clair: [1700, 700] },
    perles:  { ondes: [['triangle', 1, 0], ['sine', 2, 3]], force: 0.24, duree: 0.34, attaque: 0.004, clair: [4200, 1500] },
    sombre:  { ondes: [['triangle', 1, -6], ['sawtooth', 0.5, 6]], force: 0.15, duree: 1.4, attaque: 0.03, clair: [1000, 380] },
};
function clavier(ctx, sortie, t, { clavier: genre }, notes) {
    const { ondes, force, duree, attaque, clair } = CLAVIERS[genre];
    const passe = filtre(ctx, 'lowpass', clair[0]);
    passe.frequency.setValueAtTime(clair[0], t);
    passe.frequency.exponentialRampToValueAtTime(clair[1], t + duree);
    notes.forEach((note, n) => {
        const depart = t + n * 0.006;                       // les doigts n'arrivent jamais tous ensemble
        ondes.forEach(([type, rapport, justesse]) => onde(ctx, type, hertz(note) * rapport, depart, depart + duree + attaque + 0.05, justesse).connect(passe));
    });
    passe.connect(enveloppe(ctx, t, force, duree, attaque)).connect(sortie);
}

/* Une corde pincée (algorithme de Karplus et Strong) : un court souffle tourne en rond
   dans une petite mémoire, un peu adouci à chaque tour. On entend une corde. */
const cordes = new Map();
function corde(ctx, note, brillance) {
    const cle = `${ctx.sampleRate} ${note} ${brillance}`;
    if (!cordes.has(cle)) {
        const f = hertz(note), taille = Math.floor(ctx.sampleRate / f);
        const tampon = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 1.1), ctx.sampleRate), d = tampon.getChannelData(0);
        for (let i = 0, doux = 0; i < taille; i++) d[i] = doux += (Math.random() * 2 - 1 - doux) * brillance;
        for (let i = taille; i < d.length; i++) d[i] = (d[i - taille] + (d[i - taille - 1] ?? 0)) * 0.4975;
        const pic = d.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
        for (let i = 0; i < d.length; i++) d[i] *= (1 - i / d.length) / pic;
        cordes.set(cle, { tampon, vitesse: f / (ctx.sampleRate / (taille + 0.5)) });
    }
    return cordes.get(cle);
}
function guitare(ctx, sortie, t, { guitare: brillance }, note) {
    const { tampon, vitesse } = corde(ctx, note, brillance), source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = tampon;
    source.playbackRate.value = vitesse;
    gain.gain.value = 0.9;
    source.connect(gain).connect(sortie);
    source.start(t);
}

// Un tom : la grosse caisse en plus aigu et plus court
function tom(ctx, sortie, t, frequence) {
    const corps = onde(ctx, 'sine', frequence * 1.7, t, t + 0.4);
    corps.frequency.exponentialRampToValueAtTime(frequence, t + 0.06);
    corps.connect(enveloppe(ctx, t, 0.9, 0.28)).connect(sortie);
}

/* =========================================
   LA TABLE DE MIXAGE
   Un volume par piste, un écho, puis un compresseur qui évite la saturation
========================================= */

const NIVEAUX = { grosse: 0.6, claire: 0.8, charley: 0.4, basse: 0.4, clavier: 0.75, guitare: 0.32 };
const EN_DIRECT = { batterie: 0.58, basse: 0.32, clavier: 0.62, guitare: 0.44 };       // ce que joue le personnage
const COTES = { grosse: 0, claire: 0.06, charley: 0.28, basse: 0, clavier: -0.26, guitare: 0.32 };

function construireTable(ctx) {
    const compresseur = ctx.createDynamicsCompressor(), sortie = ctx.createGain();
    compresseur.threshold.value = -14;
    compresseur.ratio.value = 3;
    compresseur.release.value = 0.16;
    sortie.gain.value = 0.85;
    compresseur.connect(sortie);

    const echo = ctx.createDelay(1), retour = ctx.createGain(), entreeEcho = ctx.createGain();
    retour.gain.value = 0.32;
    entreeEcho.connect(echo).connect(filtre(ctx, 'lowpass', 2600)).connect(retour);
    retour.connect(echo);
    retour.connect(compresseur);

    const pistes = {};
    PISTES.forEach(({ id }) => {
        const gain = ctx.createGain(), cote = ctx.createStereoPanner();
        gain.gain.value = NIVEAUX[id];
        cote.pan.value = COTES[id];
        gain.connect(cote).connect(compresseur);
        if (id === 'guitare' || id === 'clavier') gain.connect(entreeEcho);
        pistes[id] = gain;
    });
    const direct = {};
    Object.entries(EN_DIRECT).forEach(([nom, force]) => {
        direct[nom] = ctx.createGain();
        direct[nom].gain.value = force;
        direct[nom].connect(compresseur);
        if (nom === 'guitare' || nom === 'clavier') direct[nom].connect(entreeEcho);
    });
    const regler = () => {
        const { sons } = DISQUES[morceau.disque];
        echo.delayTime.value = 45 / morceau.tempo;          // trois pas plus tard
        entreeEcho.gain.value = sons.echo;
    };
    regler();
    return { pistes, direct, sortie, regler };
}

/* ---------- UN PAS ---------- */

const dureePas = () => 15 / morceau.tempo;

// La note de basse change selon le temps : la fondamentale, son octave, puis la quinte pour relancer
const noteBasse = (disque, pas, mesure) => disque.basses[mesure] + (pas >= 14 ? 7 : pas % 4 === 2 && disque.sons.basse !== 'grave' ? 12 : 0);

const VOIX = {
    grosse: (ctx, sortie, t, d) => grosse(ctx, sortie, t, d.sons),
    claire: (ctx, sortie, t, d) => claire(ctx, sortie, t, d.sons),
    charley: (ctx, sortie, t, d, pas) => charley(ctx, sortie, t, d.sons, pas),
    basse: (ctx, sortie, t, d, pas, mesure) => basse(ctx, sortie, t, d.sons, noteBasse(d, pas, mesure), dureePas()),
    clavier: (ctx, sortie, t, d, pas, mesure) => clavier(ctx, sortie, t, d.sons, d.accords[mesure]),
    // Les gammes ont cinq notes qui vont avec tous les accords du disque : aucune case ne sonne faux
    guitare: (ctx, sortie, t, d, pas, mesure) => guitare(ctx, sortie, t, d.sons, d.gamme[Math.max(0, d.phrase[pas] - (mesure === 3 ? 1 : 0))]),
};

/* ---------- LE JEU DU PERSONNAGE ----------
   Quand il est à un instrument, il ajoute sa partie par-dessus la musique. Quand il s'en va, elle s'arrête.
   Tout est tiré des accords et de la gamme du disque : cela va avec n'importe quel morceau. */

const auDessus = (note, bas) => bas + (((note - bas) % 12) + 12) % 12;        // la même note, dans l'octave voulue
const SOLO = [
    ['x..x..x...x.x...', [7, 8, 9, 8, 7]],
    ['..x.x..x..x.....', [6, 7, 5, 6]],
    ['x..x..x..xx.x.x.', [7, 8, 9, 8, 7, 6, 7]],
    ['x.......x..x....', [5, 4, 5]],
];
const rang = (motif, pas) => [...motif.slice(0, pas)].filter((signe) => signe === 'x').length;
const JEU = {
    batterie(ctx, table, t, d, pas, mesure) {
        if (pas === 0 && mesure === 0) souffle(ctx, t, 0.9).connect(filtre(ctx, 'highpass', 5200)).connect(enveloppe(ctx, t, 0.42, 0.85, 0.002)).connect(table.direct.batterie);
        // Un roulement pour finir la dernière mesure
        if (mesure === 3 && pas >= 10) { tom(ctx, table.direct.batterie, t, [210, 210, 165, 165, 125, 95][pas - 10]); return true; }
        if ('..x....x.x....x.'[pas] !== 'x') return pas === 0 && mesure === 0;
        const leger = ctx.createGain();
        leger.gain.value = 0.55;
        leger.connect(table.direct.batterie);
        claire(ctx, leger, t, { claire: 'douce' });
        return true;
    },
    basse(ctx, table, t, d, pas, mesure) {
        const motif = '...x..x....x..xx';
        if (motif[pas] !== 'x') return false;
        const accord = d.accords[mesure];
        basse(ctx, table.direct.basse, t, { basse: 'synthe' }, auDessus(accord[(rang(motif, pas) + 1) % accord.length], 43), dureePas());
        return true;
    },
    clavier(ctx, table, t, d, pas, mesure) {
        const motif = 'x.xx.xx.x.xx.xx.';
        if (motif[pas] !== 'x') return false;
        const accord = d.accords[mesure], n = rang(motif, pas);
        clavier(ctx, table.direct.clavier, t, { clavier: 'perles' }, [accord[n % accord.length] + (n >= accord.length ? 24 : 12)]);
        return true;
    },
    guitare(ctx, table, t, d, pas, mesure) {
        const [motif, degres] = SOLO[mesure];
        if (motif[pas] !== 'x') return false;
        guitare(ctx, table.direct.guitare, t, { guitare: 0.8 }, d.gamme[degres[rang(motif, pas)]]);
        return true;
    },
};

let enDirect = null;            // l'instrument tenu par le personnage

function jouerPas(ctx, table, pas, mesure, t) {
    const disque = DISQUES[morceau.disque];
    const instant = t + (pas % 2 ? disque.swing * dureePas() : 0);
    PISTES.forEach(({ id }) => {
        if (morceau.actives.has(id) && morceau.pistes[id][pas]) VOIX[id](ctx, table.pistes[id], instant, disque, pas, mesure);
    });
    return enDirect && instrumentActif(enDirect) ? JEU[enDirect](ctx, table, instant, disque, pas, mesure) : false;
}

/* =========================================
   LA LECTURE
   Les minuteurs de JavaScript sont imprécis. On prépare donc les notes un peu à l'avance,
   à l'heure de la carte son, qui est exacte.
========================================= */

let ctx = null, table = null, volume = null, analyse = null, niveau = 0.7;
let minuterie = null, pas = 0, mesure = 0, prochain = 0, craquement = null;
const attente = [];                       // les pas préparés, pour que l'image suive le son
const etat = { pas: -1, mesure: 0, coups: {} };

function ouvrir() {
    if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        table = construireTable(ctx);
        volume = ctx.createGain();
        analyse = ctx.createAnalyser();
        analyse.fftSize = 64;
        analyse.smoothingTimeConstant = 0.72;
        table.sortie.connect(analyse);
        table.sortie.connect(volume).connect(ctx.destination);
        reglerVolume(niveau);
    }
    ctx.resume();
}

function preparer() {
    // Un onglet caché n'est réveillé qu'une fois par seconde : on prend plus d'avance
    const horizon = ctx.currentTime + (document.hidden ? 1.6 : 0.12);
    while (prochain < horizon) {
        const direct = jouerPas(ctx, table, pas, mesure, prochain);
        attente.push({ pas, mesure, direct, t: prochain });
        if (attente.length > 64) attente.shift();          // personne ne regarde : on oublie les plus vieux
        prochain += dureePas();
        pas = (pas + 1) % PAS;
        if (!pas) mesure = (mesure + 1) % MESURES;
    }
}

function lancer() {
    if (minuterie) return;
    ouvrir();
    if (!morceau.actives.size) toutActiver();
    pas = 0;
    mesure = 0;
    prochain = ctx.currentTime + 0.06;
    table.sortie.gain.cancelScheduledValues(0);
    table.sortie.gain.setValueAtTime(0.85, ctx.currentTime);
    minuterie = setInterval(preparer, 30);
    preparer();
    craquer();
    prevenir();
}

function arreter() {
    if (!minuterie) return;
    clearInterval(minuterie);
    minuterie = null;
    attente.length = 0;
    etat.pas = -1;
    table.sortie.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    craquer();
    prevenir();
}

// Le craquement du vinyle, pour les disques qui en ont un
function craquer() {
    craquement?.stop();
    craquement = null;
    const force = DISQUES[morceau.disque].sons.craquement;
    if (!minuterie || !force) return;
    craquement = ctx.createBufferSource();
    craquement.buffer = poussiere(ctx);
    craquement.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = force;
    craquement.connect(gain).connect(table.sortie);
    craquement.start();
}
function poussiere(ctx) {
    const tampon = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = tampon.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.16;
    for (let n = 0; n < 34; n++) {
        const debut = Math.floor(Math.random() * (d.length - 300)), force = 0.4 + Math.random() * 0.6;
        for (let i = 0; i < 90; i++) d[debut + i] += (Math.random() * 2 - 1) * force * (1 - i / 90) ** 3;
    }
    return tampon;
}

function reglerVolume(valeur) {
    niveau = Math.min(1, Math.max(0, valeur));
    if (volume) volume.gain.setTargetAtTime(niveau * niveau, ctx.currentTime, 0.02);
}

/* ---------- Ce que l'image doit savoir ---------- */

// Fait avancer l'état affiché jusqu'au pas que l'on entend maintenant
function suivre() {
    if (!minuterie) return etat;
    const entendu = ctx.currentTime - (ctx.outputLatency || 0);
    while (attente.length && attente[0].t <= entendu) {
        const arrive = attente.shift();
        etat.pas = arrive.pas;
        etat.mesure = arrive.mesure;
        PISTES.forEach(({ id }) => { if (morceau.actives.has(id) && morceau.pistes[id][arrive.pas]) etat.coups[id] = arrive.t; });
        if (arrive.direct) etat.coups.direct = arrive.t;
    }
    return etat;
}
// Force d'un coup, de 1 (à l'instant) à 0 (passé)
function eclat(piste, duree = 0.18) {
    if (!minuterie || etat.coups[piste] === undefined) return 0;
    return Math.max(0, 1 - (ctx.currentTime - (ctx.outputLatency || 0) - etat.coups[piste]) / duree);
}
const mesures = new Uint8Array(32);
function niveaux(nombre) {
    if (!minuterie) return Array(nombre).fill(0);
    analyse.getByteFrequencyData(mesures);
    return Array.from({ length: nombre }, (_, i) => mesures[1 + Math.round(i * 14 / nombre)] / 255);
}

/* =========================================
   LES COMMANDES
========================================= */

const enCours = () => minuterie !== null;
const instrumentActif = (nom) => pistesDe(nom).some(({ id }) => morceau.actives.has(id));
// Est-ce qu'on l'entend ? Une piste active mais sans notes ne fait aucun bruit
const instrumentEntendu = (nom) => enCours() && instrumentActif(nom)
    && (enDirect === nom || pistesDe(nom).some((p) => morceau.actives.has(p.id) && aDesNotes(p)));

/* Le personnage prend un instrument.
   La musique joue : il la rejoint, sans rien couper ni relancer. Tout est arrêté : il commence seul.
   Si ses notes ont été effacées, il reprend celles du disque : un instrument choisi joue toujours. */
function jouerEnDirect(nom) {
    const pistes = pistesDe(nom);
    enDirect = nom;
    if (!enCours()) morceau.actives.clear();
    pistes.forEach(({ id }) => morceau.actives.add(id));
    if (!pistes.some(aDesNotes)) remettreNotes(pistes);
    if (enCours()) prevenir();
    else lancer();
}
function finirDirect() { enDirect = null; }

function basculerPiste(id) {
    if (morceau.actives.has(id)) morceau.actives.delete(id);
    else morceau.actives.add(id);
    if (!morceau.actives.size) arreter();
    prevenir();
}

function basculerPas(id, n) {
    const plein = (morceau.pistes[id][n] = !morceau.pistes[id][n]);
    if (plein) morceau.actives.add(id);
    // À l'arrêt, on fait entendre la note que l'on vient de poser
    if (plein && !enCours()) {
        ouvrir();
        table.sortie.gain.cancelScheduledValues(0);
        table.sortie.gain.setValueAtTime(0.85, ctx.currentTime);
        VOIX[id](ctx, table.pistes[id], ctx.currentTime + 0.02, DISQUES[morceau.disque], n, 0);
    }
    prevenir();
}

function choisirDisque(numero) {
    charger(numero);
    table?.regler();
    craquer();
    prevenir();
}

function reglerTempo(tempo) {
    morceau.tempo = borner(tempo);
    table?.regler();
    prevenir();
}

// Une grille vide pour composer soi-même, ou le retour aux notes du disque
const grilleVide = () => !PISTES.some(aDesNotes);
function effacerOuRemettre() {
    if (grilleVide()) {
        remettreNotes();
        toutActiver();
    } else {
        PISTES.forEach(({ id }) => morceau.pistes[id].fill(false));
        finirDirect();
    }
    prevenir();
}

return {
    PAS, PISTES, DISQUES,
    morceau,
    disque: () => DISQUES[morceau.disque],
    enCours, lancer, arreter,
    basculer: () => (enCours() ? arreter() : lancer()),
    reveiller: ouvrir, jouerEnDirect, finirDirect, basculerPiste, basculerPas, instrumentEntendu,
    choisirDisque, reglerTempo, reglerVolume, toutActiver, grilleVide, effacerOuRemettre,
    volume: () => niveau,
    encoder, decoder,
    suivre, eclat, niveaux,
    quandChange: (f) => { ecouteurs.push(f); f(); },
};
})();
