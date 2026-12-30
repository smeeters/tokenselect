# Token Select

Penpot plugin: only offers the tokens that fit the selected layer, and swaps icons while keeping their color token.

## Install

- [ ] In Penpot: `Ctrl + Alt + P` → paste `https://smeeters.github.io/tokenselect/manifest.json` → Install

`manifest.json` lives in the `docs/` folder of the repository (GitHub Pages on "main / docs").

## Use

- [ ] Select a button or a component
- [ ] Pick Container, Label or Icon
- [ ] Click a token or an icon: it is applied right away (undoable)

## Limits

- Only tokens from active sets are offered
- Icons come from the file and the libraries connected directly to it (a library used only through another library is not visible to plugins: use « Show libraries not connected » to connect it); they are recognized by name or folder (`Icons/…`)
- Swapping only works on a component copy
- An icon keeps a single color (the first one found)

## Development

- [ ] `npm install`, `npm test`, `npm run build` (output in `docs/`)

## Version

0.2.4
