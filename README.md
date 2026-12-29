# VERGLAS

Un jeu d'arcade de [Kestrafell](https://kestrafell.com/). Casse le sol pour avancer, fais tomber les ennemis et garde assez de place pour toi. 30 niveaux, et une nouvelle plaque chaque jour, la même pour tout le monde.

**Jouer : https://kestrafell.github.io/verglas/** (ouverture le 1er janvier 2027)

Le jeu est gratuit et sans publicité. Les scores restent dans le navigateur. Le site kestrafell.com compte seulement les parties et les défis, par niveau et par vitesse, sans cookie ni identifiant ; une copie du jeu hébergée ailleurs n'envoie rien.

## Modifier le jeu

- `shell.html` : la page, les dessins et les sons
- `sim.js` : les règles
- `node build.js` fabrique `index.html`
- `node site.js` prépare `docs/`, le dossier mis en ligne (demande Playwright et Chromium)
- `bots.js`, `many.js`, `solve.js`, `arene.js` : des robots qui jouent, pour mesurer la difficulté

Les plaques du jour et les niveaux existants ne doivent plus changer après l'ouverture : les défis déjà envoyés ne se rejoueraient plus à l'identique.

## Licences

Code : GPL-3.0-or-later. Dessins, sons et textes : CC BY-SA 4.0. Le nom et le logo Kestrafell sont exclus. Détails dans [LISEZMOI.txt](LISEZMOI.txt).
