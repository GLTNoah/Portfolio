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
