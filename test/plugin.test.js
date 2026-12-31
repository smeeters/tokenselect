import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { mockPenpot } from './mock.js';
import { rank, searchIcons } from '../src/rank.js';


const out = [];
const mock = mockPenpot((m) => out.push(m));
globalThis.penpot = mock.penpot;
// Le code construit s'il existe (comme dans Penpot), sinon la source.
const file = process.env.BUILT ? '../docs/plugin.js' : '../src/plugin.js';
(0, eval)(readFileSync(new URL(file, import.meta.url), 'utf8'));
const last = (type) => out.filter((m) => m.type === type).pop();

await mock.receive({ type: 'ready' });
const state = last('state');
assert.deepStrictEqual(state.targets.map((x) => x.kind), ['container', 'text', 'icon']);
assert.strictEqual(state.targets[2].now.iconColor.token, 'button.primary.icon');
assert.ok(state.targets[0].props.includes('padX'));

await mock.receive({ type: 'icons' });
const list = last('icons').list;
assert.strictEqual(searchIcons(list, 'bin', false)[0].name, 'trash');
assert.strictEqual(searchIcons(list, '', false).length, 6); // ni bibliothèque en double, ni composant en double
await mock.receive({ type: 'libs' });
assert.deepStrictEqual(last('libs').list.map((l) => l.id), ['nested']);
await mock.receive({ type: 'connect', id: 'nested' });
assert.ok(last('icons').list.some((c) => c.name === 'nest-close'));
assert.strictEqual(last('libs').list.length, 0);
await mock.receive({ type: 'thumbs', keys: ['local:trash', 'local:check'] });
await new Promise((r) => setTimeout(r, 200));
const got = out.filter((m) => m.type === 'thumb').map((m) => m.key);
assert.ok(got.includes('local:trash') && got.includes('local:check') && last('thumb').svg.startsWith('<svg'));
await mock.receive({ type: 'thumbs', keys: ['local:plus'] });
await new Promise((r) => setTimeout(r, 200));
assert.ok(out.some((m) => m.type === 'thumb' && m.key === 'local:plus' && m.svg), 'repli par copie temporaire');
assert.ok(state.iconHint && state.iconHint.cid === 'check');

await mock.receive({ type: 'tokens', key: 'color', types: ['color'] });
const tokens = last('tokens').list;
assert.ok(tokens.length > 0 && tokens.every((x) => x.type === 'color'));
const ranked = rank(tokens, { prop: 'fill', kind: 'container', context: state.context, value: '#3f63e0' });
assert.strictEqual(ranked.component[0].name, 'button.primary.background');
assert.ok(ranked.component.every((x) => x.type === 'color'));

await mock.receive({ type: 'swap', key: 'local:trash' });
const icon = mock.root.children[0];
assert.strictEqual(icon.component().name, 'trash');
assert.strictEqual(icon.children[0].tokens.strokeColor, 'button.primary.icon');
assert.strictEqual(last('done').key, 'swapped');

await mock.receive({ type: 'apply', kind: 'icon', prop: 'iconColor', name: 'color.icon.warning' });
assert.strictEqual(icon.children[0].tokens.strokeColor, 'color.icon.warning');
await mock.receive({ type: 'apply', kind: 'container', prop: 'padX', name: 'spacing.200' });
assert.strictEqual(mock.root.tokens.paddingLeft, 'spacing.200');
assert.strictEqual(mock.root.tokens.paddingTop, undefined);
await mock.receive({ type: 'apply', kind: 'container', prop: 'fill', name: 'nope' });
assert.strictEqual(last('error').code, 'TOKEN_NOT_FOUND');
// Conteneur d'icône : la cible est l'icône à l'intérieur, pas le conteneur.
mock.penpot.selection = [mock.wrapper];
await mock.receive({ type: 'ready' });
const boxState = last('state');
assert.deepStrictEqual(boxState.targets.map((x) => x.kind), ['icon']);
assert.strictEqual(boxState.targets[0].name, 'check');
await mock.receive({ type: 'swap', key: 'local:send' });
assert.strictEqual(mock.wrapper.children[0].component().name, 'send');
assert.strictEqual(mock.wrapper.component().name, 'icon-box');
console.log('OK');
process.exit(0);
