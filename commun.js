/* =========================================
   COMMUN À TOUTES LES PAGES
========================================= */

// Le stockage du navigateur peut être bloqué : le site doit marcher sans lui.
const memoire = {
    lire(cle) {
        try { return localStorage.getItem(cle); } catch (e) { return null; }
    },
    ecrire(cle, valeur) {
        try { localStorage.setItem(cle, valeur); } catch (e) {}
    },
};

const racine = document.documentElement;
racine.classList.add('js');
// Arrivée directe sur une rubrique (index.html#studio) : on attend de savoir laquelle montrer
if (location.hash.length > 1) racine.classList.add('attente');

function creer(balise, contenu, classe) {
    const element = document.createElement(balise);
    if (contenu) element.textContent = contenu;
    if (classe) element.className = classe;
    return element;
}

/* ---------- FEUILLETER ----------
   Sur téléphone, ce qui ne tient pas à l'écran se glisse vers la gauche.
   Deux flèches et un compteur le disent, et marchent aussi sans glisser. Ils n'apparaissent que s'il y a une suite. */

function feuilleter(piste, choix, poser, nom) {
    const barre = creer('div', '', 'pages'), compte = creer('span');
    const cartes = () => [...piste.querySelectorAll(choix)].filter((carte) => carte.offsetParent);
    barre.setAttribute('role', 'group');
    barre.setAttribute('aria-label', `Feuilleter : ${nom}`);

    // Une page : tout ce qui tient dans la largeur, en s'arrêtant au bord d'une carte
    function pages() {
        const largeur = piste.clientWidth, fin = piste.scrollWidth - largeur;
        const bord = piste.getBoundingClientRect().left + (parseFloat(getComputedStyle(piste).scrollPaddingLeft) || 0);
        const arrets = [...new Set(cartes().map((carte) => Math.min(fin, Math.max(0, Math.round(carte.getBoundingClientRect().left - bord + piste.scrollLeft)))))].sort((a, b) => a - b);
        const liste = [0];
        while (fin > 4 && liste.at(-1) < fin) {
            const depart = liste.at(-1);
            liste.push(arrets.filter((x) => x > depart + 4 && x <= depart + largeur).at(-1) ?? fin);
        }
        return liste;
    }
    const ici = (liste) => liste.reduce((mieux, x, i) => (Math.abs(x - piste.scrollLeft) < Math.abs(liste[mieux] - piste.scrollLeft) ? i : mieux), 0);

    const fleches = [[-1, 'Page précédente'], [1, 'Page suivante']].map(([sens, texte]) => {
        const bouton = creer('button', '', sens < 0 ? 'touche fleche fleche-avant' : 'touche fleche');
        bouton.type = 'button';
        bouton.setAttribute('aria-label', texte);
        bouton.addEventListener('click', () => {
            const liste = pages();
            piste.scrollTo({ left: liste[Math.min(liste.length - 1, Math.max(0, ici(liste) + sens))], behavior: calme.matches ? 'auto' : 'smooth' });
        });
        return bouton;
    });
    barre.append(fleches[0], compte, fleches[1]);
    poser(barre);

    let montre = false;
    function maj() {
        const liste = pages(), page = ici(liste);
        barre.hidden = liste.length < 2;
        compte.textContent = `${page + 1} / ${liste.length}`;
        fleches[0].disabled = page === 0;
        fleches[1].disabled = page === liste.length - 1;
        // La première fois, les cartes font un petit pas de côté pour montrer qu'elles glissent
        if (montre || barre.hidden || !barre.offsetParent || calme.matches) return;
        montre = true;
        cartes().forEach((carte) => carte.animate([{ transform: 'none' }, { transform: 'translateX(-26px)' }, { transform: 'none' }], { duration: 700, delay: 500, easing: 'ease-in-out' }));
    }
    piste.addEventListener('scroll', maj, { passive: true });
    new ResizeObserver(maj).observe(piste);
    return () => { piste.scrollLeft = 0; maj(); };
}
const calme = matchMedia('(prefers-reduced-motion: reduce)');
