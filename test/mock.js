/* Faux Penpot : assez pour exécuter src/plugin.js (tests et captures). */
export function mockPenpot(send) {
  const shape = (o) => ({
    children: [], fills: [], strokes: [], tokens: {}, width: 20, height: 20,
    isComponentHead: () => !!o.comp, isComponentInstance: () => !!o.comp, component: () => o.comp || null, ...o
  });
  const tree = (s) => { s.children.forEach((c) => { c.parent = s; tree(c); }); return s; };
  const paths = { check: 'M5 12l5 5L20 7', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5', send: 'M4 12l17-8-6 17-3-7z' };
  const bytes = (n) => new TextEncoder().encode(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#16141D" stroke-width="2"><path d="${paths[n]}"/></svg>`);
  const vector = () => shape({ id: `v${Math.random()}`, type: 'path', name: 'v', strokes: [{ strokeColor: '#000000' }] });
  const icons = Object.keys(paths).map((name) => {
    const c = { id: name, name, path: 'Icons', isVariant: () => false };
    c.mainInstance = () => ({ export: async () => bytes(name) });
    return c;
  });
  icons.forEach((c) => {
    if (c.name !== 'plus') return;
    c.mainInstance = () => ({ export: async () => { throw new Error('NOT_LOADED'); } }); // bibliothèque reliée : export direct impossible
    c.instance = () => ({ export: async () => bytes('plus'), remove() { c.removed = true; } });
  });
  const instance = (c) => shape({ id: `i${Math.random()}`, type: 'board', name: c.name, comp: c, children: [vector()] });

  const button = { id: 'btn', name: 'Primary', path: 'Button', isVariant: () => true, variantProps: { Type: 'primary' } };
  const icon = instance(icons[0]);
  icon.children[0].strokes = [{ strokeColor: '#ffffff' }];
  icon.children[0].tokens = { strokeColor: 'button.primary.icon' };
  const label = shape({ id: 'lbl', type: 'text', name: 'Label', fills: [{ fillColor: '#ffffff' }], tokens: { fill: 'button.primary.label' } });
  const root = shape({ id: 'root', type: 'board', name: 'Button / Primary', comp: button, width: 120, height: 40, borderRadius: 8,
    fills: [{ fillColor: '#3f63e0' }], tokens: { fill: 'button.primary.background' },
    flex: { leftPadding: 16, topPadding: 8, columnGap: 8 }, children: [icon, label] });
  const page = shape({ id: 'page', type: 'board', name: 'page', children: [root] });
  tree(page);
  const link = () => root.children.forEach((s) => {
    s.parent = root;
    s.swapComponent = (c) => { const n = instance(c); root.children[root.children.indexOf(s)] = n; tree(n); link(); };
  });
  link();

  const token = (type, name, value) => ({
    type, name, resolvedValueString: value,
    applyToShapes(shapes, props) { shapes.forEach((s) => props.forEach((p) => { s.tokens[p] = name; })); }
  });
  const tokens = [
    ['color', 'button.primary.background', '#3f63e0'], ['color', 'button.danger.background', '#c93c4a'], ['color', 'color.surface.raised', '#2a2e38'],
    ['color', 'button.primary.icon', '#ffffff'], ['color', 'color.icon.warning', '#ffc453'], ['color', 'button.primary.label', '#ffffff'],
    ['borderRadius', 'button.radius', '8'], ['spacing', 'spacing.200', '8'], ['spacing', 'spacing.400', '16']
  ].map((a) => token(...a));

  // Conteneur d'icône : petit composant « icon-box » qui contient l'icône.
  const box = { id: 'box', name: 'icon-box', path: 'Utils', isVariant: () => false };
  const inner = instance(icons[0]);
  const wrapper = shape({ id: 'wrapper', type: 'board', name: 'icon-box', comp: box, width: 24, height: 24, children: [inner] });
  tree(wrapper);
  inner.swapComponent = (c) => { const n = instance(c); wrapper.children[0] = n; n.parent = wrapper; };

  const events = {};
  let handler;
  const penpot = {
    ui: { open() {}, sendMessage: send, onMessage: (f) => { handler = f; } },
    localStorage: { getItem: () => null, setItem() {} },
    history: { undoBlockBegin: () => 1, undoBlockFinish() {} },
    library: { availableLibraries: async () => [{ id: 'nested', name: 'Nested icons', numComponents: 3 }, { id: 'local', name: 'x', numComponents: 1 }], connectLibrary: async (id) => { penpot.library.connected.push({ id, name: 'Nested icons', components: [Object.assign({}, icons[2], { id: 'nest-close', name: 'nest-close' })] }); return {}; }, local: { id: 'local', name: 'Design system', components: [...icons, button], tokens: { sets: [{ active: true, tokens }] } }, connected: [{ id: 'local', name: 'dup', components: icons }, { id: 'lib2', name: 'Lib 2', components: [Object.assign({}, icons[1], { id: 'trash-copy' })] }] },
    selection: [root],
    on: (n, f) => { events[n] = f; }
  };
  return { penpot, root, wrapper, receive: (m) => handler(m), events };
}
