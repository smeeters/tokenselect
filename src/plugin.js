'use strict';
/* Token Select — code sandbox. Aucun import : Penpot l'exécute par eval. */

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const send = (m) => penpot.ui.sendMessage(m);

penpot.ui.open('Token Select', 'index.html', { width: 360, height: 640 });

// ---------------------------------------------------------------- calques
const kids = (s) => (s && s.children) || [];
const call = (s, fn) => { try { return !!(s[fn] && s[fn]()); } catch (e) { return false; } };
const compOf = (s) => { try { return s.component() || null; } catch (e) { return null; } };
const ICON_WORD = /(^|[/ _-])(icons?|icônes?|icones?|ico|ic|pictos?|glyphs?)([/ _-]|$)/i;

/** Icône = tête de composant nommée comme une icône, ou petite (≤ 32 px, ≤ 64 px si imbriquée). */
function isIcon(s, nested) {
  if (!call(s, 'isComponentHead') || !call(s, 'isComponentInstance')) return false;
  const c = compOf(s);
  const size = Math.max(s.width, s.height);
  if (size > 64) return false;
  if (size <= (nested ? 64 : 32)) return true;
  return ICON_WORD.test(c ? `${c.path}/${c.name}` : s.name);
}

/** Instances de composant imbriquées dans un conteneur d'icône (la vraie icône est à l'intérieur). */
function innerIcons(s, depth = 0) {
  const out = [];
  kids(s).forEach((c) => {
    if (call(c, 'isComponentHead') || call(c, 'isComponentInstance')) out.push(c);
    else if (depth < 2) out.push(...innerIcons(c, depth + 1));
  });
  return out;
}

/** Range la sélection et ses descendants par nature : conteneur, texte, icône, forme. */
function collect(selection) {
  const out = { container: [], text: [], icon: [], shape: [] };
  const seen = {};
  const push = (kind, s) => { if (!seen[s.id]) { seen[s.id] = 1; out[kind].push(s); } };
  const walk = (s, depth) => {
    if (isIcon(s, depth > 0)) {
      // Conteneur d'icône : on vise l'icône qu'il contient, pas le conteneur.
      const inner = innerIcons(s);
      return inner.length ? inner.forEach((i) => push('icon', i)) : push('icon', s);
    }
    if (s.type === 'text') return push('text', s);
    if (depth === 0) push(s.type === 'board' ? 'container' : 'shape', s);
    if (depth < 4) kids(s).forEach((c) => walk(c, depth + 1));
  };
  selection.forEach((s) => walk(s, 0));
  return out;
}

/** Calques d'une icône qui portent réellement une couleur. */
function colorLeaves(icon) {
  const out = [];
  const walk = (s) => {
    const children = kids(s);
    if (children.length && s.type !== 'boolean') return children.forEach(walk);
    const fill = Array.isArray(s.fills) && s.fills.length > 0;
    const stroke = Array.isArray(s.strokes) && s.strokes.length > 0;
    if (fill || stroke) out.push({ s, fill, stroke });
  };
  walk(icon);
  return out;
}

// ---------------------------------------------------------------- propriétés
const RADIUS = ['borderRadiusTopLeft', 'borderRadiusTopRight', 'borderRadiusBottomRight', 'borderRadiusBottomLeft'];
const PROPS = {
  fill: { types: ['color'], keys: ['fill'], value: (s) => s.fills && s.fills[0] && s.fills[0].fillColor },
  stroke: { types: ['color'], keys: ['strokeColor'], value: (s) => s.strokes && s.strokes[0] && s.strokes[0].strokeColor },
  radius: { types: ['borderRadius'], keys: RADIUS, value: (s) => s.borderRadius },
  padX: { types: ['spacing', 'dimension'], keys: ['paddingLeft', 'paddingRight'], value: (s) => (s.flex || s.grid || {}).leftPadding },
  padY: { types: ['spacing', 'dimension'], keys: ['paddingTop', 'paddingBottom'], value: (s) => (s.flex || s.grid || {}).topPadding },
  gap: { types: ['spacing', 'dimension'], keys: ['columnGap', 'rowGap'], value: (s) => (s.flex || s.grid || {}).columnGap }
};

