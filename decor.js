/* =========================================
   LE DÉCOR
   Un studio chez un disquaire, dessiné pixel par pixel : aucune image.
   Chaque meuble a son calque, pour que le personnage passe devant ou derrière.
========================================= */

const Decor = (() => {

const W = 150, D = 120, H = 50;     // taille de la pièce
const OX = 150, OY = 56;            // position du coin du fond à l'écran

// La fausse 3D : une position dans la pièce devient un point de l'écran
const P = (x, y, z = 0) => [OX + (x - y), OY + (x + y) / 2 - z];

/* =========================================
   OUTILS DE DESSIN
========================================= */

function nouveauCalque() {
    const calque = document.createElement('canvas');
    calque.width = 320;
    calque.height = 192;
    return calque;
}

let c = null;   // le calque sur lequel on dessine
function dessinerSur(calque, dessin) {
    c = calque.getContext('2d');
    dessin();
    return calque;
}
const px = (x, y, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), 1, 1); };

// Remplit une forme ligne par ligne : on cherche où ses côtés coupent la ligne,
// puis on peint d'un seul trait entre deux coupures.
function poly(points, col) {
    const pts = points.map((p) => P(...p));
    const ys = pts.map((p) => p[1]);
    c.fillStyle = col;
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
        const milieu = y + 0.5, coupures = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const [xi, yi] = pts[i], [xj, yj] = pts[j];
            if ((yi > milieu) !== (yj > milieu)) coupures.push((xj - xi) * (milieu - yi) / (yj - yi) + xi);
        }
        coupures.sort((a, b) => a - b);
        for (let k = 0; k + 1 < coupures.length; k += 2) {
            const debut = Math.ceil(coupures[k] - 0.5), fin = Math.ceil(coupures[k + 1] - 0.5);
            if (fin > debut) c.fillRect(debut, y, fin - debut, 1);
        }
    }
}
const murD = (x, z, w, h, col) => poly([[x, 0, z], [x + w, 0, z], [x + w, 0, z + h], [x, 0, z + h]], col);   // mur droit (y = 0)
const murG = (y, z, d, h, col) => poly([[0, y, z], [0, y + d, z], [0, y + d, z + h], [0, y, z + h]], col);   // mur gauche (x = 0)
const sol = (x, y, w, d, col) => poly([[x, y], [x + w, y], [x + w, y + d], [x, y + d]], col);

function boite(x, y, z, w, d, h, [dessus, gauche, droite], contour = '#050403') {
    poly([[x - 1, y + d + 1, z - 1], [x + w + 1, y + d + 1, z - 1], [x + w + 1, y - 1, z - 1], [x + w + 1, y - 1, z + h + 1], [x - 1, y - 1, z + h + 1], [x - 1, y + d + 1, z + h + 1]], contour);
    poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], gauche);
    poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], droite);
    poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], dessus);
    poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + 1, z + h], [x, y + 1, z + h]], 'rgba(255,255,255,0.08)');
}
const aPlat = (x, y, z, w, d, col) => poly([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], col);   // un rectangle posé à la hauteur z
const ombreSol = (x, y, w, d) => sol(x + 2, y + 2, w + 3, d + 3, 'rgba(0,0,0,0.45)');

// Faces visibles d'un meuble : faceY regarde vers la gauche, faceX vers la droite
const faceY = (y, x, z, w, h, col) => poly([[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]], col);
const faceX = (x, y, z, d, h, col) => poly([[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]], col);

function trait(a, b, col) {
    const [x0, y0] = P(...a), [x1, y1] = P(...b);
    const pas = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1));
    for (let k = 0; k <= pas; k++) px(x0 + (x1 - x0) * k / pas, y0 + (y1 - y0) * k / pas, col);
}

