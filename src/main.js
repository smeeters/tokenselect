'use strict';
import './ui.css';
import { t } from './i18n.js';
import { ic } from './icons.js';
import { rank, searchIcons, hintOf, rgb, TYPES } from './rank.js';

const $ = (id) => document.getElementById(id);
const send = (m) => parent.postMessage(m, '*');
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const MAX = 24;
const KIND_ICON = { container: 'window', text: 'text_fields', icon: 'image', shape: 'contrast' };

let state = { count: 0, targets: [], context: '', sig: '' };
let tokenSig = '';
let tokenStore = {}; // « types » → liste, vidé quand les jeux de tokens changent
let why = ''; // dernière raison d'échec d'un aperçu
let kind = '', prop = '', icons = null, query = '', showAll = false, libs = null;
let thumbTimer = 0;
const pending = [];
const thumbs = {};      // clé → URL blob, '' si l'export a échoué, null si demandé
const recent = [];

const target = () => state.targets.find((x) => x.kind === kind);
const label = (p) => t(p === 'fill' && kind === 'text' ? 'textfill' : p);

function tokenRow(token, now) {
  const color = token.type === 'color' && rgb(token.value);
  const on = token.name === now;
  return `<button class="swatch tk${on ? ' me' : ''}" data-token="${esc(token.name)}" title="${esc(token.name)}">
    <span class="chip"${color ? ` data-color="${esc(token.value)}"` : ''}>${color ? '' : '↔'}</span>
    <span class="grow"><b class="trunc">${esc(token.name)}</b></span><span class="pill ${on ? 'p' : 'n'}">${on ? ic('check', 's') : ''}${esc(token.value)}</span></button>`;
}

function tokenList(tg) {
  const now = tg.now[prop];
  const types = TYPES[prop] || [];
  const key = types.join();
  if (!tokenStore[key]) { tokenStore[key] = []; send({ type: 'tokens', key, types }); }
  const groups = rank(tokenStore[key], { prop, kind, context: state.context, value: now.value, query, recent });
  let left = MAX;
  let html = `<div class="row"><h2 class="grow">${esc(t('now'))}</h2><span class="pill n">${esc(now.mixed ? t('mixed') : now.token || now.value || t('none'))}</span></div>`;
  let any = false;
  ['recent', 'component', 'other'].forEach((g) => {
    const list = groups[g].slice(0, Math.max(0, left));
    left -= list.length;
    if (list.length) { any = true; html += `<h3>${esc(t(g))}</h3>` + list.map((x) => tokenRow(x, now.token)).join(''); }
    if (groups[g].length > list.length) html += `<p class="sm">${esc(t('more', { n: groups[g].length - list.length }))}</p>`;
  });
  return any ? html : html + `<div class="empty">${esc(t('noToken'))}</div>`;
}

function iconGrid(tg) {
  if (!icons) { send({ type: 'icons' }); return ''; }
  const found = searchIcons(icons, query, showAll, hintOf(icons, state.iconHint));
  const list = found.slice(0, MAX);
  const need = list.filter((c) => thumbs[c.key] === undefined).map((c) => c.key);
  if (need.length) {
    need.forEach((k) => { thumbs[k] = null; });
    // On attend que la sélection se stabilise avant de lancer les exports (coûteux côté Penpot).
    clearTimeout(thumbTimer);
    pending.push(...need);
    thumbTimer = setTimeout(() => { send({ type: 'thumbs', keys: pending.splice(0) }); }, 500);
  }
  const tiles = list.map((c) => `<button class="tile${c.name === tg.now.swap.value ? ' me' : ''}" data-icon="${esc(c.key)}" title="${esc(`${c.library} · ${c.path}/${c.name} ${c.variant}`)}">
    <span class="th" data-th="${esc(c.key)}">${thumbs[c.key] ? `<img src="${thumbs[c.key]}" alt="">` : esc(c.name.slice(0, 2))}</span>
    <span class="trunc">${esc(c.name)}</span>${c.variant ? `<small class="trunc">${esc(c.variant)}</small>` : ''}</button>`).join('');
  return `<p class="sm">${esc(t('keep'))}</p>`
    + (why ? `<p class="sm err">${esc(t('noPreview'))} ${esc(why)}</p>` : '')
    + (list.length ? `<div class="grid">${tiles}</div>` : `<div class="empty">${esc(t('noIcon'))}</div>`)
    + (found.length > MAX ? `<p class="sm">${esc(t('more', { n: found.length - MAX }))}</p>` : '')
    + libraryPanel();
}

