/* =========================================
   LE LECTEUR DE L'EN-TÊTE
   Lecture, volume et niveaux, sur toutes les pages.
   Il retrouve aussi le dernier morceau, ou celui d'un lien partagé.
========================================= */

const Lecteur = (() => {

const bouton = document.getElementById('lecteur-bouton');
const volume = document.getElementById('lecteur-volume');
const ecran = document.getElementById('lecteur-niveaux');

/* ---------- LE MORCEAU À CHARGER ---------- */

// Un lien partagé passe avant le morceau gardé ici. L'adresse est ensuite nettoyée :
// recharger la page ne doit pas effacer les changements faits depuis.
const partage = Musique.decoder(new URLSearchParams(location.search).get('morceau'));
if (partage) history.replaceState(null, '', location.pathname + location.hash);
else Musique.decoder(memoire.lire('morceau'));

const garde = parseFloat(memoire.lire('volume'));
Musique.reglerVolume(Number.isFinite(garde) ? garde : 0.4);
volume.value = Musique.volume();

/* ---------- LES NIVEAUX ---------- */

const ctx = ecran.getContext('2d');
const COULEURS = ['#2f8a86', '#2f8a86', '#f2b33d', '#f2b33d', '#e8702a', '#e8452e'];
const COLONNES = 7;
let prochaine = 0, tourne = false;

function dessiner() {
    const niveaux = Musique.niveaux(COLONNES);
    ctx.clearRect(0, 0, ecran.width, ecran.height);
    niveaux.forEach((n, i) => COULEURS.forEach((couleur, k) => {
        ctx.fillStyle = n * COULEURS.length > k + 0.4 ? couleur : 'rgba(253, 241, 218, 0.14)';
        ctx.fillRect(i * 6, ecran.height - 4 - k * 5, 5, 4);
    }));
}
function boucler(t) {
    if (t >= prochaine) {
        prochaine = t + 48;
        dessiner();
    }
    tourne = Musique.enCours();
    if (tourne) requestAnimationFrame(boucler);
    else dessiner();
}
dessiner();

/* ---------- LA POCHETTE DU STUDIO ----------
   Quand la musique joue, des notes et des ondes montrent où se trouve le mixeur. Tout le mouvement est dans styles.css. */

const etincelles = creer('span', '', 'etincelles');
etincelles.setAttribute('aria-hidden', 'true');
etincelles.append(...Array.from({ length: 14 }, () => creer('i')));
document.querySelector('.objets a[href$="#studio"]')?.append(etincelles);

/* ---------- LES COMMANDES ---------- */

bouton.addEventListener('click', Musique.basculer);
volume.addEventListener('input', () => {
    Musique.reglerVolume(Number(volume.value));
    memoire.ecrire('volume', volume.value);
});

Musique.quandChange(() => {
    const joue = Musique.enCours(), { nom, style } = Musique.disque();
    racine.classList.toggle('en-lecture', joue);
    racine.style.setProperty('--temps', `${60 / Musique.morceau.tempo}s`);      // la durée d'un temps, pour les animations
    bouton.setAttribute('aria-label', joue ? 'Arrêter la musique' : 'Lancer la musique');
    bouton.title = joue ? 'Arrêter la musique' : 'Lancer la musique';
    document.getElementById('lecteur-titre').textContent = nom;
    document.getElementById('lecteur-detail').textContent = `${style}, ${Musique.morceau.tempo} bpm`;
    memoire.ecrire('morceau', Musique.encoder());
    if (joue && !tourne) {
        tourne = true;
        requestAnimationFrame(boucler);
    }
});

return { partage };
})();