// Tranche des murs, coupés pour laisser voir la pièce
function aretes(clair, sombre) {
    poly([[-4, -4, H], [0, -4, H], [0, D, H], [-4, D, H]], clair);
    poly([[-4, -4, H], [W, -4, H], [W, 0, H], [-4, 0, H]], clair);
    poly([[-4, D, 0], [0, D, 0], [0, D, H], [-4, D, H]], sombre);
    poly([[W, -4, 0], [W, 0, 0], [W, 0, H], [W, -4, H]], sombre);
}

// Un cercle posé à plat (sol, platine) ou plaqué contre un meuble, face à la pièce
const rond = (point3d, r, col) => poly(Array.from({ length: 28 }, (_, k) => point3d(Math.cos(k * Math.PI / 14) * r, Math.sin(k * Math.PI / 14) * r)), col);
const rondPose = (x, y, z, r, col) => rond((a, b) => [x + a, y + b, z], r, col);
const rondDroit = (x, y, z, r, col) => rond((a, b) => [x, y + a, z + b], r, col);

/* =========================================
   LES POCHETTES
   Un motif donne la couleur de chaque point : u va de gauche à droite, v de bas en haut (de 0 à 1)
========================================= */

const ROUGE = '#c23b26', ORANGE = '#e8702a', JAUNE = '#f2b33d', CANARD = '#2f8a86', CREME = '#f1dcae', PRUNE = '#7a2f52', NUIT = '#27476b', NOIR = '#2a1a18';
const BANDES = [ROUGE, ORANGE, JAUNE, CANARD];
const TRANCHES = [ROUGE, ORANGE, JAUNE, CANARD, CREME, NUIT, PRUNE, '#3a2a26', '#9a5a2c'];

const MOTIFS = {
    rayons: (u, v) => { const d = Math.hypot(u - 0.5, v - 0.36), a = Math.atan2(v - 0.36, u - 0.5) + Math.PI; return d < 0.17 ? CREME : [ROUGE, ORANGE, JAUNE][Math.floor(a / Math.PI * 9) % 3]; },
    cible: (u, v) => [ROUGE, CREME, NOIR, JAUNE, CANARD, CREME, NOIR][Math.floor(Math.hypot(u - 0.54, v - 0.5) * 9.5) % 7],
    route: (u, v) => (v < 0.42 - Math.abs(u - 0.32) * 0.9 || v < 0.3 - Math.abs(u - 0.8) * 0.8 ? NOIR : Math.hypot(u - 0.62, v - 0.6) < 0.2 ? CREME : v > 0.72 ? JAUNE : v > 0.36 ? ORANGE : ROUGE),
    chevrons: (u, v) => [JAUNE, NOIR, ORANGE, CREME, ROUGE][Math.floor(v * 5 + Math.abs((u * 2) % 1 - 0.5) * 2 + 5) % 5],
    vagues: (u, v) => [NUIT, CREME, CANARD, JAUNE, ROUGE][Math.floor(v * 6 + Math.sin(u * 7) * 0.7 + 5) % 5],
    lune: (u, v) => (v < 0.22 ? CANARD : Math.hypot(u - 0.5, v - 0.58) > 0.28 ? NUIT : Math.hypot(u - 0.62, v - 0.66) > 0.24 ? CREME : JAUNE),
    damier: (u, v) => ((Math.floor(u * 5) + Math.floor(v * 5)) % 2 ? ORANGE : NOIR),
    bandes: (u, v) => [CREME, ROUGE, ORANGE, JAUNE, CANARD, NOIR, NOIR][Math.max(0, Math.min(6, Math.floor((u - v) * 7 + 3)))],
};
function pochette(face, a, z, taille, motif) {
    face(a - 0.8, z - 0.8, taille + 1.6, taille + 1.6, '#2a1712');
    for (let i = 0; i < taille; i++) for (let j = 0; j < taille; j++) {
        face(a + i, z + j, Math.min(1, taille - i), Math.min(1, taille - j), MOTIFS[motif]((i + 0.5) / taille, (j + 0.5) / taille));
    }
}

