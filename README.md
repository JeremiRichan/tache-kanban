# Mini Kanban — test technique

Tableau de tâches Kanban (À faire / En cours / Terminé) avec une **API NestJS** et une
**interface Next.js + Zustand**. Monorepo pnpm workspaces, TypeScript strict, **PostgreSQL** via
Prisma (enums natifs), tests unitaires + e2e et CI.

**Démo en ligne :** <https://tache-kanban.vercel.app> · API : <https://kanban-api-18c5.onrender.com/api>
· Swagger : <https://kanban-api-18c5.onrender.com/docs>

> L'API est hébergée sur le plan gratuit de Render : après 15 min d'inactivité, le premier
> chargement peut prendre jusqu'à une minute le temps qu'elle se réveille.

![Stack](https://img.shields.io/badge/NestJS-11-e0234e) ![Stack](https://img.shields.io/badge/Next.js-15-000000) ![Stack](https://img.shields.io/badge/Prisma-6-2d3748) ![Stack](https://img.shields.io/badge/Zustand-5-8b5cf6)

---

## Sommaire

- [Démarrage rapide](#démarrage-rapide)
- [Scripts](#scripts)
- [Architecture](#architecture)
- [Stratégie et conformité](#stratégie-et-conformité)
- [API REST](#api-rest)
- [State management (Zustand)](#state-management-zustand)
- [Tests](#tests)
- [Variables d'environnement](#variables-denvironnement)
- [Déploiement](#déploiement)
- [Choix techniques](#choix-techniques)
- [Ce que je ferais avec plus de temps](#ce-que-je-ferais-avec-plus-de-temps)
- [Usage de l'IA](#usage-de-lia)
- [Temps passé](#temps-passé)

---

## Démarrage rapide

Prérequis : **Node.js ≥ 20.12** (testé avec Node 22), pnpm 9 (activé via corepack) et **Docker**
pour le PostgreSQL local. Un PostgreSQL 16+ déjà installé fonctionne aussi : il suffit d'ajuster
`DATABASE_URL`.

```bash
# 1. Activer pnpm (livré avec Node via corepack) et installer les dépendances
corepack enable
pnpm install

# 2. Démarrer PostgreSQL (port hôte 5433, volume persistant)
pnpm db:up

# 3. Créer les fichiers d'environnement
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# 4. Appliquer les migrations et insérer les données de démo
pnpm db:setup

# 5. Lancer l'API (http://localhost:3001) et le front (http://localhost:3000)
pnpm dev
```

Le port **5433** évite un conflit avec un PostgreSQL déjà présent sur le port standard 5432.
`pnpm db:down` arrête le conteneur ; les données restent dans le volume Docker.

- Interface : <http://localhost:3000>
- API : <http://localhost:3001/api>
- Documentation Swagger : <http://localhost:3001/docs>
- Santé API + PostgreSQL : <http://localhost:3001/api/health>

Le seed crée **4 utilisateurs** (Alice, Bruno, Chloé, David) et **6 tâches** réparties dans les
trois colonnes afin que le tableau soit immédiatement exploitable.

## Scripts

Tous les scripts se lancent depuis la racine.

| Commande        | Description                                         |
| --------------- | --------------------------------------------------- |
| `pnpm dev`      | Lance l'API et le front en parallèle (watch mode)   |
| `pnpm dev:api`  | API seule (`node --watch` + `ts-node`, port 3001)   |
| `pnpm dev:web`  | Front seul (`next dev`, port 3000)                  |
| `pnpm db:up`    | Démarre PostgreSQL via Docker Compose (port 5433)   |
| `pnpm db:down`  | Arrête le conteneur PostgreSQL                      |
| `pnpm db:setup` | `prisma generate` + migrations + seed               |
| `pnpm test`     | Tests unitaires API (Jest) **et** front (Vitest)    |
| `pnpm test:e2e` | Tests e2e de l'API (Jest + Supertest, schéma dédié) |
| `pnpm lint`     | ESLint sur les deux applications                    |
| `pnpm build`    | Build de production des deux applications           |

## Architecture

```
.
├── apps
│   ├── api                        # NestJS
│   │   ├── prisma
│   │   │   ├── migrations/        # migrations SQL versionnées (PostgreSQL)
│   │   │   ├── schema.prisma      # modèle User / Task + enums
│   │   │   └── seed.ts            # données de démonstration (idempotent)
│   │   ├── src
│   │   │   ├── config/            # validation des variables d'environnement au démarrage
│   │   │   ├── health/            # endpoint de santé API + PostgreSQL
│   │   │   ├── prisma/            # PrismaModule global + PrismaService
│   │   │   ├── tasks
│   │   │   │   ├── domain/        # enums + constantes métier (défauts, limites)
│   │   │   │   ├── dto/           # create / update / query (class-validator)
│   │   │   │   ├── entities/      # contrats de réponse (Swagger)
│   │   │   │   ├── tasks.controller.ts
│   │   │   │   ├── tasks.module.ts
│   │   │   │   ├── tasks.service.ts
│   │   │   │   └── tasks.service.spec.ts
│   │   │   ├── users/             # liste des membres de l'équipe
│   │   │   ├── app.module.ts
│   │   │   ├── app.setup.ts       # ValidationPipe, CORS, prefix /api (partagé avec les tests e2e)
│   │   │   └── main.ts
│   │   ├── scripts/run-e2e.mjs    # prépare le schéma de test puis lance Jest
│   │   └── test/tasks.e2e-spec.ts
│   └── web                        # Next.js App Router
│       ├── src
│       │   ├── app/               # layout + page unique + error boundary
│       │   ├── components
│       │   │   ├── board/         # Board, colonne, carte, filtres, modales
│       │   │   └── ui/            # Avatar, badge, modale, icônes… (présentation pure)
│       │   ├── lib/               # types alignés sur l'API, client HTTP, constantes
│       │   └── store/task-store.ts# store Zustand + sélecteurs
│       ├── vercel.json            # install filtrée pour le monorepo pnpm
│       └── vitest.config.mts
├── .github/workflows
│   └── ci.yml                     # lint + tests + build (service PostgreSQL)
├── docker-compose.yml             # PostgreSQL 16 local
├── render.yaml                    # Blueprint Render (API + PostgreSQL)
├── package.json                   # scripts racine
└── pnpm-workspace.yaml            # définition du monorepo pnpm
```

**Pourquoi un monorepo ?** Une seule commande d'installation, scripts cohérents, et surtout un
contrat API/UI facile à garder aligné. Le découpage `apps/*` laisse la porte ouverte à un
package `packages/shared` si le contrat grossit (voir « plus de temps »).

## Stratégie et conformité

### Stratégie retenue

- **Le contrat d'API est la référence** : DTO et entités Swagger décrivent les entrées/sorties ;
  les types de `apps/web/src/lib/types.ts` les reflètent. Le jour où le contrat grossit, un
  package partagé remplace cette duplication contrôlée.
- **Backend en couches minces** : controller HTTP → service métier → Prisma. Pas de clean
  architecture cérémonielle pour un domaine de cette taille : la logique reste testable sans
  HTTP, et les règles sont regroupées dans `TasksService` et les DTO.
- **Validation à la frontière + invariants en base** : `class-validator` pour les 400 lisibles,
  enums PostgreSQL natifs et clé étrangère pour empêcher les valeurs incohérentes, même en cas
  d'appel direct à la base.
- **Une seule source de vérité côté client** : Zustand porte les tâches, les utilisateurs, les
  filtres et l'état des modales. Les listes filtrées sont dérivées par sélecteur, jamais copiées.
- **Optimistic UI maîtrisée** : déplacement, assignation et suppression sont immédiats, puis
  confirmés ou annulés (rollback). Un verrou par tâche empêche deux mutations concurrentes de se
  contredire.
- **Qualité mesurable** : tests unitaires, e2e HTTP sur un schéma isolé, tests de composants,
  CI PostgreSQL, migrations versionnées, seed idempotent et healthcheck d'exploitation.

### Matrice de conformité au sujet

| Consigne                                               | Réalisation                                                                   |
| ------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Stack Next.js App Router, React, TypeScript, Zustand   | `apps/web`, page unique, store Zustand typé                                   |
| NestJS + TypeScript                                    | `apps/api`, modules `Tasks`, `Users`, `Prisma`, `Health`                      |
| Base relationnelle via Prisma (PostgreSQL)             | `schema.prisma`, migration, enums natifs                                      |
| CRUD tâches + changement de statut                     | `GET/POST/PATCH/DELETE /api/tasks`                                            |
| Utilisateurs en table, liés aux tâches, seedés         | `User` + `Task.assigneeId`, `prisma/seed.ts`                                  |
| Filtres statut / assigné, recherche titre              | query DTO + service + tests e2e (insensible à la casse)                       |
| Validation `class-validator` + `ValidationPipe` global | `app.setup.ts`, DTO, messages français, 400 lisibles                          |
| Codes 201 / 204 / 400 / 404                            | controller + tests e2e                                                        |
| CORS frontend                                          | origines configurables via `CORS_ORIGIN`                                      |
| ≥ 3 tests unitaires métier, ≥ 1 e2e                    | 19 tests unitaires API, 15 scénarios e2e                                      |
| Trois colonnes avec compteurs                          | `BoardColumn`, compteurs dérivés de la liste filtrée                          |
| Cartes titre / priorité / description / assigné        | `TaskCard`, avatar avec initiales                                             |
| Formulaire création/édition + validation client        | `TaskFormModal`, limites partagées avec l'API                                 |
| Changement de statut                                   | flèches ← / →, `moveTask` optimiste                                           |
| Suppression avec confirmation                          | `ConfirmDialog` + `deleteTask`                                                |
| Recherche + filtre assigné                             | `FiltersBar`, sélecteur `selectFilteredTasks`                                 |
| États chargement / erreur / vide                       | skeleton, bandeau avec « Réessayer », vides global, filtré et par colonne     |
| Zustand : tâches, users, filtres, modale               | store unique `task-store.ts`                                                  |
| Actions typées demandées                               | `fetchTasks`, `addTask`, `updateTask`, `moveTask`, `assignTask`, `deleteTask` |
| Tâches filtrées dérivées                               | `selectFilteredTasks`, aucun tableau dupliqué                                 |
| Mise à jour optimiste + rollback                       | tests store move / assign / delete                                            |
| Types alignés backend/frontend                         | types web + enums Prisma, documentés                                          |
| Mobile                                                 | grille responsive, modale plein écran en bas sur petit écran                  |
| ≥ 2 tests front                                        | 14 tests store + 10 tests composants                                          |
| README, `.env.example`, temps, IA                      | sections dédiées ci-dessous                                                   |
| Git lisible                                            | commits thématiques réguliers                                                 |

**Bonus livrés** : Swagger (`/docs`), CI GitHub Actions, Docker Compose (partiel : il lance
PostgreSQL, l'API et le front restent lancés par `pnpm dev`),
healthcheck `/api/health`, seed idempotent. **Bonus non retenus volontairement** : glisser-déposer
(les flèches couvrent le besoin avec moins de risque), persistance des filtres dans l'URL (le
store reste la source de vérité), préchargement Server Component (complexité d'hydratation),
Dockerfiles front/API (le compose PostgreSQL et la procédure de déploiement suffisent ici). Ces
choix privilégient un socle testé et explicable en entretien plutôt qu'une accumulation de
démos.

## API REST

Base URL : `http://localhost:3001/api`

| Méthode  | Route        | Description                              | Succès | Erreurs      |
| -------- | ------------ | ---------------------------------------- | ------ | ------------ |
| `GET`    | `/tasks`     | Liste des tâches (filtres + recherche)   | `200`  | `400`        |
| `POST`   | `/tasks`     | Crée une tâche                           | `201`  | `400`        |
| `GET`    | `/tasks/:id` | Détail d'une tâche                       | `200`  | `404`        |
| `PATCH`  | `/tasks/:id` | Met à jour partiellement (dont `status`) | `200`  | `400`, `404` |
| `DELETE` | `/tasks/:id` | Supprime une tâche                       | `204`  | `404`        |
| `GET`    | `/users`     | Liste des utilisateurs                   | `200`  | —            |
| `GET`    | `/users/:id` | Détail d'un utilisateur                  | `200`  | `404`        |
| `GET`    | `/health`    | Santé de l'API et de PostgreSQL          | `200`  | `503`        |

### Filtres de `GET /tasks`

| Query        | Exemple               | Effet                                                 |
| ------------ | --------------------- | ----------------------------------------------------- |
| `status`     | `?status=IN_PROGRESS` | Filtre par colonne (`TODO`, `IN_PROGRESS`, `DONE`)    |
| `assigneeId` | `?assigneeId=clx…`    | Tâches assignées à cet utilisateur                    |
| `unassigned` | `?unassigned=true`    | Tâches non assignées (incompatible avec `assigneeId`) |
| `search`     | `?search=api`         | Recherche par titre (insensible à la casse)           |

Les filtres sont combinables : `GET /api/tasks?status=TODO&assigneeId=…&search=doc`.

### Exemple

```bash
curl -X POST http://localhost:3001/api/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Préparer la démo","priority":"HIGH","assigneeId":"<id>"}'

curl "http://localhost:3001/api/tasks?status=TODO&search=demo"
```

Réponse (extrait) :

```json
{
  "id": "clx…",
  "title": "Préparer la démo",
  "description": null,
  "status": "TODO",
  "priority": "HIGH",
  "assignee": {
    "id": "clx…",
    "name": "Alice Martin",
    "email": "alice@kanban.dev",
    "avatarColor": "#6366f1"
  },
  "createdAt": "2026-12-02T10:00:00.000Z",
  "updatedAt": "2026-12-02T10:00:00.000Z"
}
```

### Validation & erreurs

`ValidationPipe` global avec `whitelist`, `forbidNonWhitelisted` et `transform` :

- propriétés inconnues → `400` (pas d'écriture silencieuse) ;
- titre obligatoire, 1 à 120 caractères (espaces supprimés) ;
- description ≤ 1000 caractères, nullable ;
- `status` / `priority` limités aux valeurs de l'enum ;
- `assigneeId` doit référencer un utilisateur existant → sinon `400` « Assigné inconnu » ;
- query params stricts : `unassigned` n'accepte que `true`/`false`, `assigneeId` vide est refusé ;
- ressources inexistantes → `404`.

Format d'erreur standard Nest :

```json
{
  "statusCode": 400,
  "message": ["le titre doit contenir entre 1 et 120 caractères"],
  "error": "Bad Request"
}
```

Le front concatène les messages tableau pour les afficher dans la modale / le bandeau d'erreur.

### Modèle de données

```
User 1 ──< Task
User(id, name, email unique, avatarColor, createdAt)
Task(id, title, description?, status, priority, assigneeId?, createdAt, updatedAt)
```

- `assigneeId` est nullable : une tâche peut n'être assignée à personne.
- `onDelete: SetNull` : supprimer un utilisateur ne casse pas ses tâches (pas d'écran de gestion
  des utilisateurs dans le périmètre, mais la règle évite les orphelins).
- `status` et `priority` sont des **enums PostgreSQL natifs** (`TaskStatus`, `TaskPriority`) :
  la base refuse toute valeur hors contrat, et les DTO réutilisent les enums générés par Prisma
  (source unique de vérité, documentée dans Swagger).
- Index sur `status` et `assigneeId` pour les filtres.

## State management (Zustand)

Un **store unique** (`src/store/task-store.ts`) porte :

- les données serveur : `tasks`, `users` ;
- l'état client : `filters`, `isLoading`, `isSaving`, `isFormOpen`, `editingTaskId`, `deleteTargetId`,
  `error`, `formError` ;
- les actions typées demandées : `fetchTasks`, `addTask`, `updateTask`, `moveTask`, `assignTask`,
  `deleteTask`, plus les actions de confort (`fetchInitialData`, filtres, modales).

**Pas de duplication de liste** : `tasks` est la seule source de vérité et
`selectFilteredTasks` dérive la liste visible à partir de `tasks + filters`. Les colonnes et
leurs compteurs sont calculés avec `useMemo` à partir de cette liste filtrée. `useShallow`
(Zustand v5) est utilisé pour éviter les re-rendus inutiles quand le sélecteur produit un
nouveau tableau. Même règle pour les modales : le store garde `editingTaskId` /
`deleteTargetId`, et `selectEditingTask` / `selectDeleteTarget` relisent la tâche à jour dans
`tasks` au lieu d'en conserver une copie.

**Optimistic UI** : `moveTask`, `assignTask` et `deleteTask` mettent à jour l'état immédiatement,
puis remplacent/annulent la modification avec la réponse de l'API. En cas d'échec, la valeur
précédente est restaurée et un bandeau d'erreur propose de réessayer. Toute la logique est
couverte par les tests du store (succès + rollback).

## Tests

| Suite            | Outil                    | Commande                             | Couverture                                                                                                                                                                                        |
| ---------------- | ------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API unitaire     | Jest                     | `pnpm --filter @kanban/api test`     | 19 tests : 13 sur `TasksService` (défauts, assigné inconnu, filtres, 404, désassignation, déplacement, suppression, course P2025) + 6 sur la configuration (PORT, URL PostgreSQL, CORS)           |
| API e2e          | Jest + Supertest         | `pnpm --filter @kanban/api test:e2e` | 15 scénarios HTTP réels sur un schéma PostgreSQL dédié : users, health, CRUD, validation 400, query params stricts, filtres contradictoires, recherche insensible à la casse, whitelist, 404, 204 |
| Front store      | Vitest                   | `pnpm --filter @kanban/web test`     | 14 tests : chargement initial, création, mise à jour, sélecteurs, rollback optimiste (move/assign/delete), verrou anti-course, messages d'erreur                                                  |
| Front composants | Vitest + Testing Library | idem                                 | 10 tests : carte (affichage, flèches, suppression, réassignation), formulaire (validation client, payload, erreur API), board (chargement → vide, erreur avec retry)                              |

```bash
pnpm test       # unitaires API + front
pnpm test:e2e   # e2e API (recrée le schéma PostgreSQL kanban_test)
```

Les tests e2e utilisent un **schéma PostgreSQL séparé** (`?schema=kanban_test`) recréé à chaque
run par `apps/api/scripts/run-e2e.mjs` (à partir de `DATABASE_URL`), afin de ne jamais toucher aux
données de développement du schéma `public`.

## Variables d'environnement

### `apps/api/.env` (voir `.env.example`)

| Variable       | Défaut                                                           | Description                                    |
| -------------- | ---------------------------------------------------------------- | ---------------------------------------------- |
| `PORT`         | `3001`                                                           | Port HTTP de l'API                             |
| `DATABASE_URL` | `postgresql://kanban:kanban@localhost:5433/kanban?schema=public` | Connexion PostgreSQL (schéma `public`)         |
| `CORS_ORIGIN`  | `http://localhost:3000`                                          | Origines autorisées, séparées par des virgules |

### `apps/web/.env.local` (voir `.env.example`)

| Variable              | Défaut                      | Description                                   |
| --------------------- | --------------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001/api` | Base URL de l'API consommée par le navigateur |

## Déploiement

Déploiement continu depuis GitHub : chaque push sur `main` lance la CI, puis Vercel (front)
et Render (API + PostgreSQL) se mettent à jour seuls.

**1. API + base sur Render** (Blueprint `render.yaml`)

1. Render → **New → Blueprint** → choisir le dépôt GitHub ;
2. laisser `CORS_ORIGIN` vide pour l'instant et valider : Render crée `kanban-api` et
   `kanban-db` ;
3. au démarrage, l'API applique les migrations, lance le **seed idempotent** (les 4
   utilisateurs existent dès le lancement, les tâches de démo ne sont créées que si la table est
   vide) puis démarre ;
4. vérifier `https://<api>.onrender.com/api/health` → `{"status":"ok","database":"up"}`.

**2. Front sur Vercel**

1. Vercel → **Add New → Project** → importer le dépôt, **Root Directory** = `apps/web` ;
2. ajouter `NEXT_PUBLIC_API_URL` = `https://<api>.onrender.com/api` (le build échoue avec un
   message explicite si elle manque ; `/api` et le slash final sont tolérés) ;
3. déployer et noter l'URL de production (`https://<projet>.vercel.app`).

**3. Relier les deux**

Dans Render → `kanban-api` → **Environment**, définir `CORS_ORIGIN` = l'URL Vercel (plusieurs
origines possibles, séparées par des virgules ; jamais `*` en production), puis enregistrer :
l'API redémarre.

**Bon à savoir**

- Le plan gratuit Render met l'API en veille après 15 min d'inactivité. Le premier appel la
  réveille (jusqu'à ~1 min) : l'interface affiche alors « Le serveur de démonstration se
  réveille… » au lieu d'échouer.
- La base PostgreSQL gratuite de Render expire au bout de 30 jours : la recréer (ou passer sur
  un plan payant) pour une démo durable.
- `autoDeployTrigger: checksPass` : Render ne redéploie l'API que si la CI GitHub est verte.

## Choix techniques

- **Monorepo pnpm workspaces** : installation et scripts uniques, contrat API/front au même endroit.
  Alternative (deux dossiers indépendants) plus simple mais duplique la configuration.
- **Architecture Nest « modules classiques »** : `TasksModule`, `UsersModule`, `PrismaModule`,
  `HealthModule`. Le controller ne fait que du HTTP, le service porte les règles métier, Prisma
  est injecté. Pour un domaine de cette taille, une clean architecture (use-cases, ports/adapters)
  ajouterait des couches sans bénéfice mesurable. La frontière service/controller laisse néanmoins
  la logique testable sans HTTP.
- **Validation au boundary** avec `class-validator` + DTO : les règles sont déclaratives,
  documentées par Swagger, et le service reste focalisé sur le métier. `whitelist` +
  `forbidNonWhitelisted` évitent les écritures accidentelles ; les conversions de query params
  sont explicites pour qu'une valeur invalide (`unassigned=maybe`) renvoie un 400 au lieu d'être
  silencieusement ignorée.
- **Configuration fail-fast** : `DATABASE_URL` doit être une URL PostgreSQL, `PORT` et
  `CORS_ORIGIN` sont validés au démarrage. Une mauvaise configuration échoue avant d'accepter du
  trafic, avec un message actionnable.
- **Santé observable** : `GET /api/health` vérifie l'API et la connexion PostgreSQL, ce qui donne
  un healthcheck utilisable par Docker, Render ou un load balancer.
- **Outillage backend minimal** : build avec `tsc`, dev avec `node --watch` + `ts-node`. Le Nest
  CLI n'apporte rien ici (webpack, schematics) et alourdit l'installation ; `tsc` compile bien
  `emitDecoratorMetadata`, donc l'injection de dépendances Nest fonctionne à l'identique.
- **Prisma + PostgreSQL** : enums natifs (intégrité au niveau base), migrations versionnées,
  requêtes typées et recherche `mode: 'insensitive'`. Docker Compose fournit une base locale
  reproductible sur le port 5433, sans dépendre d'une installation système. Le seed est idempotent
  (`upsert`), donc `db:setup` peut être rejoué sans doublons.
- **Zustand** plutôt que Redux/Context : API minimaliste, actions typées, pas de boilerplate,
  et sélecteurs performants. Le store reste la seule source de vérité côté client.
- **Filtrage côté client** : le board charge une fois les tâches puis filtre en mémoire, ce qui
  rend la recherche instantanée et évite des appels réseau à chaque frappe. L'API expose malgré
  tout les mêmes filtres (testés en e2e) pour un usage direct ou une future pagination.
- **Optimistic UI** : perception de rapidité immédiate, avec rollback explicite et message
  d'erreur ; un verrou par tâche évite qu'un double clic n'envoie deux transitions concurrentes
  et ne produise un état incohérent.
- **Tailwind CSS v4** : itération rapide, responsive mobile-first, aucun CSS mort.
- **Swagger** (`/docs`) : documentation vivante générée depuis les DTO et les décorateurs.
- **CI GitHub Actions** : lint, tests et build sur chaque push/PR, avec un service PostgreSQL 16
  et l'application des migrations (voir `.github/workflows/ci.yml`).

## Ce que je ferais avec plus de temps

1. **Glisser-déposer** avec `@dnd-kit` (bonus non requis, préféré un socle testé).
2. **Types réellement partagés** via `packages/shared` (enums + DTO), pour supprimer la
   duplication contrôlée entre `apps/api` et `apps/web`.
3. **Prefetch Server Component** : premier rendu du board sans écran de chargement, hydratation
   du store avec les données initiales.
4. **Pagination + tri serveur** (`?page`, `?sort=priority`) et virtualisation si le volume grandit.
5. **Dockerfiles API/web** (images de production) et environnement de preview par pull request.
6. **Auth légère** et gestion des utilisateurs (hors périmètre du sujet).
7. Tests e2e front (Playwright) sur le parcours complet création → déplacement → suppression.

## Usage de l'IA

Conformément au sujet, l'usage d'outils d'IA est **déclaré** : des assistants IA (OpenCode, puis Claude Code pour
l'audit final) ont été utilisés pour accélérer l'écriture du code, la configuration et la documentation. Chaque fichier a
été relu, exécuté et validé par les tests présents dans le dépôt. Les choix d'architecture et les
compromis sont assumés et explicités ci-dessus.

## Temps passé

Environ **6 h** : conception du modèle, des routes et de la stratégie (~45 min), API NestJS +
Prisma/PostgreSQL + tests (~2 h), interface Next.js/Zustand + responsive (~1 h 45), tests front,
audit de conformité et README (~1 h), renforcement (validation stricte, healthcheck, verrou
optimiste) et vérifications (~30 min).
