/* Dictionnaire FR/EN. Anglais par défaut, français si le navigateur est en français ; le choix est mémorisé. */
const DICT = {
  en: {
    empty: 'Select a button, a component or any layer on the canvas.', container: 'Container', text: 'Label', icon: 'Icon', shape: 'Shape',
    swap: 'Replace', iconColor: 'Color', fill: 'Fill', textfill: 'Text color', stroke: 'Border', radius: 'Radius', padX: 'Padding ↔', padY: 'Padding ↕', gap: 'Gap',
    search: 'Search', searchIcon: 'Search an icon', recent: 'Recent', component: 'For this component', other: 'Closest to current value',
    noToken: 'No matching token in the active sets.', noIcon: 'No icon found.', all: 'Show all components', mixed: 'mixed values',
    now: 'Current: {v}', none: 'none', keep: 'The icon color token is kept.', layers: '{n} layers', more: '{n} more: refine your search.',
    applied: 'Token applied to {n} layer(s)', swapped: '{n} icon(s) replaced, color kept', swappedNoColor: '{n} icon(s) replaced, color not found',
    TOKEN_NOT_FOUND: 'This token is no longer active.', NO_SELECTION: 'Select a layer first.', NO_ICON: 'Select an icon first.', COMPONENT_NOT_FOUND: 'Component not found.'
  },
  fr: {
    empty: 'Sélectionnez un bouton, un composant ou un calque sur le canevas.', container: 'Conteneur', text: 'Libellé', icon: 'Icône', shape: 'Forme',
    swap: 'Remplacer', iconColor: 'Couleur', fill: 'Fond', textfill: 'Couleur du texte', stroke: 'Bordure', radius: 'Rayon', padX: 'Marge ↔', padY: 'Marge ↕', gap: 'Espace',
    search: 'Rechercher', searchIcon: 'Rechercher une icône', recent: 'Récents', component: 'Pour ce composant', other: 'Proches de la valeur actuelle',
    noToken: 'Aucun token compatible dans les jeux actifs.', noIcon: 'Aucune icône trouvée.', all: 'Voir tous les composants', mixed: 'valeurs différentes',
    now: 'Actuel : {v}', none: 'aucun', keep: 'Le token de couleur de l’icône est conservé.', layers: '{n} calques', more: '{n} de plus : précisez la recherche.',
    applied: 'Token appliqué à {n} calque(s)', swapped: '{n} icône(s) remplacée(s), couleur conservée', swappedNoColor: '{n} icône(s) remplacée(s), couleur introuvable',
    TOKEN_NOT_FOUND: 'Ce token n’est plus actif.', NO_SELECTION: 'Sélectionnez d’abord un calque.', NO_ICON: 'Sélectionnez d’abord une icône.', COMPONENT_NOT_FOUND: 'Composant introuvable.'
  }
};

let lang = 'en';
export const getLang = () => lang;
export const setLang = (next) => { if (DICT[next]) lang = next; };
export const detectLang = (nav) => String(nav || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
export const t = (key, vars = {}) => (DICT[lang][key] || key).replace(/\{(\w+)\}/g, (_, k) => vars[k]);
export { DICT };