// Des disques rangés debout : on ne voit que les tranches
function tranches(face, debut, fin, z, hauteur, depart) {
    for (let a = debut, n = depart; a < fin; n++) {
        const l = [1, 1, 2, 1, 1, 1][(n * 5) % 6];
        face(a, z, Math.min(l, fin - a), hauteur - ((n * 7) % 5 === 0 ? 1 : 0), TRANCHES[(n * 4 + depart) % TRANCHES.length]);
        a += l;
    }
}

/* =========================================
   LES INSTRUMENTS
========================================= */

// Un fût debout : tom, caisse claire
function fut(x, y, z, r, hauteur, [clair, moyen, sombre], peau = '#f7ecd4') {
    for (let k = -1; k <= hauteur + 1; k++) rondPose(x, y, z + k, r + 1, '#050403');
    for (let k = 0; k <= hauteur; k++) rondPose(x, y, z + k, r, sombre);
    for (let k = 0; k <= hauteur; k++) rondPose(x - r * 0.16, y + r * 0.16, z + k, r * 0.8, moyen);
    for (let k = 0; k <= hauteur; k++) rondPose(x - r * 0.3, y + r * 0.3, z + k, r * 0.56, clair);
    rondPose(x, y, z + hauteur, r, '#c8c0b0');
    rondPose(x, y, z + hauteur, r - 0.8, peau);
}

// Un pied fin et sa cymbale
function cymbale(x, y, z, r) {
    for (const d of [0, 1]) trait([x + d, y, 0], [x + d, y, z], d ? '#5a5054' : '#b8b0a8');
    rondPose(x, y, z - 0.6, r + 1, '#050403');
    rondPose(x, y, z, r, '#d89a2c');
    rondPose(x - 0.6, y + 0.4, z, r * 0.7, '#f5cb62');
    rondPose(x, y, z, r * 0.4, '#c88a24');
    rondPose(x, y, z + 0.6, r * 0.18, '#fff2c0');
}

// La grosse caisse est couchée : on empile des cercles, du fond vers nous
function grosseCaisse(x, y, z, r, profondeur) {
    const cercle = (yy, rayon, col) => rond((a, b) => [x + a, yy, z + b], rayon, col);
    for (let k = -1; k <= profondeur + 1; k++) cercle(y + k, r + 1, '#050403');
    for (let k = 0; k <= profondeur; k++) cercle(y + k, r, k % 5 === 2 ? '#8e2a1a' : '#a83220');
    for (let k = 0; k <= profondeur; k++) poly([[x - 2, y + k, z + r - 0.6], [x + 3, y + k, z + r - 0.8], [x + 3, y + k + 1, z + r - 0.8], [x - 2, y + k + 1, z + r - 0.6]], '#e0583c');
    const avant = y + profondeur;
    cercle(avant, r, '#d8a848');
    cercle(avant + 0.1, r - 1, '#f7ecd4');
    cercle(avant + 0.2, r * 0.52, NOIR);
    cercle(avant + 0.3, r * 0.36, '#4a3a3e');
    cercle(avant + 0.4, r * 0.28, ORANGE);
    cercle(avant + 0.5, r * 0.08, '#fff6e0');
}

// Une guitare debout : "point" place un point de la caisse (largeur, hauteur) dans la pièce
function guitareDebout(point, [corps, ombre, plaque], manche, tete) {
    const bloc = (a, b, l, h, col) => poly([point(a, b), point(a + l, b), point(a + l, b + h), point(a, b + h)], col);
    const galbe = (d, col) => {
        rond((a, b) => point(a, 4.6 + b), 4.6 + d, col);
        rond((a, b) => point(a, 10 + b), 3.6 + d, col);
        bloc(-2.6 - d, 5, 5.2 + d * 2, 6, col);
    };
    galbe(1.1, '#050403');
    bloc(-1.7, 10, 3.4, manche + 2, '#050403');
    bloc(-2.4, 10 + manche, 4.8, tete + 1.2, '#050403');
    galbe(0, ombre);
    rond((a, b) => point(a - 0.7, 5 + b), 3.9, corps);
    rond((a, b) => point(a - 0.5, 10.2 + b), 2.9, corps);
    rond((a, b) => point(a + 0.4, 6.4 + b), 2.2, plaque);
    bloc(-0.8, 6, 1.6, manche + 4, '#6e3e1e');
    for (let k = 12; k < 10 + manche; k += 3) bloc(-0.8, k, 1.6, 0.8, '#d8c8a0');
    bloc(-1.5, 10 + manche, 3, tete, ombre);
    bloc(-1.5, 11 + manche, 0.8, 0.9, '#f4f0e6');
    bloc(0.7, 12.4 + manche, 0.8, 0.9, '#f4f0e6');
}

