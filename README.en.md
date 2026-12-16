# Token Select

Penpot plugin: only offers the tokens that fit the selected layer, and swaps icons while keeping their color. Available in English and French ([lire en français](README.md)).

## Install

- [ ] In Penpot: `Ctrl + Alt + P` → paste `https://smeeters.github.io/tokenselect/manifest.json` → Install

`manifest.json` lives in the `docs/` folder of the repository (GitHub Pages on "main / docs").

## Use

- [ ] Select a button or a component
- [ ] Pick Container, Label or Icon
- [ ] Click a token or an icon: it is applied right away (undoable)

## Limits

- Only tokens from active sets are offered
- Icons come from the file and its connected libraries; they are recognized by name or folder (`Icons/…`)
- Swapping only works on a component copy
- An icon keeps a single color (the first one found)

## Development

- [ ] `npm install`, `npm test`, `npm run build` (output in `docs/`)

## Version

0.1.0
