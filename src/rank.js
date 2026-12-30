/* Classement des tokens et recherche d'icônes (fonctions pures, testées). */
const ROLE = {
  fill: /background|(^|\.)bg|surface|action/, stroke: /border|stroke|outline|divider/, textfill: /text|label|(^|\.)on-|foreground/,
  iconColor: /icon|(^|\.)on-/, radius: /radius/, padX: /padding|inline|horizontal/, padY: /padding|block|vertical/, gap: /gap/
};
export const TYPES = { fill: ['color'], stroke: ['color'], iconColor: ['color'], radius: ['borderRadius'], padX: ['spacing', 'dimension'], padY: ['spacing', 'dimension'], gap: ['spacing', 'dimension'] };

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
  bin: ['trash', 'delete'], remove: ['trash', 'delete', 'close'], delete: ['trash', 'bin'], tick: ['check', 'done'], validate: ['check', 'done'],
  cross: ['close', 'x'], cancel: ['close'], add: ['plus'], magnifier: ['search', 'zoom'], find: ['search'], zoom: ['search'],
  pencil: ['edit', 'pen'], modify: ['edit'], warning: ['alert', 'warn'], padlock: ['lock'], settings: ['gear', 'cog'], preferences: ['gear', 'cog'],
  house: ['home'], profile: ['user', 'person', 'account'], eye: ['view', 'visibility'], next: ['arrow', 'chevron'], back: ['arrow', 'chevron']
};

const root = (path) => String(path || '').split('/')[0].trim().toLowerCase();
/** Même jeu que l'icône actuelle : même dossier racine (et même bibliothèque si on la connaît). */
const sameSet = (c, hint) => !!hint && root(c.path) === hint.root && root(c.path) !== '' && (!hint.library || c.library === hint.library);
export const hintOf = (list, h) => {
  if (!h) return null;
  const cur = list.find((x) => x.cid === h.cid);
  return { root: root(h.path), library: cur ? cur.library : null };
};

export function searchIcons(list, query, all, hint) {
  const q = query.toLowerCase().trim();
  const terms = [q];
  if (q.length >= 3) Object.keys(SYNONYMS).filter((k) => k.startsWith(q)).forEach((k) => terms.push(...SYNONYMS[k]));
  return list.filter((c) => (all || c.icon || sameSet(c, hint)) && terms.some((term) => `${c.path}/${c.name} ${c.variant}`.toLowerCase().includes(term)));
}