function ampli(x, y, w, d, h, versX) {
    ombreSol(x, y, w, d);
    boite(x, y, 0, w, d, h, ['#4a4044', '#2e272a', '#221c1f']);
    const face = versX ? (a, z, l, hh, col) => faceX(x + w + 0.1, y + a, z, l, hh, col) : (a, z, l, hh, col) => faceY(y + d + 0.1, x + a, z, l, hh, col);
    const large = versX ? d : w;
    face(1, 1, large - 2, h - 5, '#b8935a');
    for (let k = 1.6; k < large - 1.4; k += 2) face(k, 1, 0.9, h - 5, '#8f6c3c');
    face(1, h - 3.4, large - 2, 2.4, '#d8c8a0');
    for (let k = 2; k < large - 3; k += 2) face(k, h - 2.8, 1, 1, '#3a2a26');
    face(large - 2.4, h - 2.8, 1, 1, '#e8452e');
}

function enceinte(x, y, versX) {
    ombreSol(x, y, 9, 9);
    boite(x, y, 0, 9, 9, 22, ['#b87440', '#8a5028', '#633618']);
    if (versX) faceX(x + 9.1, y + 0.8, 1, 7.4, 20, '#1d1416');
    else faceY(y + 9.1, x + 0.8, 1, 7.4, 20, '#1d1416');
    const cercle = (z, r, col, d) => (versX ? rondDroit(x + 9.2 + d, y + 4.5, z, r, col) : rond((a, b) => [x + 4.5 + a, y + 9.2 + d, z + b], r, col));
    cercle(6.4, 3.4, '#5a4c50', 0); cercle(6.4, 2.6, '#0e0a0c', 0.1); cercle(6.4, 1.1, ORANGE, 0.2);
    cercle(13.4, 2.5, '#5a4c50', 0); cercle(13.4, 1.7, '#0e0a0c', 0.1); cercle(13.4, 0.8, JAUNE, 0.2);
    cercle(18.2, 1.3, '#c8c0b0', 0);
}

/* =========================================
   LA PIÈCE
========================================= */

const decor = { fond: null, meubles: [], lumiere: nouveauCalque() };

// "tenu" : l'instrument disparaît de son support quand le personnage le prend en main
const meuble = (sol, dessin, tenu = null) => decor.meubles.push({ sol, tenu, siege: tenu === 'siege', calque: dessinerSur(nouveauCalque(), dessin) });