function propsFor(kind, shapes) {
  if (kind === 'icon') return ['swap', 'iconColor'];
  if (kind === 'text') return ['fill'];
  const layout = shapes.some((s) => s.flex || s.grid);
  return ['fill', 'stroke', 'radius'].concat(kind === 'container' && layout ? ['padX', 'padY', 'gap'] : []);
}

const unique = (list) => {
  const u = Array.from(new Set(list.filter((v) => v !== undefined && v !== null && v !== '')));
  return { value: u.length === 1 ? String(u[0]) : '', mixed: u.length > 1 };
};

function current(prop, shapes) {
  if (prop === 'iconColor') {
    const leaves = shapes.reduce((a, s) => a.concat(colorLeaves(s)), []);
    const token = unique(leaves.map((l) => (l.s.tokens || {})[l.fill ? 'fill' : 'strokeColor']));
    const value = unique(leaves.map((l) => PROPS[l.fill ? 'fill' : 'stroke'].value(l.s)));
    return { token: token.value, value: value.value, mixed: token.mixed || value.mixed };
  }
  const p = PROPS[prop];
  if (!p) return { token: '', value: '', mixed: false };
  const token = unique(shapes.reduce((a, s) => a.concat(p.keys.map((k) => (s.tokens || {})[k])), []));
  const value = unique(shapes.map(p.value));
  return { token: token.value, value: value.value, mixed: token.mixed || value.mixed };
}

// ---------------------------------------------------------------- tokens
/** Tokens des jeux actifs (à nom égal, le dernier jeu actif l'emporte). Mis en cache tant que les jeux ne changent pas. */
let tokenCache = { sig: '', map: new Map() };
function activeTokens() {
  const catalog = penpot.library.local.tokens;
  const sets = catalog ? catalog.sets.filter((set) => set.active) : [];
  const sig = sets.map((set) => `${set.id}:${set.tokens.length}`).join('|');
  if (sig !== tokenCache.sig) {
    const map = new Map();
    sets.forEach((set) => set.tokens.forEach((t) => map.set(t.name, t)));
    tokenCache = { sig, map };
  }
  return tokenCache.map;
}
const valueCache = {};
/** Valeurs résolues seulement pour les types demandés, calculées une fois par état des jeux. */
function tokensOfTypes(types) {
  const map = activeTokens();
  const key = `${tokenCache.sig}#${types.join()}`;
  if (!valueCache[key]) {
    Object.keys(valueCache).forEach((k) => delete valueCache[k]);
    const out = [];
    map.forEach((t) => { if (types.includes(t.type)) out.push({ name: t.name, type: t.type, value: t.resolvedValueString || '' }); });
    valueCache[key] = out;
  }
  return valueCache[key];
}

// ---------------------------------------------------------------- état
/** Composant de l'icône sélectionnée : sert à ne proposer par défaut que les icônes du même jeu. */
function iconHint() {
  const c = targets.icon[0] && compOf(targets.icon[0]);
  return c ? { cid: c.id, path: c.path || '' } : null;
}
let targets = { container: [], text: [], icon: [], shape: [] };

function state() {
  const selection = penpot.selection || [];
  targets = collect(selection);
  const list = ['container', 'text', 'icon', 'shape'].filter((k) => targets[k].length).map((kind) => {
    const shapes = targets[kind];
    const props = propsFor(kind, shapes);
    const now = {};
    props.forEach((p) => { now[p] = current(p, shapes); });
    const c = compOf(shapes[0]);
    if (kind === 'icon') now.swap = { token: '', value: c ? c.name : '', mixed: shapes.length > 1 };
    return { kind, count: shapes.length, name: shapes[0].name, props, now };
  });
  // Le composant et la variante sélectionnés servent à classer les tokens.
  const words = [];
  selection.forEach((s) => {
    const c = compOf(s);
    words.push(c ? `${c.path} ${c.name}` : s.name);
    try { if (c && c.isVariant()) words.push(Object.values(c.variantProps).join(' ')); } catch (e) { /* noop */ }
  });
  send({ type: 'state', name: selection.length ? selection[0].name : '', count: selection.length, context: words.join(' '), targets: list, iconHint: iconHint() });
}

