# OoTR Async Weekly

Site des seeds hebdomadaires asynchrones d'Ocarina of Time Randomizer : une seed par
leaderboard chaque semaine, les joueurs soumettent leur temps, les seeds passées sont
archivées avec leur classement.

**Stack** : Nuxt 4 · Nuxt UI 4 · Nitro · Drizzle ORM (Postgres) · nuxt-auth-utils (Discord) · Vitest

## Fonctionnalités

- **Weekly** : seed en cours par leaderboard, compte à rebours, options tirées (tournoi franco),
  classement masqué par défaut (anti-spoil) avec bascule « Reveal times ».
- **Soumission via Discord** : un temps par joueur et par seed, modifiable ou retirable tant que
  la seed est ouverte. Pseudo et avatar viennent de Discord.
- **Archives**, **Rulesets** (probabilités de tirage), **Upcoming** (file des presets déjà tirés).
- **Admin** (`/admin`, IDs Discord listés dans `NUXT_ADMIN_DISCORD_IDS`) : créer et modifier des
  leaderboards et leurs poids, les masquer, forcer une nouvelle seed, retirer la file, supprimer un temps.
- **Rotation automatique** chaque semaine (cron en heure de Paris) + notification par webhooks Discord.

## Développement

```bash
pnpm install
cp .env.example .env   # renseigner au moins NUXT_DATABASE_URL et NUXT_SEED_API_URL
pnpm dev
```

Au démarrage, le serveur applique les migrations, crée le leaderboard « Weekly » si la base est
vide, remplit la file de presets et génère une seed pour chaque leaderboard qui n'en a pas.

Sans app Discord en local, `/auth/dev-login?id=1000&name=Link` connecte un faux utilisateur
(admin si l'ID est dans `NUXT_ADMIN_DISCORD_IDS`). Cette route n'existe qu'en `pnpm dev`. Ajouter
`&idleDays=31` simule une session inutilisée depuis 31 jours.

| Commande           | Rôle                                                       |
| ------------------ | ---------------------------------------------------------- |
| `pnpm dev`         | Serveur de dev                                             |
| `pnpm build`       | Build de production (`.output/`)                           |
| `pnpm test`        | Tests Vitest + couverture (Postgres en mémoire via PGlite) |
| `pnpm lint`        | ESLint (`@nuxt/eslint`)                                    |
| `pnpm typecheck`   | Vérification TypeScript (vue-tsc)                          |
| `pnpm db:generate` | Génère une migration SQL après une modif de `schema.ts`    |

## Structure

```
app/                 front (pages, composants, layout, thème Nuxt UI)
server/
  api/               routes HTTP (public + /api/admin)
  routes/auth/       OAuth Discord
  services/          logique métier sans dépendance à Nitro (testée directement)
  database/          schéma Drizzle + migrations SQL
  plugins/           démarrage : migrations, seed initiale, cron
shared/              types, presets, parsing des temps, schéma du formulaire (front + back)
tests/               tests Vitest
```

## Configuration

Toutes les variables sont décrites dans [`.env.example`](./.env.example). En production il faut au minimum :

- `NUXT_DATABASE_URL`, `NUXT_SEED_API_URL`
- `NUXT_APP_SECRET` (au moins 32 caractères, `openssl rand -base64 32`)
- `NUXT_OAUTH_DISCORD_CLIENT_ID` / `NUXT_OAUTH_DISCORD_CLIENT_SECRET`, avec `https://<domaine>/auth/discord`
  déclaré comme Redirect URL dans l'app Discord
- `NUXT_ADMIN_DISCORD_IDS`

## Sessions

La session est un cookie chiffré avec `NUXT_APP_SECRET` (rien en base) : elle survit aux
redémarrages et aux déploiements tant que ce secret ne change pas. Elle reste valide tant que le
joueur revient au moins une fois tous les `NUXT_SESSION_MAX_AGE_DAYS` jours (30 par défaut) : le
cookie est ré-émis au plus une fois par jour pendant les visites, ce qui repousse l'échéance. Au
passage, le statut admin est recalculé depuis `NUXT_ADMIN_DISCORD_IDS`.

## Logs

Chaque ligne est préfixée par sa source : `[boot]`, `[rotation]`, `[seed-api]`, `[discord]`, `[scores]`,
`[admin]`, `[auth]`, `[http]`. Au démarrage, le serveur affiche sa configuration (sans les secrets),
l'état de chaque leaderboard et sa file. Chaque appel à l'API de seeds est journalisé avec sa durée
et, en cas d'échec, la cause (ECONNREFUSED, timeout, statut HTTP et début de la réponse).

Niveau réglable avec `CONSOLA_LEVEL` : `3` par défaut, `4` pour voir aussi toutes les lectures.

## Déploiement

L'image Docker ne contient que la sortie Nitro et les migrations :

```bash
docker build -t async-weekly-seed .
docker run -p 3000:3000 --env-file .env async-weekly-seed
```

Le cron tourne dans le process : prévoir **une seule instance**.