decor.fond = dessinerSur(nouveauCalque(), () => {
    // Moquette canard à motif de ronds
    sol(0, 0, W, D, '#1f6665');
    for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) {
        rondPose(i * 15 + 7.5, j * 15 + 7.5, 0, 6.4, '#277573');
        rondPose(i * 15 + 7.5, j * 15 + 7.5, 0, 4, '#1b5a5a');
        rondPose(i * 15 + 7.5, j * 15 + 7.5, 0, 1.8, '#2f8683');
    }

    // Murs crème, soubassement en bois, quatre bandes de couleur qui font le tour
    murG(0, 0, D, H, '#cfae76');
    murD(0, 0, W, H, '#ecd3a0');
    murG(0, 0, D, 13, '#6e3e1e');
    murD(0, 0, W, 13, '#8a5028');
    for (let k = 0; k < D; k += 8) murG(k, 0, 0.8, 13, '#532d14');
    for (let k = 0; k < W; k += 8) murD(k, 0, 0.8, 13, '#6e3e1e');
    murG(0, 13, D, 1.2, '#a8683a');
    murD(0, 13, W, 1.2, '#c98a52');
    ['#a02f1e', '#c25a1f', '#cc9430', '#266f6c'].forEach((col, k) => murG(0, 18 + k * 3, D, 3, col));
    BANDES.forEach((col, k) => murD(0, 18 + k * 3, W, 3, col));

    // Vitrine sur la rue, au soleil couchant, avec un disque peint sur la vitre
    murG(72, 14, 42, 31, '#3a1f12');
    murG(74, 16, 38, 27, '#f0a050');
    murG(74, 16, 38, 19, '#e07848');
    murG(74, 16, 38, 11, '#a8506a');
    for (let k = 0, y = 74; y < 112; k++) { const l = Math.min([6, 4, 7, 5][k % 4], 112 - y); murG(y, 16, l, [7, 11, 6, 9, 13][k % 5], k % 2 ? '#3f2a4a' : '#523458'); for (let z = 18; z < 24; z += 3) if ((k + z) % 3) murG(y + 1.4, z, 1.2, 1.4, '#ffd884'); y += l; }
    rondDroit(0.1, 93, 31, 9.4, '#fff1cf');
    rondDroit(0.1, 93, 31, 8.4, '#2a1a1c');
    rondDroit(0.1, 93, 31, 6, '#3c282a');
    rondDroit(0.1, 93, 31, 5.2, '#2a1a1c');
    rondDroit(0.1, 93, 31, 3.2, '#f2b33d');
    rondDroit(0.1, 93, 31, 0.8, '#2a1a1c');
    for (let y = 72; y < 114; y += 6) murG(y, 41, 6, 5, (y / 6) % 2 ? '#c23b26' : '#fff1cf');
    [78, 92, 104].forEach((y) => poly([[3, y], [3, y + 8], [34, y + 13], [34, y + 5]], 'rgba(255, 190, 110, 0.20)'));
    // Affiche
    pochette(murG, 6, 28, 15, 'rayons');

    // Pochettes au mur
    [[4, 'cible'], [18, 'route'], [32, 'chevrons']].forEach(([x, motif]) => pochette(murD, x, 33, 11, motif));
    [[110, 'vagues'], [124, 'lune'], [138, 'damier']].forEach(([x, motif]) => pochette(murD, x, 32, 10.5, motif));

    // Néon : une note de musique
    murD(55, 21, 20, 25, '#2a1712');
    murD(56, 22, 18, 23, '#1d1014');
    [[60, 26, 4, 3], [68, 28, 4, 3], [63, 27, 1.4, 14], [71, 29, 1.4, 14], [63, 39, 9.4, 3]].forEach(([x, z, l, h]) => { murD(x - 1, z - 1, l + 2, h + 2, 'rgba(255, 90, 150, 0.35)'); murD(x, z, l, h, '#ff9ec6'); });
    [[60.6, 26.8, 2.6, 1.2], [68.6, 28.8, 2.6, 1.2], [63.4, 40, 8.4, 1]].forEach((q) => murD(...q, '#fff0f6'));

    // Porte vitrée
    murD(80, 0, 22, 37, '#3a1f12');
    murD(81.5, 0, 19, 35.5, '#c23b26');
    murD(84, 13, 14, 19, '#ffe2a4');
    murD(84, 13, 14, 7, '#f4c078');
    murD(85.5, 22, 11, 6, '#2a1712');
    [86.5, 89, 91.5, 94].forEach((x) => murD(x, 23.6, 1.6, 2.8, '#7cf0a8'));
    murD(84, 3, 14, 7, '#9c2c1c');
    murD(98, 15, 1.6, 3, '#ffd45e');
    aretes('#4a2814', '#34190c');

    // Tapis en forme de vinyle
    rondPose(75, 63, 0, 36, '#0e0a0c');
    [[35, '#1f181b'], [32.4, '#141012'], [30, '#231b1e'], [27.6, '#141012'], [25, '#231b1e'], [22.6, '#141012'], [20, '#231b1e'], [18, '#141012']].forEach(([r, col]) => rondPose(75, 63, 0, r, col));
    [-0.45, 2.69].forEach((t) => [[0, 0.34], [0.1, 0.24]].forEach(([a, b]) => poly([[75 + Math.cos(t + a) * 16, 63 + Math.sin(t + a) * 16], [75 + Math.cos(t + a) * 34.5, 63 + Math.sin(t + a) * 34.5], [75 + Math.cos(t + b) * 34.5, 63 + Math.sin(t + b) * 34.5], [75 + Math.cos(t + b) * 16, 63 + Math.sin(t + b) * 16]], 'rgba(255, 240, 220, 0.10)')));
    rondPose(75, 63, 0, 14.5, '#e8702a');
    rondPose(75, 63, 0, 13, '#f2b33d');

    // Les câbles courent jusqu'aux amplis
    [[[104, 52], [98, 60], [97, 74], [104, 88], [122, 92]], [[27, 106], [38, 110], [52, 104], [56, 92]]].forEach((points) => points.slice(1).forEach((b, i) => trait(points[i], b, '#120c0a')));

    // Les plinthes dépassent un peu de la pièce : on efface
    c.clearRect(305, 0, 15, 192);
    c.clearRect(0, 0, 26, 192);
});