function libraryPanel() {
  if (!libs) return `<p class="sm">${esc(t('libsNote'))}</p><button class="pill n" data-libs="1">${esc(t('libsShow'))}</button>`;
  return `<h3>${esc(t('libsTitle'))}</h3>` + (libs.length
    ? libs.map((l) => `<div class="swatch"><span class="grow"><b class="trunc">${esc(l.name)}</b></span><span class="pill n">${l.n}</span><button class="pill" data-connect="${esc(l.id)}">${esc(t('connect'))}</button></div>`).join('')
    : `<p class="sm">${esc(t('libsNone'))}</p>`);
}

function render() {
  if (!state.targets.some((x) => x.kind === kind)) {
    // Un bouton sélectionné : on ouvre d'abord sur l'icône, le cas le plus pénible à la main.
    kind = (state.targets.find((x) => x.kind === 'icon') || state.targets[0] || {}).kind || '';
  }
  const tg = target();
  if (tg && !tg.props.includes(prop)) prop = tg.props[0];
  $('menu').hidden = !tg;
  if (!tg) { $('view').innerHTML = `<div class="empty">${esc(t('empty'))}</div>`; return; }
  $('menu').innerHTML = state.targets.map((x) => `<button data-kind="${x.kind}"${x.kind === kind ? ' aria-current="page"' : ''}>${ic(KIND_ICON[x.kind], 's')}<span class="lbl">${esc(t(x.kind))}${x.count > 1 ? ` (${x.count})` : ''}</span></button>`).join('');
  const swap = prop === 'swap';
  const focused = document.activeElement && document.activeElement.id === 'q';
  $('view').innerHTML = `<div class="row"><h2 class="grow trunc">${esc(state.name)}</h2>${state.count > 1 ? `<span class="pill n">${esc(t('layers', { n: state.count }))}</span>` : ''}</div>
    <div class="pills">${tg.props.map((p) => `<button class="pill${p === prop ? '' : ' n'}" data-prop="${p}" aria-pressed="${p === prop}">${esc(label(p))}</button>`).join('')}</div>
    <input class="input" id="q" type="search" value="${esc(query)}" placeholder="${esc(t(swap ? 'searchIcon' : 'search'))}" aria-label="${esc(t(swap ? 'searchIcon' : 'search'))}">
    ${swap ? `<label class="sm row"><input type="checkbox" id="allc"${showAll ? ' checked' : ''}> ${esc(t('all'))}</label>` : ''}
    ${swap ? iconGrid(tg) : tokenList(tg)}`;
  // La couleur est posée par le DOM : une valeur de token ne passe jamais dans du HTML de style.
  document.querySelectorAll('[data-color]').forEach((e) => { e.style.background = e.dataset.color; });
  $('q').oninput = (e) => { query = e.target.value; render(); };
  if (swap) $('allc').onchange = (e) => { showAll = e.target.checked; render(); };
  if (focused) { const q = $('q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

function toast(text, error) {
  const el = $('toast');
  el.textContent = text;
  el.className = error ? 'show err' : 'show';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.className = ''; }, 3000);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.kind) { kind = d.kind; prop = ''; query = ''; render(); }
  else if (d.prop) { prop = d.prop; query = ''; render(); }
  else if (d.token) {
    const i = recent.indexOf(d.token);
    if (i >= 0) recent.splice(i, 1);
    recent.unshift(d.token);
    recent.length = Math.min(recent.length, 5);
    send({ type: 'apply', kind, prop, name: d.token });
  } else if (d.icon) send({ type: 'swap', key: d.icon });
  else if (d.libs) send({ type: 'libs' });
  else if (d.connect) send({ type: 'connect', id: d.connect });
});

window.addEventListener('message', (e) => {
  if (e.source !== parent) return;
  const m = e.data || {};
  if (m.type === 'state') {
    // Même sélection, même contenu : rien à redessiner (évite du travail à chaque événement).
    const same = JSON.stringify(m) === JSON.stringify(state);
    state = m;
    if (!same) render();
  } else if (m.type === 'tokens') { if (m.sig !== tokenSig) { tokenStore = {}; tokenSig = m.sig; } tokenStore[m.key] = m.list; render(); }
  else if (m.type === 'libs') { libs = m.list; render(); }
  else if (m.type === 'icons') { icons = m.list; render(); }
  else if (m.type === 'thumb') {
    if (!m.svg && m.why) why = m.why;
    thumbs[m.key] = m.svg ? URL.createObjectURL(new Blob([m.svg], { type: 'image/svg+xml' })) : '';
    const el = [...document.querySelectorAll('[data-th]')].find((x) => x.dataset.th === m.key);
    if (why) { const n = document.querySelector('.sm.err'); if (n) n.textContent = `${t('noPreview')} ${why}`; else render(); }
    if (el && thumbs[m.key]) el.innerHTML = `<img src="${thumbs[m.key]}" alt="">`;
  } else if (m.type === 'done') toast(t(m.key, { n: m.n }));
  else if (m.type === 'error') toast(t(m.code), true);
});

render();
send({ type: 'ready' });
