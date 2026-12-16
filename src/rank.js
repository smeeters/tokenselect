/* Classement des tokens et recherche d'icônes (fonctions pures, testées). */
const ROLE = {
  fill: /background|(^|\.)bg|surface|action/, stroke: /border|stroke|outline|divider/, textfill: /text|label|(^|\.)on-|foreground/,
  iconColor: /icon|(^|\.)on-/, radius: /radius/, padX: /padding|inline|horizontal/, padY: /padding|block|vertical/, gap: /gap/
};
const TYPES = { fill: ['color'], stroke: ['color'], iconColor: ['color'], radius: ['borderRadius'], padX: ['spacing', 'dimension'], padY: ['spacing', 'dimension'], gap: ['spacing', 'dimension'] };

export const words = (s) => String(s || '').toLowerCase().split(/[^a-z0-9à-ÿ]+/).filter((w) => w.length > 1).map((w) => w.replace(/s$/, ''));

export function rgb(v) {
  const s = String(v || '').trim();
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (m) {
    const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  m = s.match(/^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/i);
  return m ? [+m[1], +m[2], +m[3]] : null;
}

export function distance(a, b) {
  const x = rgb(a); const y = rgb(b);
  if (x && y) return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]);
  const n = parseFloat(a); const m = parseFloat(b);
  return Number.isNaN(n) || Number.isNaN(m) ? 1e6 : Math.abs(n - m);
}

/** Retourne les groupes { recent, component, other } des tokens compatibles. */
export function rank(tokens, { prop, kind, context, value, query = '', recent = [] }) {
  const role = ROLE[kind === 'text' && prop === 'fill' ? 'textfill' : prop];
  const ctx = new Set(words(context));
  const q = query.toLowerCase().trim();
  const scored = tokens
    .filter((t) => (TYPES[prop] || []).includes(t.type) && t.name.toLowerCase().includes(q))
    .map((t) => {
      const parts = words(t.name);
      const hits = parts.filter((p) => ctx.has(p)).length;
      const fits = role && role.test(t.name.toLowerCase()) ? 1 : 0;
      return { ...t, hits, score: hits * 3 + fits * 4, d: distance(t.value, value) };
    })
    .sort((a, b) => b.score - a.score || a.d - b.d || a.name.localeCompare(b.name));
  const isRecent = (t) => recent.includes(t.name);
  return {
    recent: scored.filter(isRecent),
    component: scored.filter((t) => !isRecent(t) && t.hits > 0),
    other: scored.filter((t) => !isRecent(t) && !t.hits)
  };
}

const SYNONYMS = {
  poubelle: ['trash', 'delete', 'bin'], supprimer: ['trash', 'delete', 'remove'], valider: ['check', 'done'], coche: ['check'],
  fermer: ['close', 'cross'], croix: ['close', 'cross'], ajouter: ['add', 'plus'], recherche: ['search', 'magnif'], loupe: ['search', 'magnif', 'zoom'],
  modifier: ['edit', 'pen'], crayon: ['edit', 'pen'], télécharger: ['download'], envoyer: ['send'], alerte: ['alert', 'warn'],
  fleche: ['arrow', 'chevron'], flèche: ['arrow', 'chevron'], étoile: ['star'], cadenas: ['lock'], réglage: ['setting', 'gear', 'cog'],
  maison: ['home'], utilisateur: ['user', 'person', 'account'], oeil: ['eye', 'view'], œil: ['eye', 'view']
};

export function searchIcons(list, query, all) {
  const q = query.toLowerCase().trim();
  const terms = [q];
  if (q.length >= 3) Object.keys(SYNONYMS).filter((k) => k.startsWith(q)).forEach((k) => terms.push(...SYNONYMS[k]));
  return list.filter((c) => (all || c.icon) && terms.some((term) => `${c.path}/${c.name} ${c.variant}`.toLowerCase().includes(term)));
}