// L'étagère à disques, et le poste à cassettes dessus
meuble([2, 26, 11, 44], () => {
    ombreSol(2, 26, 12, 44);
    boite(2, 26, 0, 11, 44, 40, ['#b87440', '#8a5028', '#633618']);
    const face = (a, z, l, h, col) => faceX(13.2, a, z, l, h, col);
    [2, 15, 28].forEach((z, r) => [27.6, 41.8, 56].forEach((y, m) => {
        faceX(13.1, y, z, 12.8, 11, '#2a1510');
        if (r === 2 && m === 1) pochette(face, y + 1.4, z + 0.6, 9.8, 'bandes');
        else tranches(face, y + 0.4, y + 12.4, z, 9.8, r * 5 + m * 3 + 2);
    }));
    boite(4, 36, 40, 7, 22, 9, ['#4a4448', '#2e2a2e', '#1f1c20']);
    [41.6, 52.4].forEach((y) => { rondDroit(11.2, y, 44.4, 3.4, '#8c8488'); rondDroit(11.3, y, 44.4, 2.4, '#141012'); rondDroit(11.4, y, 44.4, 0.8, ORANGE); });
    faceX(11.2, 45.4, 42.4, 3.4, 3, CREME);
});

// Le comptoir : la platine, et un disque prêt à passer
meuble([18, 2, 36, 16], () => {
    ombreSol(18, 2, 36, 16);
    boite(18, 2, 0, 36, 16, 14, ['#c98a52', '#8a5028', '#633618']);
    BANDES.forEach((col, k) => { faceY(18.2, 18, 2.4 + k * 2.2, 36, 2.2, col); });
    ['#8e2a1a', '#ac5118', '#b48026', '#1f625f'].forEach((col, k) => faceX(54.2, 2, 2.4 + k * 2.2, 16, 2.2, col));
    // Une pile de pochettes
    [[CANARD, '#e8dcb8', '#1f625f'], [JAUNE, '#e8dcb8', '#b48026'], [PRUNE, '#e8dcb8', '#54203a']].forEach((tons, k) => boite(20 + (k % 2), 4.4, 14 + k * 1.4, 10, 10, 1.4, tons));
    rondPose(25.6, 9.4, 18.3, 3.4, JAUNE);
    rondPose(25.6, 9.4, 18.3, 1.6, ROUGE);
    // La platine
    boite(34, 3.4, 14, 18, 13, 3.4, ['#9a5a2c', '#6e3e1e', '#532d14']);
    aPlat(35, 4.2, 17.5, 16, 11.4, '#2e2724');
    [[6, '#7a6e6a'], [5.5, '#0e0a0c'], [4, '#352a2e'], [3.3, '#0e0a0c'], [2, '#e8452e'], [0.6, '#fff0d0']].forEach(([r, col]) => rondPose(41.6, 10, 17.6, r, col));
    trait([49.6, 5.6, 19.4], [46, 11.6, 19], '#f4f0e6');
    trait([49.6, 6.4, 19.4], [46, 12.4, 19], '#b8b0a4');
    boite(49, 5, 17.4, 1.6, 1.6, 2, ['#f4f0e6', '#c8c0b0', '#9a9284']);
});

