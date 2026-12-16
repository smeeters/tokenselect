import './ui.css';
import { t, getLang, setLang, detectLang } from './i18n.js';
import { rank, searchIcons, rgb } from './rank.js';

const $ = (id) => document.getElementById(id);
const send = (m) => parent.postMessage(m, '*');
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const MAX = 60;

let state = { count: 0, targets: [], tokens: [], context: '' };
let kind = '', prop = '', icons = null;
const thumbs = {};      // clé → URL blob, '' si l'export a échoué, null si demandé
const recent = [];

const target = () => state.targets.find((x) => x.kind === kind);
const label = (p) => t(p === 'fill' && kind === 'text' ? 'textfill' : p);

function chips(list, active, attr, text) {
  return list.length ? `<div class="chips">${list.map((v) => `<button ${attr}="${v}" aria-pressed="${v === active}">${esc(text(v))}</button>`).join('')}</div>` : '';
}

function row(token, now) {
  const color = token.type === 'color' && rgb(token.value);
  const on = token.name === now;
  return `<button class="tk" data-token="${esc(token.name)}" aria-pressed="${on}" title="${esc(token.name)}">
    <i${color ? ` data-color="${esc(token.value)}"` : ''}>${color ? '' : '↔'}</i><b>${esc(token.name)}</b><em>${on ? '✓ ' : ''}${esc(token.value)}</em></button>`;
}

function tokenList(tg) {
  const now = tg.now[prop];
  const groups = rank(state.tokens, { prop, kind, context: state.context, value: now.value, query: $('q').value, recent });
  const shown = ['recent', 'component', 'other'].filter((g) => groups[g].length);
  let left = MAX;
  let html = `<p class="sm">${esc(t('now', { v: now.mixed ? t('mixed') : now.token || now.value || t('none') }))}</p>`;
  shown.forEach((g) => {
    const list = groups[g].slice(0, Math.max(0, left));
    left -= list.length;
    if (list.length) html += `<h2>${esc(t(g))}</h2>` + list.map((x) => row(x, now.token)).join('');
    if (groups[g].length > list.length) html += `<p class="sm">${esc(t('more', { n: groups[g].length - list.length }))}</p>`;
  });
  return shown.length ? html : html + `<p class="empty">${esc(t('noToken'))}</p>`;
}

function iconGrid(tg) {
  if (!icons) { send({ type: 'icons' }); return ''; }
  const found = searchIcons(icons, $('q').value, $('allc').checked);
  const list = found.slice(0, MAX);
  const need = list.filter((c) => thumbs[c.key] === undefined).map((c) => c.key);
  if (need.length) { need.forEach((k) => { thumbs[k] = null; }); send({ type: 'thumbs', keys: need }); }
  const tiles = list.map((c) => `<button data-icon="${esc(c.key)}" title="${esc(`${c.library} · ${c.path}/${c.name} ${c.variant}`)}" aria-pressed="${c.name === tg.now.swap.value}">
    <span class="th" data-th="${esc(c.key)}">${thumbs[c.key] ? `<img src="${thumbs[c.key]}" alt="">` : esc(c.name.slice(0, 2))}</span>
    <span>${esc(c.name)}${c.variant ? `<small>${esc(c.variant)}</small>` : ''}</span></button>`).join('');
  return `<p class="sm">${esc(t('keep'))}</p>`
    + (list.length ? `<div class="grid">${tiles}</div>` : `<p class="empty">${esc(t('noIcon'))}</p>`)
    + (found.length > MAX ? `<p class="sm">${esc(t('more', { n: found.length - MAX }))}</p>` : '');
}

function render() {
  document.documentElement.lang = getLang();
  document.querySelectorAll('#lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.l === getLang()));
  if (!state.targets.some((x) => x.kind === kind)) {
    // Un bouton sélectionné : on ouvre d'abord sur l'icône, le cas le plus pénible à la main.
    kind = (state.targets.find((x) => x.kind === 'icon') || state.targets[0] || {}).kind || '';
  }
  const tg = target();
  if (tg && !tg.props.includes(prop)) prop = tg.props[0];
  $('tools').hidden = !tg;
  if (!tg) { $('nav').innerHTML = ''; $('list').innerHTML = `<p class="empty">${esc(t('empty'))}</p>`; return; }
  $('nav').innerHTML = `<p class="sm trunc">${esc(state.name)}${state.count > 1 ? ` · ${esc(t('layers', { n: state.count }))}` : ''}</p>`
    + chips(state.targets.map((x) => x.kind), kind, 'data-kind', (k) => { const n = state.targets.find((x) => x.kind === k).count; return t(k) + (n > 1 ? ` (${n})` : ''); })
    + chips(tg.props, prop, 'data-prop', label);
  const swap = prop === 'swap';
  $('q').placeholder = t(swap ? 'searchIcon' : 'search');
  $('q').setAttribute('aria-label', $('q').placeholder);
  $('allwrap').hidden = !swap;
  $('alltxt').textContent = t('all');
  $('list').innerHTML = swap ? iconGrid(tg) : tokenList(tg);
  // La couleur est posée par le DOM : une valeur de token ne passe jamais dans du HTML de style.
  document.querySelectorAll('i[data-color]').forEach((e) => { e.style.background = e.dataset.color; });
}

function toast(text, error) {
  const el = $('toast');
  el.textContent = text;
  el.className = error ? 'on err' : 'on';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.className = ''; }, 3000);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.l) { setLang(d.l); send({ type: 'lang', lang: d.l }); render(); }
  else if (d.kind) { kind = d.kind; prop = ''; $('q').value = ''; render(); }
  else if (d.prop) { prop = d.prop; $('q').value = ''; render(); }
  else if (d.token) {
    const i = recent.indexOf(d.token);
    if (i >= 0) recent.splice(i, 1);
    recent.unshift(d.token);
    recent.length = Math.min(recent.length, 5);
    send({ type: 'apply', kind, prop, name: d.token });
  } else if (d.icon) send({ type: 'swap', key: d.icon });
});
$('q').addEventListener('input', render);
$('allc').addEventListener('change', render);

window.addEventListener('message', (e) => {
  if (e.source !== parent) return;
  const m = e.data || {};
  if (m.type === 'state') {
    state = m;
    if (m.lang) setLang(m.lang);
    icons = null; // les bibliothèques ont pu changer
    render();
  } else if (m.type === 'icons') { icons = m.list; render(); }
  else if (m.type === 'thumb') {
    thumbs[m.key] = m.data ? URL.createObjectURL(new Blob([m.data], { type: 'image/svg+xml' })) : '';
    const el = [...document.querySelectorAll('[data-th]')].find((x) => x.dataset.th === m.key);
    if (el && thumbs[m.key]) el.innerHTML = `<img src="${thumbs[m.key]}" alt="">`;
  } else if (m.type === 'done') toast(t(m.key, { n: m.n }));
  else if (m.type === 'error') toast(t(m.code), true);
});

setLang(detectLang(navigator.language));
render();
send({ type: 'ready' });
