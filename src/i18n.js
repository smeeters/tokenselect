/* Interface strings (English only). */
const STR = {
  empty: 'Select a button, a component or any layer on the canvas.',
  container: 'Container', text: 'Label', icon: 'Icon', shape: 'Shape',
  swap: 'Replace', iconColor: 'Color', fill: 'Fill', textfill: 'Text color', stroke: 'Border', radius: 'Radius', padX: 'Padding ↔', padY: 'Padding ↕', gap: 'Gap',
  search: 'Search tokens', searchIcon: 'Search an icon', recent: 'Recent', component: 'For this component', other: 'Closest to current value',
  noToken: 'No matching token in the active sets.', noIcon: 'No icon found.', all: 'Show all components', mixed: 'mixed values',
  now: 'Current', none: 'none', keep: 'The icon color token is kept when you swap.', layers: '{n} layers', more: '{n} more: refine your search.',
  applied: 'Token applied to {n} layer(s)', swapped: '{n} icon(s) replaced, color kept', swappedNoColor: '{n} icon(s) replaced, color not found',
  noPreview: 'Some previews could not load:',
  libsShow: 'Icon missing? Show libraries not connected to this file', libsNone: 'Every available library is already connected.', libsTitle: 'Not connected', connect: 'Connect', connected: 'Library connected',
  libsNote: 'Only libraries connected directly to this file are searched. A library used only through another library must be connected here too.',
  SWAP_FAILED: 'Penpot refused the swap: connect the icon’s library directly to this file.',
  TOKEN_NOT_FOUND: 'This token is no longer active.', NO_SELECTION: 'Select a layer first.', NO_ICON: 'Select an icon first.', COMPONENT_NOT_FOUND: 'Component not found.'
};
export const t = (key, vars = {}) => (STR[key] || key).replace(/\{(\w+)\}/g, (_, k) => vars[k]);
export { STR };