// L'enceinte de droite est derrière les bacs : elle se dessine avant eux
meuble([105, 3, 9, 9], () => enceinte(105, 3, false));

// Deux bacs à vinyles
meuble([118, 3, 28, 14], () => {
    ombreSol(117, 2, 30, 16);
    [118, 132.4].forEach((x, m) => {
        boite(x, 3, 0, 13.6, 14, 12, ['#3a1f12', '#8a5028', '#633618']);
        for (let k = 0; k < 7; k++) {
            // Chaque disque : une tranche claire au-dessus, une face, un côté
            const col = TRANCHES[(k * 4 + m * 3) % 7], y = 3.6 + k * 1.75, haut = 9.4 - (k % 3 === 1 ? 1.2 : 0) - k * 0.3;
            faceY(y + 1.3, x + 1, 10, 11.6, haut, '#1d1010');
            faceX(x + 12.6, y, 10, 1.3, haut, col);
            aPlat(x + 1, y, 10 + haut, 11.6, 1.3, col);
            aPlat(x + 1, y, 10 + haut, 11.6, 0.6, 'rgba(255, 245, 220, 0.45)');
        }
        pochette((a, z, l, h, col) => faceY(16.2, a, z, l, h, col), x + 1.9, 12.4, 6.6, m ? 'rayons' : 'cible');
        faceY(17.2, x, 0, 13.6, 12, '#8a5028');
        faceY(17.3, x + 0.8, 1, 12, 10, '#a8683a');
        faceY(17.4, x + 3, 4, 7.6, 4, CREME);
        faceY(17.5, x + 4, 5.4, 5.6, 1, '#3a2a26');
    });
});

meuble([15, 75, 9, 9], () => enceinte(15, 75, true));

// La batterie, au milieu du tapis. Le tabouret est derrière.
meuble([72, 42, 8, 5.5], () => { ombreSol(72, 42, 8, 6); fut(76, 45, 5, 4.4, 3, ['#5a4c50', '#3a3034', '#241d20'], '#c23b26'); }, 'siege');
meuble([56, 52, 38, 22], () => {
    sol(58, 56, 38, 20, 'rgba(0, 0, 0, 0.35)');
    cymbale(88, 54, 25, 7);
    cymbale(61, 54, 26, 6);
    grosseCaisse(75, 56, 9.4, 9, 12);
    fut(70, 59, 20, 4.6, 5, ['#e0583c', '#c23b26', '#8e2a1a']);
    fut(80.6, 58, 20, 4.6, 5, ['#e0583c', '#c23b26', '#8e2a1a']);
    [[86, 66], [92, 66], [89, 71]].forEach(([x, y]) => trait([x, y, 0], [x, y, 5], '#b8b0a8'));
    fut(89, 67, 4, 5.6, 9, ['#e0583c', '#c23b26', '#8e2a1a']);
    [[59, 65], [63, 69]].forEach(([x, y]) => trait([x, y, 0], [x, y, 10], '#b8b0a8'));
    fut(61, 67, 10, 5, 3, ['#fffaf0', '#c8c0b4', '#8c8478']);
    cymbale(55, 60, 17, 5);
    cymbale(55, 60, 18.4, 5);
});

