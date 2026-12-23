/* =========================================
   LE PERSONNAGE
   Dessiné comme une marionnette : une tête, un buste, deux bras, deux jambes.
   Chaque partie est une petite grille de lettres, une couleur par lettre.
   Le contour noir est ajouté tout seul, pareil que celui des meubles.
========================================= */

const Personnage = (() => {

const LARGEUR = 24, HAUTEUR = 36;       // taille d'une image
const PIED = [12, 33];                  // le point posé au sol

/* =========================================
   COULEURS
   La lumière vient d'en haut à gauche, comme pour les meubles :
   chaque matière a trois tons, du plus clair au plus sombre.
========================================= */

const PEAU = { S: '#f2c49c', s: '#d6976e', t: '#a9684a', E: '#1c1310', R: '#e3a07c' };
const CHEVEUX = { c: '#94603a', b: '#65402a', a: '#40271b' };
const TONS_CASQUE = { q: '#3a3238', P: '#e8452e', p: '#9c2816' };
const CONTOUR = '#0b0706';

// G veste, W tee-shirt, J pantalon, C chaussures, B sac à dos
const TENUE = { G: '#efab34', g: '#c07c1c', d: '#865010', W: '#f8ecd2', w: '#d2bd92', J: '#44689f', j: '#314d7a', k: '#203354', C: '#fff6e4', v: '#d0b890', B: '#c23b26', n: '#8e2a1a', m: '#5f1a10' };
const BAGUETTE = { L: '#f2d6a0' };
// U caisse, u ombre, y plaque, N manche, z mécaniques
const GUITARES = {
    basse: { U: '#e08a30', u: '#a84c18', y: '#3a2a26', N: '#6e3e1e', z: '#a84c18' },
    guitare: { U: '#46b0a8', u: '#2f8a86', y: '#f7ecd4', N: '#8a5028', z: '#2f8a86' },
};

/* =========================================
   LES PARTIES DU CORPS
========================================= */

const TETE = {
    // De face, tourné vers la gauche
    face: [
        '....bccb....',
        '..bcccccbb..',
        '.bcccbbbbbb.',
        'bccbbbbbbbba',
        'bcbbbabbbbaa',
        'bbabSSabbbaa',
        'baSSSSSabbaa',
        '.bbSSbbSaSsa',
        '.SESSSESSRs.',
        '.SESSSESSss.',
        '.RSsSSSRSs..',
        '.SSStttSss..',
        '..SSSSsss...',
    ],
    // De dos, tourné vers la droite
    dos: [
        '....bccbb...',
        '..bbcccbbb..',
        '.bbcccbbbbb.',
        'bbcccbbbbbba',
        'bbccbbbbbbaa',
        'bbcbbbbbbbaa',
        'bbbbbbbbbaaa',
        'bbbbbbbbaSsa',
        'abbbbbbbaRss',
        'abbbbbbaass.',
        '.abbbbbaass.',
        '.aabbbaaas..',
        '..aaaaaas...',
    ],
};
// Paupières baissées, une fraction de seconde de temps en temps
TETE.cligne = TETE.face.map((ligne, j) => (j === 8 ? ligne.replaceAll('E', 'S') : j === 9 ? ligne.replaceAll('E', 'a') : ligne));

const BUSTE = {
    face: [
        '...sst...',
        '.GGWsWGg.',
        'GGBWWWBgg',
        'GGBgWwBgd',
        'GGBgWwBgd',
        'GGBgWwBgd',
        'GGGgWwggd',
        'GGGgWwggd',
        'gggdwwddd',
    ],
    dos: [
        '...sst...',
        '.GgggggG.',
        'GBBBBBBng',
        'GBBBBBnng',
        'GBnnnnnmd',
        'GBBBBBnmd',
        'GBBnnBnmd',
        'gBBBBBnmd',
        'gnnnnmmmd',
    ],
};

const BRAS = {
    // Le long du corps, dans la lumière puis dans l'ombre
    clair: ['.GG', 'GGg', 'GGg', 'GGg', 'GGg', 'Ggd', 'SSs', '.S.'],
    sombre: ['gg.', 'ggd', 'ggd', 'ggd', 'ggd', 'gdd', 'sst', '.s.'],
    // Coudes pliés : les mains sont devant lui, sur le meuble
    plie: ['.GG', 'GGg', 'GGg', 'GGg', '.gd'],
    plieSombre: ['gg.', 'ggd', 'ggd', 'ggd', 'gd.'],
    // Une baguette dans chaque main : bras levé, puis bras baissé
    leve: ['LL.....', '..LLSS.', '...SSS.', '....GGg', '....GGg', '....GGg'],
    baisse: ['....GGg', '....GGg', '....GGg', '..SSGg.', 'LLSS...', 'L......'],
    leveSombre: ['.....LL', '.ssLL..', '.sss...', 'ggd....', 'ggd....', 'ggd....'],
    baisseSombre: ['ggd....', 'ggd....', 'ggd....', '.gdss..', '...ssLL', '......L'],
    // La main gauche tient le manche, la droite gratte les cordes
    manche: ['gg....', 'ggdd..', '.gddss', '....ss'],
    gratte: ['.GG...', 'GGg...', 'GGg...', 'GGGg..', '.GGgSS', '...SS.'],
};

// Tenue en bandoulière, le manche vers la droite
const GUITARE = [
    '...............zz',
    '.............Nzz.',
    '...........NNN...',
    '..UU.....NNN.....',
    '.UUUU..NNNu......',
    'UUUUUNNNUUu......',
    'UUUUyyNUUu.......',
    'UUUyyyUUu........',
    'uUUUyUUUu........',
    '.uUUUUuu.........',
    '..uuuu...........',
];

const JAMBE = {
    droite: ['.JJj', '.JJj', '.JJj', '.JJj', '.JJj', '.Jjk', 'CCCv', 'CCCv'],
    avant:  ['...JJj', '...JJj', '..JJj.', '..JJj.', '.JJj..', '.Jjk..', 'CCCv..', 'CCCv..'],
    arriere: ['JJj...', 'JJj...', '.JJj..', '.JJj..', '..JJj.', '...Jjk', '..CCCv', '...CCv'],
    pliee:  ['.JJj', '.JJj', 'JJj.', 'JJjk', '.Jjk', '.CCv', '.CCv'],
};
const assombrir = (grille) => grille.map((ligne) => ligne.replace(/[Jj]/g, (l) => ({ J: 'j', j: 'k' })[l]));

// Son casque
const CASQUE = {
    face: ['....qqqqq...', '..qq.....q..', '..........q.', '...........q', '...........q', '..........qq', '.........PPp', '.........PPp', '.........PPp', '.........pp.'],
    dos: ['...qqqqq....', '..q.....qq..', '..........q.', '..........q.', '..........q.', '.........qq.', '........PPPp', '........PPPp', '........PPPp', '........Ppp.'],
};

/* =========================================
   LES POSES
   Où placer chaque partie : [grille, x, y]. Les premières passent derrière.
========================================= */

const POSES = {
    face: () => [
        [assombrir(JAMBE.droite), 11, 25], [JAMBE.droite, 7, 25],
        [BRAS.sombre, 16, 16], [BUSTE.face, 8, 14], [BRAS.clair, 6, 16],
        [TETE.face, 6, 2],
    ],
    cligne: () => POSES.face().map((partie) => (partie[0] === TETE.face ? [TETE.cligne, 6, 2] : partie)),
    dos: () => [
        [assombrir(JAMBE.droite), 11, 25], [JAMBE.droite, 7, 25],
        [BRAS.sombre, 16, 16], [BUSTE.dos, 8, 14], [BRAS.clair, 6, 16],
        [TETE.dos, 6, 2],
    ],
};

/* La marche : appui, passage, appui de l'autre jambe, passage.
   Les bras balancent à l'inverse des jambes et le corps monte d'un pixel au passage. */
function pas(vue, n) {
    const tete = TETE[vue], buste = BUSTE[vue];
    const haut = n % 2 ? 1 : 0;
    const jambes = [
        [[assombrir(JAMBE.arriere), 12, 24], [JAMBE.avant, 5, 25]],
        [[assombrir(JAMBE.droite), 10, 25], [JAMBE.pliee, 8, 24]],
        [[assombrir(JAMBE.avant), 7, 25], [JAMBE.arriere, 9, 24]],
        [[assombrir(JAMBE.pliee), 11, 24], [JAMBE.droite, 7, 25]],
    ][n];
    const elan = [1, 0, -1, 0][n];
    return [
        ...jambes,
        [BRAS.sombre, 16 - elan, 16 - haut - (elan > 0 ? 1 : 0)],
        [buste, 8, 14 - haut],
        [BRAS.clair, 6 + elan, 16 - haut - (elan < 0 ? 1 : 0)],
        [tete, 6, 2 - haut],
    ];
}
[0, 1, 2, 3].forEach((n) => {
    POSES[`face-pas${n}`] = () => pas('face', n);
    POSES[`dos-pas${n}`] = () => pas('dos', n);
});

/* Au clavier ou à la platine, de dos : les mains s'activent l'une après l'autre */
[0, 1].forEach((n) => {
    POSES[`clavier${n}`] = () => [
        [assombrir(JAMBE.droite), 11, 25], [JAMBE.droite, 7, 25],
        [BRAS.plieSombre, 16, 15 + n], [BUSTE.dos, 8, 14], [BRAS.plie, 6, 16 - n],
        [TETE.dos, 6, 2],
    ];
});

/* Derrière la batterie : on ne voit que le haut du corps, un bras se lève quand l'autre frappe */
[0, 1].forEach((n) => {
    POSES[`batterie${n}`] = () => [
        [assombrir(JAMBE.droite), 11, 25], [JAMBE.droite, 7, 25],
        n ? [BRAS.leveSombre, 16, 11] : [BRAS.baisseSombre, 16, 16],
        [BUSTE.face, 8, 14],
        n ? [BRAS.baisse, 2, 16] : [BRAS.leve, 2, 11],
        [TETE.face, 6, 2 + n],
    ];
    // À la guitare et à la basse : la main droite monte et descend
    ['basse', 'guitare'].forEach((nom) => {
        POSES[`${nom}${n}`] = () => [
            [assombrir(JAMBE.droite), 11, 25], [JAMBE.droite, 7, 25],
            [BUSTE.face, 8, 14], [GUITARE, 4, 15], [BRAS.manche, 15, 16], [BRAS.gratte, 5, 16 + n],
            [TETE.face, 6, 2 + n],
        ];
    });
    // Il écoute : la tête bat la mesure
    POSES[`ecoute${n}`] = () => [
        [assombrir(JAMBE.droite), 11, 25], [JAMBE.droite, 7, 25],
        [BRAS.sombre, 16, 16], [BUSTE.face, 8, 14], [BRAS.clair, 6, 16],
        [n ? TETE.cligne : TETE.face, 6, 2 + n],
    ];
});

/* =========================================
   ASSEMBLAGE
========================================= */

const images = {};

function construire(pose) {
    const palette = { ...PEAU, ...CHEVEUX, ...TONS_CASQUE, ...TENUE, ...BAGUETTE, ...GUITARES[pose.slice(0, -1)] };
    const pixels = Array.from({ length: HAUTEUR }, () => Array(LARGEUR).fill(null));
    const parties = POSES[pose]();
    const [tete, xt, yt] = parties.at(-1);
    parties.push([tete === TETE.dos ? CASQUE.dos : CASQUE.face, xt, yt]);
    parties.forEach(([grille, x, y]) => grille.forEach((ligne, j) => [...ligne].forEach((lettre, i) => {
        if (palette[lettre] && pixels[y + j]) pixels[y + j][x + i] = palette[lettre];
    })));

    const image = document.createElement('canvas');
    image.width = LARGEUR;
    image.height = HAUTEUR;
    const ctx = image.getContext('2d');
    pixels.forEach((ligne, j) => ligne.forEach((couleur, i) => {
        // Contour : un pixel vide qui touche un pixel rempli
        const voisin = pixels[j - 1]?.[i] || pixels[j + 1]?.[i] || ligne[i - 1] || ligne[i + 1];
        if (!couleur && !voisin) return;
        ctx.fillStyle = couleur ?? CONTOUR;
        ctx.fillRect(i, j, 1, 1);
    }));
    return image;
}
const image = (pose) => (images[pose] ??= construire(pose));

// x, y : où sont les pieds. Le dessin est retourné quand il regarde de l'autre côté.
function dessiner(ctx, x, y, pose, retourne = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(10, 6, 4, 0.38)';
    [[-7, -2, 13], [-9, -1, 17], [-9, 0, 17], [-7, 1, 13]].forEach(([ox, oy, l]) => ctx.fillRect(ox, oy, l, 1));
    if (retourne) ctx.scale(-1, 1);
    ctx.drawImage(image(pose), -PIED[0], -PIED[1]);
    ctx.restore();
}

return { dessiner, poses: Object.keys(POSES) };
})();
