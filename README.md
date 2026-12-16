# Token Select

Plugin Penpot : ne propose que les tokens adaptés au calque sélectionné, et remplace les icônes en gardant leur couleur. Disponible en français et en anglais ([read in English](README.en.md)).

## Installation

- [ ] Dans Penpot : `Ctrl + Alt + P` → coller `https://smeeters.github.io/tokenselect/manifest.json` → Installer

Le fichier `manifest.json` est dans le dossier `docs/` du dépôt (GitHub Pages sur « main / docs »).

## Utilisation

- [ ] Sélectionner un bouton ou un composant
- [ ] Choisir Conteneur, Libellé ou Icône
- [ ] Cliquer sur un token ou une icône : c'est appliqué tout de suite (annulable)

## Limites

- Seuls les tokens des jeux actifs sont proposés
- Les icônes viennent du fichier et des bibliothèques reliées ; elles sont reconnues par leur nom ou dossier (`Icons/…`)
- Le remplacement ne fonctionne que sur une copie de composant
- Une icône garde une seule couleur (la première trouvée)

## Développement

- [ ] `npm install`, `npm test`, `npm run build` (sortie dans `docs/`)

## Version

0.1.0