// Le clavier sur son pied
meuble([104, 40, 32, 12], () => {
    ombreSol(105, 41, 30, 9);
    [[107, 130], [130, 107]].forEach(([a, b]) => [0, 1, 2, 3].forEach((d) => trait([a + d, 50, 0], [b + d, 50, 13], d % 3 ? '#8c8084' : '#120c0a')));
    boite(104, 40, 13, 32, 11, 4, ['#c23b26', '#a83220', '#7a2215']);
    faceY(51.1, 104, 15.8, 32, 0.8, '#f2b33d');
    aPlat(105, 44.6, 17, 30, 6, '#1b1513');
    for (let k = 0; k < 15; k++) aPlat(105 + k * 2, 45, 17.1, 1.7, 5.6, k % 2 ? '#f4ead4' : '#fffaf0');
    for (let k = 0; k < 15; k++) if (![2, 6, 9, 13].includes(k)) aPlat(106.2 + k * 2, 45, 17.2, 1.2, 3, '#1b1513');
    aPlat(106, 41, 17.1, 10, 2.4, '#1b1513');
    aPlat(107, 41.6, 17.2, 7, 1.2, '#7cf0a8');
    [119, 122, 125, 128, 131].forEach((x, k) => aPlat(x, 41.2, 17.2, 1.6, 1.8, [JAUNE, CREME, CREME, CANARD, CREME][k]));
});

// La basse devant son ampli, la guitare devant le sien
meuble([13, 91, 13, 16], () => ampli(13, 91, 10, 16, 17, true));
meuble([26, 95, 4, 8], () => guitareDebout((a, b) => [27.6 - b * 0.05, 99 - a, b], ['#e08a30', '#a84c18', '#3a2a26'], 17, 4), 'basse');
meuble([124, 84, 15, 11], () => ampli(124, 84, 15, 9, 13, false));
meuble([128, 95, 8, 3], () => guitareDebout((a, b) => [131.6 + a, 96.6 - b * 0.05, b], ['#46b0a8', '#2f8a86', '#f7ecd4'], 13, 3.4), 'guitare');

/* =========================================
   LA LUMIÈRE
========================================= */

function eclairer({ ambiance, lampe, force, ecran, ombre, bords }) {
    const g = decor.lumiere.getContext('2d');
    const halo = (x, y, r0, r1, paliers) => {
        const degrade = g.createRadialGradient(x, y, r0, x, y, r1);
        paliers.forEach(([position, couleur]) => degrade.addColorStop(position, `rgba(${couleur})`));
        g.fillStyle = degrade;
        g.fillRect(0, 0, 320, 192);
    };
    const [ax, ay] = P(75, 61, 46), [ex, ey] = P(32, 16, 20);
    g.fillStyle = `rgba(${ambiance})`;
    g.fillRect(0, 0, 320, 192);
    halo(ax, ay + 22, 2, 100, [[0, `${lampe},${force}`], [0.45, `${lampe},${force * 0.4}`], [1, `${lampe},0`]]);
    halo(ex, ey, 1, 34, [[0, `${ecran},0.15`], [1, `${ecran},0`]]);
    halo(ax, ay + 24, 20, 165, [[0, `${ombre},0`], [0.35, `${ombre},${bords * 0.15}`], [0.65, `${ombre},${bords * 0.5}`], [1, `${ombre},${bords}`]]);
    // On ne garde la lumière que là où il y a un décor
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(dessinerSur(nouveauCalque(), () => [decor.fond, ...decor.meubles.map((m) => m.calque)].forEach((calque) => c.drawImage(calque, 0, 0))), 0, 0);
}
eclairer({ ambiance: '255,150,80,0.05', lampe: '255,222,160', force: 0.24, ecran: '255,170,90', ombre: '30,10,14', bords: 0.40 });

return { W, D, OX, OY, P, ...decor };
})();
