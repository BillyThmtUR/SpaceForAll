# SpaceForAll — l'espace accessible à tous

Site éducatif en 3D (React + Three.js) : fiches des astres du Système solaire
avec textures jusqu'en 8K, et **Mission Altitude**, un quiz gamifié où une
fusée monte de la base de lancement de Kourou jusqu'à Mars.

- **Front** : React (Create React App) + Tailwind + react-three-fiber + framer-motion.
- **API** : une **fonction Netlify** (`netlify/functions/api.mjs`), seule à détenir les secrets.
- **Données** : **AtelierDB** (`atelierdb/schema.json`), appelée uniquement par la fonction.
  Le navigateur ne parle jamais directement à la base.

## Rôles

| Rôle | Accès | Ce qu'il peut faire |
| --- | --- | --- |
| Super administrateur | `/super` — e-mail + mot de passe (variables d'environnement) | ouvrir une session par établissement (collège ou lycée), générer et renouveler l'accès enseignant, désactiver, supprimer, statistiques globales et par établissement / classe |
| Enseignant | lien `/ecole/<jeton>` + identifiant + mot de passe généré | créer ses classes, choisir le **mode** de chaque classe, projeter le code de classe (QR), suivre élèves, thématiques, notes, questions difficiles |
| Élève | `/quiz` + code de classe à 6 chiffres, puis code de reprise (`VEGA-12345`) | jouer, gagner XP / étoiles / badges, voir son profil (points forts / faibles) et le classement |
| Visiteur | `/quiz` → « Mode libre » | jouer sans compte, progression gardée dans le navigateur |

### Modes de classe

- **Former** : fiches de cours + entraînement avec correction immédiate.
- **Former + évaluer** : fiches, entraînement, et une évaluation notée par palier (la première note est conservée).
- **Évaluer** : évaluation seule, sans fiche ni correction pendant le quiz.

Les questions (120, 12 par palier) et les fiches de cours s'adaptent au niveau de
l'établissement (collège / lycée). Les bonnes réponses restent sur le serveur :
le navigateur ne reçoit que les propositions, mélangées, et la correction est
recalculée côté serveur.

### Gamification

- 10 paliers réels : 0 km, 12 km, 50 km, 85 km, 100 km (Kármán), 400 km (ISS),
  20 200 km (GPS), 35 786 km (géostationnaire), 384 400 km (Lune), Mars.
- 3 bonnes réponses sur 5 valident un palier ; 1 à 3 étoiles.
- XP : bonne réponse, combo (≥ 3 d'affilée), réponse éclair (< 8 s), sans faute,
  premier passage, série de jours, fiche lue. Joker 50/50 gagné à chaque palier à 3 étoiles.
- 10 badges, rangs (Cadet de l'espace → Explorateur interplanétaire).
- Classement de la classe (total et semaine) et classement entre classes.

## Développement local

```bash
npm install
npm run dev:api      # API + base AtelierDB simulée (établissement de démo), port 8888
npm start            # site sur http://localhost:3000 (proxy /api → 8888)
```

Les accès de démonstration (super admin, enseignant, codes de classe, code de
reprise) s'affichent dans le terminal de `dev:api`.

```bash
npm run test:api     # tests de l'API (doublure AtelierDB en mémoire)
npm run preview      # build de production servi avec l'API locale
```

## Brancher AtelierDB

1. Dans AtelierDB, créer un projet (un pour le développement, un pour la production).
2. `npm run atelierdb:provision -- <id_projet>` : crée les 4 tables (`schools`,
   `classes`, `students`, `attempts`) et affiche leurs identifiants.
3. Dans « Clés & API » du projet, créer une clé **write**.
4. Copier `.env.example` vers `.env`, remplir les identifiants, la clé,
   `SESSION_SECRET` et `SUPERADMIN_PASSWORD_HASH` (`npm run hash-password`).
5. `npm run atelierdb:check` puis `npm run dev:api:real` pour tester en local.
6. Sur Netlify : mêmes variables dans *Site configuration › Environment variables*.

## Textures progressives

`public/textures/<astre>/{512,2048,4096,8192}.jpg` sont générées depuis les
originaux de `design/textures-src/` :

```bash
npm run textures     # nécessite Python + Pillow
```

Le site affiche d'abord la version 512 px (quelques Ko), puis 2K, 4K et 8K au
fil du téléchargement, avec la progression réelle. La résolution maximale
s'adapte à l'appareil (4K sur mobile, 2K en économie de données) ; un bouton
permet de forcer la 8K.

## Musée de l'espace (`/musee`)

Une salle 3D par agence : **NASA, ESA, URSS / Roscosmos, CNSA, ISRO** (28 objets :
fusées, satellites, sondes, rovers, stations, combinaisons), chacun avec son
cartel et une fiche détaillée (`src/shared/museum.js`).

- Les fusées sont des maquettes au 1/10 à la même échelle, pour comparer leurs tailles.
  Les grands satellites sont suspendus au plafond ; les petits objets et les combinaisons sont en vitrine.
- Modèles procéduraux (`src/museum/models.jsx`) : aucun fichier 3D à télécharger.
- Visite guidée (flèches / « Suivant ») ou visite libre (ZQSD / WASD, boutons tactiles).
- Éclairage muséographique : pénombre, douches de lumière chaude, spots qui suivent le visiteur,
  sol réfléchissant en qualité HD (bouton « HD / Éco »).

## Réalité augmentée (`/ra/<astre>`)

Chaque fiche planète propose « Voir dans mon salon ». Les modèles `public/ar/*.glb`
(globe de 40 cm, texture 2K) sont générés par `scripts/make-ar-models.py`.
L'affichage utilise `<model-viewer>` (Google, Apache 2.0), servi depuis
`public/vendor/` et chargé seulement sur cette page : WebXR / Scene Viewer sur
Android (ARCore), Quick Look sur iPhone / iPad. Sur ordinateur, un QR code ouvre
la page sur le téléphone. La RA exige HTTPS (c'est le cas sur Netlify).
