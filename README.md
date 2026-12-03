# Mini Kanban — test technique

Tableau de tâches Kanban (À faire / En cours / Terminé) avec une **API NestJS** et une
**interface Next.js + Zustand**. Monorepo pnpm workspaces, TypeScript strict, SQLite via Prisma,
tests unitaires + e2e.

![Stack](https://img.shields.io/badge/NestJS-11-e0234e) ![Stack](https://img.shields.io/badge/Next.js-15-000000) ![Stack](https://img.shields.io/badge/Prisma-6-2d3748) ![Stack](https://img.shields.io/badge/Zustand-5-8b5cf6)

---

## Sommaire

- [Démarrage rapide](#démarrage-rapide)
- [Scripts](#scripts)
- [Architecture](#architecture)
- [API REST](#api-rest)
- [State management (Zustand)](#state-management-zustand)
- [Tests](#tests)
- [Variables d'environnement](#variables-denvironnement)
- [Choix techniques](#choix-techniques)
- [Ce que je ferais avec plus de temps](#ce-que-je-ferais-avec-plus-de-temps)
- [Usage de l'IA](#usage-de-lia)
- [Temps passé](#temps-passé)

---

## Démarrage rapide

Prérequis : **Node.js ≥ 20** (testé avec Node 22) et pnpm 9 (activé via corepack).

```bash
# 1. Activer pnpm (livré avec Node via corepack) et installer les dépendances
corepack enable
pnpm install

# 2. Créer les fichiers d'environnement
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# 3. Créer la base SQLite, appliquer les migrations et insérer les données de démo
pnpm db:setup

# 4. Lancer l'API (http://localhost:3001) et le front (http://localhost:3000)
pnpm dev
```

- Interface : <http://localhost:3000>
- API : <http://localhost:3001/api>
- Documentation Swagger : <http://localhost:3001/docs>

Le seed crée **4 utilisateurs** (Alice, Bruno, Chloé, David) et **6 tâches** réparties dans les
trois colonnes afin que le tableau soit immédiatement exploitable.

## Scripts

Tous les scripts se lancent depuis la racine.

| Commande        | Description                                               |
| --------------- | --------------------------------------------------------- |
| `pnpm dev`      | Lance l'API et le front en parallèle (watch mode)         |
| `pnpm dev:api`  | API seule (`node --watch` + `ts-node`, port 3001)         |
| `pnpm dev:web`  | Front seul (`next dev`, port 3000)                        |
| `pnpm db:setup` | `prisma generate` + migrations + seed                     |
| `pnpm test`     | Tests unitaires API (Jest) **et** front (Vitest)          |
| `pnpm test:e2e` | Tests e2e de l'API (Jest + Supertest, base SQLite dédiée) |
| `pnpm lint`     | ESLint sur les deux applications                          |
| `pnpm build`    | Build de production des deux applications                 |

## Architecture

```
.
├── apps
│   ├── api                        # NestJS
│   │   ├── prisma
│   │   │   ├── migrations/        # migrations SQL versionnées
│   │   │   ├── schema.prisma      # modèle User / Task
│   │   │   └── seed.ts            # données de démonstration (idempotent)
│   │   ├── src
│   │   │   ├── config/            # validation des variables d'environnement au démarrage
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
│   │   └── test/tasks.e2e-spec.ts
│   └── web                        # Next.js App Router
│       ├── src
│       │   ├── app/               # layout + page unique + error boundary
│       │   ├── components
│       │   │   ├── board/         # Board, colonne, carte, filtres, modales
│       │   │   └── ui/            # Avatar, badge, modale, icônes… (présentation pure)
│       │   ├── lib/               # types alignés sur l'API, client HTTP, constantes
│       │   └── store/task-store.ts# store Zustand + sélecteurs
│       └── vitest.config.mts
├── .github/workflows/ci.yml       # lint + tests + build
├── package.json                   # scripts racine
└── pnpm-workspace.yaml            # définition du monorepo pnpm
```

**Pourquoi un monorepo ?** Une seule commande d'installation, scripts cohérents, et surtout un
contrat API/UI facile à garder aligné. Le découpage `apps/*` laisse la porte ouverte à un
package `packages/shared` si le contrat grossit (voir « plus de temps »).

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

### Filtres de `GET /tasks`

| Query        | Exemple               | Effet                                                        |
| ------------ | --------------------- | ------------------------------------------------------------ |
| `status`     | `?status=IN_PROGRESS` | Filtre par colonne (`TODO`, `IN_PROGRESS`, `DONE`)           |
| `assigneeId` | `?assigneeId=clx…`    | Tâches assignées à cet utilisateur                           |
| `unassigned` | `?unassigned=true`    | Tâches non assignées (incompatible avec `assigneeId`)        |
| `search`     | `?search=api`         | Recherche par titre (casse ignorée sur les caractères ASCII) |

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
- `status` et `priority` sont des **strings** : SQLite ne supporte pas les enums natifs, la
  contrainte est donc portée par class-validator (et documentée dans Swagger). Passer à
  PostgreSQL permettrait des enums Prisma sans changer le code applicatif.
- Index sur `status` et `assigneeId` pour les filtres.

## State management (Zustand)

Un **store unique** (`src/store/task-store.ts`) porte :

- les données serveur : `tasks`, `users` ;
- l'état client : `filters`, `isLoading`, `isSaving`, `isFormOpen`, `editingTask`, `deleteTarget`,
  `error`, `formError` ;
- les actions typées demandées : `fetchTasks`, `addTask`, `updateTask`, `moveTask`, `assignTask`,
  `deleteTask`, plus les actions de confort (`fetchInitialData`, filtres, modales).

**Pas de duplication de liste** : `tasks` est la seule source de vérité et
`selectFilteredTasks` dérive la liste visible à partir de `tasks + filters`. Les colonnes et
leurs compteurs sont calculés avec `useMemo` à partir de cette liste filtrée. `useShallow`
(Zustand v5) est utilisé pour éviter les re-rendus inutiles quand le sélecteur produit un
nouveau tableau.

**Optimistic UI** : `moveTask`, `assignTask` et `deleteTask` mettent à jour l'état immédiatement,
puis remplacent/annulent la modification avec la réponse de l'API. En cas d'échec, la valeur
précédente est restaurée et un bandeau d'erreur propose de réessayer. Toute la logique est
couverte par les tests du store (succès + rollback).

## Tests

| Suite            | Outil                    | Commande                             | Couverture                                                                                                                                                         |
| ---------------- | ------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| API unitaire     | Jest                     | `pnpm --filter @kanban/api test`     | 15 tests : 11 sur `TasksService` (défauts, assigné inconnu, filtres combinés, 404, désassignation, déplacement, suppression) + 4 sur la validation d'environnement |
| API e2e          | Jest + Supertest         | `pnpm --filter @kanban/api test:e2e` | 12 scénarios HTTP réels sur une base SQLite dédiée : users, CRUD, validation 400, filtres contradictoires, recherche, whitelist, 404, 204                          |
| Front store      | Vitest                   | `pnpm --filter @kanban/web test`     | 12 tests : chargement initial, création, mise à jour, sélecteurs, rollback optimiste (move/assign/delete), messages d'erreur                                       |
| Front composants | Vitest + Testing Library | idem                                 | 8 tests : carte (affichage, flèches, suppression, réassignation) et formulaire (validation client, payload, erreur API)                                            |

```bash
pnpm test       # unitaires API + front
pnpm test:e2e   # e2e API (recrée apps/api/prisma/test.db)
```

Les tests e2e utilisent une base séparée (`DATABASE_URL=file:./test.db`) recréée à chaque run,
afin de ne jamais toucher aux données de développement.

## Variables d'environnement

### `apps/api/.env` (voir `.env.example`)

| Variable       | Défaut                  | Description                                    |
| -------------- | ----------------------- | ---------------------------------------------- |
| `PORT`         | `3001`                  | Port HTTP de l'API                             |
| `DATABASE_URL` | `file:./dev.db`         | Chemin SQLite, relatif à `apps/api/prisma`     |
| `CORS_ORIGIN`  | `http://localhost:3000` | Origines autorisées, séparées par des virgules |

### `apps/web/.env.local` (voir `.env.example`)

| Variable              | Défaut                      | Description                                   |
| --------------------- | --------------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001/api` | Base URL de l'API consommée par le navigateur |

## Choix techniques

- **Monorepo pnpm workspaces** : installation et scripts uniques, contrat API/front au même endroit.
  Alternative (deux dossiers indépendants) plus simple mais duplique la configuration.
- **Architecture Nest « modules classiques »** : `TasksModule`, `UsersModule`, `PrismaModule`.
  Le controller ne fait que du HTTP, le service porte les règles métier, Prisma est injecté. Pour
  un domaine de cette taille, une clean architecture (use-cases, ports/adapters) ajouterait des
  couches sans bénéfice mesurable. La frontière service/controller laisse néanmoins la logique
  testable sans HTTP.
- **Validation au boundary** avec `class-validator` + DTO : les règles sont déclaratives,
  documentées par Swagger, et le service reste focalisé sur le métier. `whitelist` +
  `forbidNonWhitelisted` évitent les écritures accidentelles.
- **Outillage backend minimal** : build avec `tsc`, dev avec `node --watch` + `ts-node`. Le Nest
  CLI n'apporte rien ici (webpack, schematics) et alourdit l'installation ; `tsc` compile bien
  `emitDecoratorMetadata`, donc l'injection de dépendances Nest fonctionne à l'identique.
- **Prisma + SQLite** : zéro infrastructure pour le correcteur, migrations versionnées, passage
  trivial à PostgreSQL en changeant le provider. Le seed est idempotent (`upsert`), donc
  `db:setup` peut être rejoué sans doublons.
- **Zustand** plutôt que Redux/Context : API minimaliste, actions typées, pas de boilerplate,
  et sélecteurs performants. Le store reste la seule source de vérité côté client.
- **Filtrage côté client** : le board charge une fois les tâches puis filtre en mémoire, ce qui
  rend la recherche instantanée et évite des appels réseau à chaque frappe. L'API expose malgré
  tout les mêmes filtres (testés en e2e) pour un usage direct ou une future pagination.
- **Optimistic UI** : perception de rapidité immédiate, avec rollback explicite et message
  d'erreur ; c'est le comportement attendu d'un board Kanban.
- **Tailwind CSS v4** : itération rapide, responsive mobile-first, aucun CSS mort.
- **Swagger** (`/docs`) : documentation vivante générée depuis les DTO et les décorateurs.
- **CI GitHub Actions** : lint, tests, build sur chaque push/PR (voir `.github/workflows/ci.yml`).

## Ce que je ferais avec plus de temps

1. **Glisser-déposer** avec `@dnd-kit` (bonus non requis, préféré un socle testé).
2. **Types réellement partagés** via `packages/shared` (enums + DTO), pour supprimer la
   duplication contrôlée entre `apps/api` et `apps/web`.
3. **Prefetch Server Component** : premier rendu du board sans écran de chargement, hydratation
   du store avec les données initiales.
4. **Pagination + tri serveur** (`?page`, `?sort=priority`) et virtualisation si le volume grandit.
5. **Docker Compose** (API + web + PostgreSQL) et déploiement preview.
6. **Auth légère** et gestion des utilisateurs (hors périmètre du sujet).
7. Tests e2e front (Playwright) sur le parcours complet création → déplacement → suppression.

## Usage de l'IA

Conformément au sujet, l'usage d'outils d'IA est **déclaré** : un assistant IA (OpenCode) a été
utilisé pour accélérer l'écriture du code, la configuration et la documentation. Chaque fichier a
été relu, exécuté et validé par les tests présents dans le dépôt. Les choix d'architecture et les
compromis sont assumés et explicités ci-dessus.

## Temps passé

Environ **5 heures** : conception du modèle et des routes (~45 min), API NestJS + Prisma + tests
(~1 h 45), interface Next.js/Zustand + responsive (~1 h 45), tests front et README (~45 min).
