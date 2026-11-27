# Juste une Assiette — prototype

« Juste une Assiette » est un nom provisoire. L'appli scanne un produit, un menu ou un plat, et donne deux jauges séparées : **Histamine** et **Qualité du produit**. Elle propose aussi un mode tablée, avec une réponse pour chaque convive.

Rien de médical : c'est une information ponctuelle, avec ses sources citées.

## Ce que contient le dossier

| Fichier | Rôle |
|---|---|
| `index.html` | L'interface (écrans, couleurs, textes) |
| `app.js` | Le moteur d'analyse et le fonctionnement des écrans |
| `i18n.js` | La version anglaise (choisie selon la langue du téléphone, ou dans l'onglet Infos) |
| `data.js` | **La base de connaissances** : aliments, additifs, plats, profils. C'est le fichier à enrichir. |
| `manifest.webmanifest`, `sw.js`, icônes | Installation sur le téléphone et fonctionnement hors ligne |

## Mettre l'appli en ligne (GitHub Pages, gratuit)

1. Sur github.com, connectée à votre compte, cliquez sur **New repository**. Nommez-le par exemple `assiette`, en **Public**, puis **Create repository**.
2. Cliquez sur **uploading an existing file** et glissez **tous les fichiers** du dossier (pas le dossier lui-même). Validez avec **Commit changes**.
3. Allez dans **Settings → Pages**. Sous **Branch**, choisissez `main`, puis `/ (root)`, et cliquez sur **Save**.
4. Après une à deux minutes, l'adresse apparaît en haut de la page, par exemple `https://salerne-art.github.io/assiette/`.
5. Ouvrez cette adresse sur votre téléphone.
   - **iPhone (Safari)** : bouton Partager, puis **Sur l'écran d'accueil**.
   - **Android (Chrome)** : menu ⋮, puis **Installer l'application**.

L'appli apparaît alors avec son icône, comme une vraie application. La caméra demandera l'autorisation au premier scan.

## Ce qui fonctionne

- Scan du code-barres en direct (Android et iPhone), ou saisie du code à la main.
- Fiche produit via Open Food Facts : ingrédients, additifs, indice de transformation NOVA, bio, glucides, sucres, gras.
- Photo d'une liste d'ingrédients ou d'un menu : le texte est lu sur le téléphone (Tesseract), sans serveur.
- Dictée vocale et saisie libre (« poulet, frites, salade »).
- Une centaine d'aliments frais et 36 plats courants, avec les questions à poser au serveur.
- Les profils : allergie saisonnière, intolérance à l'histamine, mastocytose/SAMA, cétogène, peu sucré, peu gras.
- La tablée et l'historique, gardés uniquement sur le téléphone.

## Avant toute diffusion publique

- [x] Base vérifiée avec la liste SIGHI, édition du 29 août 2024. Chaque fiche affiche la note SIGHI d'origine, ou signale l'absence de l'aliment de la liste.
- [ ] Vérifier si la SIGHI a publié une édition plus récente (histaminintoleranz.ch, rubrique Downloads).
- [ ] Faire relire les textes par un ou une diététicienne.
- [ ] Rédiger les mentions légales et la politique de confidentialité (aucune donnée n'est envoyée, à part le code-barres vers Open Food Facts).
- [ ] Citer Open Food Facts (licence ODbL), comme l'exige la licence.

## Version 2, plus tard

- Reconnaissance d'une assiette en photo, avec une IA de vision (coût par utilisation et petit serveur).
- Publication sur l'App Store et Google Play.
- Lien vers recettesanshistamine.fr quand un produit est déconseillé.