// ---------------------------------------------------------------- actions
function block(fn) {
  let id = null;
  try { id = penpot.history.undoBlockBegin(); } catch (e) { /* noop */ }
  const done = () => { try { if (id !== null) penpot.history.undoBlockFinish(id); } catch (e) { /* noop */ } };
  return Promise.resolve().then(fn).then((r) => { done(); return r; }, (e) => { done(); throw e; });
}

function applyColor(token, leaves) {
  const filled = leaves.filter((l) => l.fill).map((l) => l.s);
  const stroked = leaves.filter((l) => l.stroke && !l.fill).map((l) => l.s);
  if (filled.length) token.applyToShapes(filled, ['fill']);
  if (stroked.length) token.applyToShapes(stroked, ['strokeColor']);
}

async function apply(kind, prop, name) {
  const token = activeTokens().get(name);
  const shapes = targets[kind] || [];
  if (!token) throw new Error('TOKEN_NOT_FOUND');
  if (!shapes.length) throw new Error('NO_SELECTION');
  await block(async () => {
    if (prop === 'iconColor') applyColor(token, shapes.reduce((a, s) => a.concat(colorLeaves(s)), []));
    else token.applyToShapes(shapes, PROPS[prop].keys);
    await wait(120);
  });
  return shapes.length;
}

// ---------------------------------------------------------------- icônes
/** Bibliothèque locale + bibliothèques reliées directement au fichier, chacune une seule fois. */
const libraries = () => {
  const seen = new Set();
  return [penpot.library.local].concat(penpot.library.connected || []).filter((l) => !seen.has(l.id) && seen.add(l.id));
};
const byKey = new Map();
let compCache = null;

function components(refresh) {
  if (compCache && !refresh) return compCache;
  byKey.clear();
  const out = [];
  const seen = new Set(); // même composant exposé par plusieurs bibliothèques : une seule entrée
  libraries().forEach((lib) => lib.components.forEach((c) => {
    const sig = `${c.path || ''}/${c.name}`.toLowerCase();
    if (seen.has(sig)) return;
    seen.add(sig);
    const key = `${lib.id}:${c.id}`;
    byKey.set(key, c);
    out.push({ key, cid: c.id, name: c.name, path: c.path || '', variant: '', library: lib.name, icon: ICON_WORD.test(`${c.path}/${c.name}`) });
  }));
  compCache = out;
  return out;
}

const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), ms));
const toText = (bytes) => {
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, i, i + 8192));
  try { return decodeURIComponent(escape(out)); } catch (e) { return out; }
};
const asText = (data) => (typeof data === 'string' ? data : toText(data));
/** Aperçu SVG d'un composant : export direct, sinon copie temporaire posée puis retirée aussitôt. */
async function preview(component) {
  let why = '';
  try {
    const main = component.mainInstance();
    if (main) return { svg: asText(await Promise.race([main.export({ type: 'svg' }), timeout(5000)])) };
    why = 'NO_MAIN_INSTANCE';
  } catch (e) { why = String((e && e.message) || e); }
  let copy = null;
  try {
    copy = component.instance();
    return { svg: asText(await Promise.race([copy.export({ type: 'svg' }), timeout(5000)])) };
  } catch (e) {
    return { svg: null, why: `${why} / ${String((e && e.message) || e)}` };
  } finally {
    try { if (copy) copy.remove(); } catch (e) { /* noop */ }
  }
}

// File d'attente unique : les vignettes se chargent une par une, sans jamais être abandonnées.
const queue = [];
const queued = new Set();
let working = false;
async function pump() {
  if (working) return;
  working = true;
  while (queue.length) {
    const key = queue.shift();
    const r = await preview(byKey.get(key));
    send({ type: 'thumb', key, svg: r.svg, why: r.why });
    await wait(30); // laisse respirer l'interface de Penpot
  }
  working = false;
}
/** Les icônes visibles passent devant celles déjà en attente. */
function thumbs(keys) {
  const fresh = keys.filter((k) => byKey.has(k) && !queued.has(k));
  fresh.forEach((k) => queued.add(k));
  queue.unshift(...fresh);
  pump();
}

