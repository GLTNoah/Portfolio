/* =========================================
   PAGE ARTICLE (MODÈLE UNIQUE)
   Affiche l'article demandé : article.html?id=pomodoro
========================================= */

const $ = (id) => document.getElementById(id);

/* ---------- TEXTE -> HTML ---------- */

// Espace insécable avant ; : ! ? et dans les guillemets, pour ne pas les laisser seuls à la ligne
const typographier = (texte) => texte.replace(/ ([;:!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

// **mot** devient du gras. Tout le reste est inséré comme du texte, jamais comme du HTML.
function ajouterTexte(element, texte) {
    typographier(texte).split(/(\*\*[^*]+\*\*)/).forEach((morceau) => {
        if (/^\*\*.+\*\*$/.test(morceau)) element.append(creer('strong', morceau.slice(2, -2)));
        else if (morceau) element.append(morceau);
    });
}

function rendre(texte, cible) {
    let section = null, liste = null, code = null;

    texte.trim().split('\n').forEach((brute) => {
        const ligne = brute.trim();
        const image = ligne.match(/^!\[(.*?)\]\((\S+)\)(.*)$/);
        const parent = section ?? cible;

        if (ligne.startsWith('$ ')) {
            if (!code) {
                code = creer('pre');
                code.tabIndex = 0;
                parent.append(code);
            }
            code.append((code.textContent ? '\n' : '') + brute.slice(brute.indexOf('$ ') + 2));
            return;
        }
        code = null;

        if (ligne.startsWith('- ')) {
            if (!liste) {
                liste = creer('ul');
                parent.append(liste);
            }
            const element = creer('li');
            ajouterTexte(element, ligne.slice(2));
            liste.append(element);
            return;
        }
        liste = null;
        if (!ligne) return;

        if (ligne.startsWith('## ')) {
            section = creer('section');
            const titre = creer('h2', typographier(ligne.slice(3)));
            titre.id = `partie-${cible.querySelectorAll('h2').length + 1}`;
            section.append(titre);
            cible.append(section);
        } else if (image) {
            const figure = creer('figure');
            const img = creer('img');
            chargerImage(img, image[2]);
            img.alt = image[1];
            figure.append(img);
            if (image[3].trim()) figure.append(creer('figcaption', image[3].trim()));
            parent.append(figure);
        } else {
            const p = creer('p');
            ajouterTexte(p, ligne);
            parent.append(p);
        }
    });
}

/* ---------- RÉSUMÉ ---------- */

// Projet : problème, solution, résultat. Fiche : on remonte « Ce qu'il faut retenir ».
function afficherBref(article) {
    const zone = $('bref-contenu');
    if (article.bref) {
        zone.className = 'bref-colonnes';
        Object.entries(article.bref).forEach(([titre, texte]) => {
            const bloc = creer('div');
            bloc.append(creer('h3', titre), creer('p', texte));
            zone.append(bloc);
        });
    } else {
        const fin = [...$('texte').querySelectorAll('section')].pop();
        if (!fin || !/retenir/i.test(fin.textContent)) return $('bref').remove();
        zone.append(fin.querySelector('ul'));
        fin.remove();
    }
    const pied = $('bref-pied');
    pied.append(article.fait);
    if (article.lien) {
        const a = creer('a', article.lien.texte);
        a.href = article.lien.url;
        pied.append(' ', a);
    }
}

/* ---------- SOMMAIRE ET AVANCEMENT ---------- */

function construireSommaire(minutes) {
    const titres = [...$('texte').querySelectorAll('h2')];
    const liens = titres.map((titre, i) => {
        const lien = creer('a'), ligne = creer('li');
        lien.href = `#${titre.id}`;
        lien.append(creer('span', i + 1), titre.textContent);
        ligne.append(lien);
        $('sommaire').append(ligne);
        return lien;
    });
    const suivre = () => {
        // 0 quand le texte arrive à l'écran, 1 quand sa dernière ligne est visible
        const zone = $('texte').getBoundingClientRect();
        const depart = innerHeight * 0.7;
        const lu = Math.min(1, Math.max(0, (depart - zone.top) / (depart + zone.height - innerHeight)));
        const reste = Math.ceil(minutes * (1 - lu));
        $('avancement-barre').style.width = `${lu * 100}%`;
        $('avancement-part').textContent = `${Math.round(lu * 100)} %`;
        $('avancement-reste').textContent = lu === 0 ? `${minutes} min de lecture` : reste ? `Encore ${reste} min` : 'Lecture terminée';

        let actif = lu ? 0 : -1;
        titres.forEach((titre, i) => { if (titre.getBoundingClientRect().top < innerHeight * 0.35) actif = i; });
        if (lu === 1) actif = titres.length - 1;
        liens.forEach((lien, i) => {
            if (i === actif) lien.setAttribute('aria-current', 'true');
            else lien.removeAttribute('aria-current');
        });
    };
    suivre();
    addEventListener('scroll', suivre, { passive: true });
    addEventListener('resize', suivre);
}

/* ---------- À LIRE ENSUITE ---------- */

// Les trois articles qui suivent celui-ci dans la liste
function proposerSuite(actuel) {
    const ids = Object.keys(ARTICLES), depart = ids.indexOf(actuel);
    $('ensuite-liste').append(...[1, 2, 3].map((n) => carteArticle(ids[(depart + n) % ids.length], true)));
}

/* ---------- CHARGEMENT ---------- */

$('lecture').hidden = false;

const identifiant = new URLSearchParams(location.search).get('id');
const existe = Object.hasOwn(ARTICLES, identifiant ?? '');
proposerSuite(identifiant);

if (existe) {
    const article = ARTICLES[identifiant];
    const minutes = tempsLecture(article);
    document.title = `${article.titre}, Noah Guillot`;
    $('meta').textContent = `${article.type}, ${minutes} min de lecture`;
    $('titre').textContent = article.titre;
    $('chapo').textContent = article.chapo;
    document.querySelector('meta[name="description"]').content = article.chapo;
    const img = $('image').querySelector('img');
    chargerImage(img, article.image.src);
    img.alt = article.image.alt;
    if (article.image.motif) {
        $('image').classList.add('avec-objet');
        $('image').dataset.motif = article.image.motif;
    }
    $('image').hidden = false;
    rendre(article.contenu, $('texte'));
    afficherBref(article);
    construireSommaire(minutes);
} else {
    document.title = 'Article introuvable, Noah Guillot';
    $('titre').textContent = 'Article introuvable';
    $('chapo').textContent = "L'adresse ne correspond à aucun article.";
    $('bref').remove();
    $('texte').remove();
    $('panneau-lecture').remove();
}

/* ---------- CONFORT DE LECTURE ---------- */

let taille = Math.min(5, Math.max(-2, parseInt(memoire.lire('taille-texte'), 10) || 0));
let fond = memoire.lire('lecture');

function appliquerConfort() {
    if (fond !== 'clair' && fond !== 'sombre') fond = 'studio';
    racine.dataset.lecture = fond;
    racine.style.setProperty('--zoom', 1 + taille * 0.1);
    document.querySelectorAll('[data-fond]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.fond === fond));
    if ($('taille')) $('taille').textContent = `${100 + taille * 10} %`;
}

document.querySelectorAll('[data-fond]').forEach((bouton) => {
    bouton.addEventListener('click', () => {
        fond = bouton.dataset.fond;
        memoire.ecrire('lecture', fond);
        appliquerConfort();
    });
});

document.querySelectorAll('[data-taille]').forEach((bouton) => {
    bouton.addEventListener('click', () => {
        taille = Math.min(5, Math.max(-2, taille + Number(bouton.dataset.taille)));
        memoire.ecrire('taille-texte', taille);
        appliquerConfort();
    });
});
appliquerConfort();

// Lecture concentrée : seul le texte reste à l'écran
function concentrer(actif) {
    document.body.classList.toggle('concentre', actif);
    $(actif ? 'quitter' : 'concentrer')?.focus({ preventScroll: true });
}
$('concentrer')?.addEventListener('click', () => concentrer(true));
$('quitter').addEventListener('click', () => concentrer(false));
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('concentre')) concentrer(false);
});

// Sur petit écran, le panneau est replié au départ
if (matchMedia('(max-width: 1000px)').matches) $('panneau-lecture')?.removeAttribute('open');
