# BB97 Gantt

Page Gantt Next.js qui lit le tableau Trello BB-97 en direct (cartes avec dates de début et d'échéance).

## Connexion
« Se connecter avec Trello » (autorisation Trello, lecture seule). Après la connexion, le serveur vérifie que le compte est membre du tableau.
Le token Trello est stocké chiffré dans un cookie httpOnly, jamais lisible côté navigateur. « Déconnexion » révoque le token.

## Déploiement Vercel
1. Pousser ce dossier dans un dépôt GitHub, puis l'importer dans Vercel (Next.js détecté automatiquement).
2. Variables d'environnement (voir `.env.example`) : `TRELLO_API_KEY`, `TRELLO_BOARD_ID`, `SESSION_SECRET` (`openssl rand -base64 48`), et en option `ALLOWED_TRELLO_USERNAMES`, `GANTT_MILESTONES`.
3. Dans https://trello.com/power-ups/admin > ton app > Clé API > **Origines autorisées** : ajouter l'URL Vercel (ex. `https://bb97-gantt.vercel.app`) et `http://localhost:3000` pour le dev local.

## Dev local
    cp .env.example .env.local   # renseigner SESSION_SECRET
    npm install && npm run dev

## Couleurs AMOPI
Toutes les couleurs sont dans les variables CSS en haut de `app/globals.css` (`--brand`, `--accent`…).
Les valeurs actuelles sont provisoires : donne-moi les couleurs exactes (ou le logo) et je les remplace.
