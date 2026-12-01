# Aldeia dos Livros — API

GraphQL API for a community library: the catalog, its physical copies, the readers, and the loans and returns between them. Operators run the library from a back office; readers sign up, browse the catalog and follow their own loans.

> **Demo project.** Aldeia dos Livros is a fictional library, made up to showcase this system. The name, readers and loans are invented, and it has no relation to any real library, shop or app.

- **Live demo:** https://demo.app.aldeiadoslivros.propertylab.cc. Sign in as reader `ana@teste.aldeia.dev`, password `Test@123`.
- **Frontend:** [aldeia-dos-livros-frontend](https://github.com/mateuswgoettems/aldeia-dos-livros-frontend) (Next.js)

## Stack

| | |
|---|---|
| Runtime | Node.js 22, TypeScript, NestJS 10 |
| API | GraphQL (Apollo Server 4, code-first) |
| Data | PostgreSQL 17 with Prisma 5 |
| Cache and auth state | Redis 7 |
| Files | Any S3-compatible store (SeaweedFS locally) |
| Observability | OpenTelemetry traces (OTLP), Pino logs, Apollo Studio usage reporting |
| Tests | Jest: unit tests and end-to-end tests against real Postgres and Redis |

## How it fits together

```mermaid
flowchart LR
  B[Browser] -->|GraphQL| API
  B -->|presigned PUT / public GET| S3[(S3 bucket: covers)]
  W[Next.js server] -->|GraphQL + visitor IP| API
  API --> PG[(PostgreSQL)]
  API --> R[(Redis)]
  API -->|sign URLs, verify uploads| S3
  API -.->|traces| OTel[OTLP collector]
  API -.->|usage| Studio[Apollo Studio]
```

The browser talks to the API directly. Login, signup and token refresh go through the Next.js server instead, so the refresh token can live in an `httpOnly` cookie. Cover images never pass through the API: it signs a short-lived upload URL, the browser PUTs the file straight to the bucket, and the API checks the stored object before attaching it.

### Domain

- **Publication:** a title in the catalog, with its type (book, magazine, comic, ...), authors and their roles, and an optional cover.
- **Copy:** one physical item of a publication, with its own code and status (`AVAILABLE`, `BORROWED`, `MAINTENANCE`, `DAMAGED`).
- **User:** a reader (student, professor or staff). An operator can revoke one, and a revoked user cannot borrow.
- **Operator:** staff who lend and receive books. Every loan and return records which operator handled it, taken from the session, never from the input.
- **Loan** and **Return:** a copy lent to a user until an expected date, then given back. A loan is overdue once that date has passed in the library's timezone (America/Sao_Paulo).

Records are soft-deleted, so history survives removals.

## Design notes

A few decisions that are easy to miss in the code:

- **No double lending.** A loan claims its copy with a conditional update (`AVAILABLE → BORROWED`) inside the transaction. If two operators lend the same copy at once, only one claim succeeds. Reading the status first and updating after would let both through.
- **Sessions you can end.**
  - Access tokens last 15 minutes. Refresh tokens rotate on every use, and each refresh token works once: if a spent one comes back, it may have leaked, so the whole session ends.
  - Logout revokes only that device's session.
  - Changing the password revokes every other session on the account; the device that changed it gets a fresh pair of tokens.
  - Every request rechecks the account, so a revoked user or a changed role takes effect at once, not when the token expires.
- **Login abuse.**
  - Five failed attempts per email and address lock that pair out for 15 minutes. Locking per pair means an attacker on another address cannot lock the owner out.
  - Unknown emails count too, and they cost the same bcrypt work as a wrong password, so neither the response nor its timing reveals which accounts exist.
  - Auth mutations are also rate-limited per visitor address.
- **The real visitor address.** Calls that come through the Next.js server would all share its address. The frontend forwards the visitor's IP with a shared secret (`INTERNAL_PROXY_SECRET`), and the API trusts that only when the secret matches. In production the API refuses to start without the secret, so rate limiting cannot be silently off.
- **GraphQL hardening.**
  - Query depth and the number of root fields per operation are capped, so a single request cannot fan out into thousands of database queries.
  - Introspection is off by default, and Apollo's CSRF prevention is on.
  - Error codes keep the HTTP meaning (`NOT_FOUND`, `TOO_MANY_REQUESTS`) instead of collapsing into `INTERNAL_SERVER_ERROR`.
- **Uploads are verified, not trusted.** After the browser's PUT, the API checks that the object exists and is at most 5 MB before it becomes the cover. The old cover is deleted only after the new one is in place.

## Getting started

Prerequisites: Node.js 22, Corepack (`corepack enable`) and Docker.

```bash
cp .env.example .env    # local defaults that match docker-compose
docker compose up -d    # Postgres, Redis, and SeaweedFS with the covers bucket
yarn install
npx prisma migrate deploy
yarn seed               # operator admin@biblioteca.local / Change@Me1 and the publication types
yarn start:dev          # http://localhost:3000/graphql
```

For a populated catalog, run `SEED_SAMPLE_DATA=true yarn seed` instead. It adds 30 publications with covers, copies, four readers (password `Test@123`; `diego@teste.aldeia.dev` is revoked) and a few loans. The seed refuses to add sample data when `NODE_ENV=production`.

To explore the schema in Apollo Sandbox, set `GRAPHQL_INTROSPECTION=true` and `GRAPHQL_CSRF_PREVENTION=false` in your local `.env` only.

Health check: `GET /health` (database and Redis).

## Configuration

Every variable is documented in [`.env.example`](.env.example). The app refuses to start without the required ones, and production adds a few more:

- `TRUST_PROXY_HOPS`: the number of proxies in front of the API.
- `INTERNAL_PROXY_SECRET`: the same value as in the frontend.
- `CORS_ORIGINS`: the browser origins allowed to call the API.
- HTTPS URLs for the public storage endpoints.

## Scripts

| Command | What it does |
|---|---|
| `yarn start:dev` | API in watch mode |
| `yarn build` / `yarn start:prod` | Compile to `dist/` and run it |
| `yarn test` | Unit tests |
| `yarn test:e2e` | End-to-end tests (see below) |
| `yarn test:cov` | Unit tests with coverage |
| `yarn lint` / `yarn lint:check` | ESLint, fixing or failing on warnings |
| `yarn seed` | Operator, publication types and optionally sample data |
| `yarn schema:emit` | Build, then write the GraphQL schema to `src/schema.gql` |

### End-to-end tests

They run the real app against Postgres and Redis. With `docker compose up -d` running:

```bash
docker exec aldeia-postgres createdb -U nestjs aldeia_dos_livros_test
cp .env.test.example .env.test
npx dotenv -e .env.test -- npx prisma migrate deploy
yarn test:e2e
```

## CI

GitHub Actions on every pull request:

- **Lint, unit and end-to-end tests:** the end-to-end tests run against Postgres and Redis service containers.
- **Coverage report.**
- **Schema:**
  - type-checks and builds the app, then emits the schema from the compiled code, so it matches what the server serves;
  - each branch has its own Apollo Studio variant: `dev` → `@dev`, `main` → `@demo`, the variant that receives real traffic;
  - on pull requests, runs `rover graph check` against the variant of the base branch, so a change that would break operations clients actually send fails the PR;
  - on merges, publishes to that variant. After publishing `@dev`, it asks the frontend repo to open a PR with the new schema and regenerated types.

## Deployment

[`docker/Dockerfile`](docker/Dockerfile) builds a production image that runs as a non-root user. Run `prisma migrate deploy` before starting it.

## Project layout

```
src/
  <domain>/            auth, user, operator, publication, publication-type,
                       author, copy, loan, return, stats
    application/       services: business rules and Prisma access
    presentation/      GraphQL resolvers, inputs and object types
  common/              guards, decorators, pagination, GraphQL limits, client IP
  infrastructure/      Prisma, Redis, the seed script
  storage/             S3 client: presigned uploads, object checks
  health/              /health
  observability.ts     OpenTelemetry setup, loaded before the app
prisma/                schema and migrations
test/                  end-to-end tests
```