/** Remplace les icônes visées en conservant leur token (ou leur couleur) d'origine. */
async function swap(key) {
  const component = byKey.get(key);
  const icons = targets.icon.slice();
  if (!component) throw new Error('COMPONENT_NOT_FOUND');
  if (!icons.length) throw new Error('NO_ICON');
  let kept = true;
  const fresh = [];
  await block(async () => {
    for (const old of icons) {
      const leaves = colorLeaves(old);
      const first = leaves[0];
      const prop = first && first.fill ? 'fill' : 'strokeColor';
      const tokenName = first && (first.s.tokens || {})[prop];
      const hex = first && PROPS[first.fill ? 'fill' : 'stroke'].value(first.s);
      const parent = old.parent;
      const index = kids(parent).findIndex((c) => c.id === old.id);
      try { old.swapComponent(component); } catch (e) { throw new Error('SWAP_FAILED'); }
      await wait(150);
      // Penpot remplace le calque : on le retrouve à la même place.
      const next = kids(parent)[index] || old;
      fresh.push(next);
      if (!first) continue;
      const target = colorLeaves(next);
      const token = tokenName && activeTokens().get(tokenName);
      if (token) applyColor(token, target);
      else if (hex) target.forEach((l) => {
        if (l.fill) l.s.fills = [{ fillColor: hex, fillOpacity: 1 }];
        else l.s.strokes = l.s.strokes.map((s) => Object.assign({}, s, { strokeColor: hex }));
      });
      else kept = false;
      await wait(120);
    }
  });
  const ids = new Set(icons.map((s) => s.id));
  const selection = penpot.selection || [];
  if (selection.some((s) => ids.has(s.id))) penpot.selection = selection.filter((s) => !ids.has(s.id)).concat(fresh);
  return { count: fresh.length, kept };
}

// ---------------------------------------------------------------- messages
penpot.ui.onMessage(async (msg) => {
  if (!msg || !msg.type) return;
  try {
    if (msg.type === 'ready') state();
    else if (msg.type === 'icons') send({ type: 'icons', list: components(msg.refresh) });
    else if (msg.type === 'libs') {
      const have = new Set(libraries().map((l) => l.id));
      const all = await penpot.library.availableLibraries();
      send({ type: 'libs', list: all.filter((l) => !have.has(l.id)).map((l) => ({ id: l.id, name: l.name, n: l.numComponents })) });
    } else if (msg.type === 'connect') {
      await penpot.library.connectLibrary(msg.id);
      compCache = null;
      send({ type: 'done', key: 'connected' });
      send({ type: 'icons', list: components(true) });
      const have = new Set(libraries().map((l) => l.id));
      const all = await penpot.library.availableLibraries();
      send({ type: 'libs', list: all.filter((l) => !have.has(l.id)).map((l) => ({ id: l.id, name: l.name, n: l.numComponents })) });
    } else if (msg.type === 'tokens') { const list = tokensOfTypes(msg.types); send({ type: 'tokens', key: msg.key, list, sig: tokenCache.sig }); }
    else if (msg.type === 'thumbs') thumbs(msg.keys);
    else if (msg.type === 'apply') { const n = await apply(msg.kind, msg.prop, msg.name); send({ type: 'done', key: 'applied', n }); state(); }
    else if (msg.type === 'swap') { const r = await swap(msg.key); send({ type: 'done', key: r.kept ? 'swapped' : 'swappedNoColor', n: r.count }); state(); }
  } catch (e) {
    send({ type: 'error', code: String((e && e.message) || e) });
  }
});

let timer = null;
penpot.on('selectionchange', () => {
  clearTimeout(timer);
  timer = setTimeout(() => { try { state(); } catch (e) { send({ type: 'error', code: String(e.message) }); } }, 300);
});
