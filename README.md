# 🧙 Magic Inventory API

Backend for **Magic Inventory**, a multi-user web app for *Magic: The Gathering* players:
collection tracking, wishlist, deck building (Standard and Commander), Commander precon
import, daily price history, card recognition from photos and real-time multiplayer
matches.

Built with **Node.js + TypeScript, Express, Prisma and PostgreSQL**, following
**Domain-Driven Design**.

> 🤖 **Built with AI-assisted development (Claude Code).** I defined the initial architecture and patterns (DDD, ports and adapters), and I decide every feature and test the result; the code itself is AI-generated.

🔗 **Live API:** `https://magic-inventory-api.onrender.com`
🔗 **Web client:** [magic-inventory-web](https://github.com/arxeus99/magic-inventory-web)

---

## 📑 Contents

- [✨ Highlights](#-highlights)
- [🏗️ Architecture](#️-architecture)
- [🔑 Authentication and roles](#-authentication-and-roles)
- [🔮 Data sources and pricing](#-data-sources-and-pricing)
- [📸 Card recognition](#-card-recognition)
- [🃏 Decks, wishlist and precons](#-decks-wishlist-and-precons)
- [⚔️ Real-time multiplayer](#️-real-time-multiplayer)
- [🚀 Running locally](#-running-locally)
- [☁️ Deployment](#️-deployment)
- [🌐 Endpoints](#-endpoints)

---

## ✨ Highlights

- **DDD with ports and adapters**: the domain knows nothing about Express, Prisma or
  external APIs; everything is wired by hand in a single composition root.
- **Google sign-in + JWT sessions**, per-user data and an admin role.
- **Server-authoritative multiplayer** over Socket.IO, reusing the same use cases as
  the REST API.
- **Photo recognition with perceptual hashing** (dHash with `sharp`) plus an OCR-based
  fallback.
- **Own price history**: a nightly job stores daily price snapshots, since the card API
  only gives today's price.
- **Validation with Zod** for environment variables and incoming match actions.

---

## 🏗️ Architecture

```
src/
  domain/            # 🧠 Entities, value objects and ports (interfaces). No framework code.
    auth/            → User, UserRepository, TokenService, GoogleIdTokenVerifier
    catalog/         → Card, Legality, ManaColor, Rarity, CardType, ImageHasher, ...
    inventory/       → InventoryItem, CardCondition, InventoryRepository
    wishlist/        → WishlistItem, WishlistRepository
    deck/            → Deck, DeckFormat, DeckValidationService, DeckRepository
    precon/          → PreconDeck, PreconDeckRepository
    pricing/         → PriceSnapshot, Money, PriceSnapshotRepository
    match/           → Match, MatchAction, MatchPlayerState, MatchRepository

  application/       # ⚙️ Use cases: orchestrate domain + ports, no HTTP/SQL logic.
    auth/, catalog/, inventory/, wishlist/, deck/, precon/, pricing/, match/

  infrastructure/    # 🔌 Adapters
    persistence/prisma/  → Prisma + PostgreSQL repositories
    external/scryfall/   → Scryfall client + mapping to domain entities
    external/mtgjson/    → MTGJSON client (Commander precons)
    external/imaging/    → perceptual hashing with sharp
    security/            → JWT issuing/verification, Google ID token verification
    http/                → Express routes, controllers, middleware
    realtime/            → Socket.IO server for live matches
    jobs/                → nightly price snapshot cron

  shared/            # Errors, validation schemas, small utilities (fuzzy match, Hamming distance)
  container.ts       # 🧩 Composition root: manual dependency wiring (no DI framework)
```

Each use case depends only on **ports** defined in `domain/`, never on a concrete
implementation. Swapping Prisma, Scryfall or the transport (HTTP vs. WebSocket) doesn't
touch the domain.

---

## 🔑 Authentication and roles

- **Sign in with Google only**: the web client sends Google's ID token to
  `POST /auth/google`; the API verifies it with `google-auth-library`, creates or links
  the user and returns its own **JWT**.
- Every user-data route requires `Authorization: Bearer <token>`. Inventory, wishlist,
  decks and matches belong to each user; the card catalog, prices and precons are shared.
- **Admins** are defined by the `ADMIN_EMAILS` variable and can list and delete users.
- Operational endpoints (manual price sync, image hash backfill) are protected by a
  separate server-side **API key** (`X-API-Key`). It is never shipped to the browser.

---

## 🔮 Data sources and pricing

- **[Scryfall](https://scryfall.com/docs/api)** — card data, images, legalities and the
  daily price (USD/EUR). The local `Card` table works as a **cache-aside** cache: cards are
  fetched and stored the first time they're needed instead of syncing the whole catalog.
- **Daily price snapshots** — `SyncDailyPricesUseCase` runs every night at 4am
  (`node-cron`) and stores one `PriceSnapshot` per card per day, building a price history
  that Scryfall doesn't provide.
- **[MTGJSON](https://mtgjson.com/api/v5/)** — official Commander precon decklists, each
  card already linked to its Scryfall id, so imports need no fuzzy matching.

---

## 📸 Card recognition

Two complementary paths:

1. **By photo** — `POST /cards/recognize` receives an image (`multer`, in memory), computes
   a 64-bit **perceptual hash** (dHash with `sharp`) and ranks cached cards by
   **Hamming distance**, returning candidates with a confidence score. Hashes for cached
   cards are computed on the fly and can be backfilled with
   `POST /admin/backfill-image-hashes`.
2. **By text** — the web client runs **OCR in the browser** (`tesseract.js`) on the card
   name and sends the text to `POST /cards/identify`, which uses Scryfall's fuzzy
   autocomplete and ranks candidates by similarity.

---

## 🃏 Decks, wishlist and precons

- **Decks**: Standard (60+ cards, max 4 copies) and Commander (exactly 100, singleton,
  color identity, legendary commander, banned list). All legality checks read
  `Card.legalities` from Scryfall, never hard-coded lists. Decks also expose the
  **tokens** their cards can create.
- **Wishlist**: cards you want but don't own yet, movable to the collection once acquired.
- **Precons**: search and import an official Commander precon as a new deck, and later
  **diff** your modified deck against the original list.

---

## ⚔️ Real-time multiplayer

- Players create a match, share its **code**, join with one of their decks and start.
- The **server owns the game state** (library, hand, battlefield, life…), so each player
  only sees their own hand and library.
- **Socket.IO** authenticates with the same JWT and lets clients join a match room, send
  actions (validated with Zod) and receive state updates live. The socket is just another
  transport over the same `ApplyMatchActionUseCase` used by the REST endpoints.

---

## 🚀 Running locally

Requires **Node 22+** and **PostgreSQL** (local or via `docker compose up db`).

```bash
cp .env.example .env
npm install
npx prisma migrate dev
npm run dev
```

Environment variables (validated with Zod at startup):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` / `DIRECT_URL` | PostgreSQL connection (pooled / direct for migrations) |
| `JWT_SECRET` | Secret used to sign session tokens (16+ characters) |
| `GOOGLE_CLIENT_ID` | OAuth client ID from Google Cloud Console (same as the web client) |
| `API_KEY` | Key for the operational `/admin` endpoints |
| `ADMIN_EMAILS` | Comma-separated admin emails (optional) |
| `SCRYFALL_BASE_URL`, `PORT` | Optional, with defaults |

The API listens on `http://localhost:3000`.

### 🐳 With Docker

```bash
docker compose up --build
```

---

## ☁️ Deployment

Runs on **Render** (free plan) with **Neon** serverless PostgreSQL. The
[`render.yaml`](render.yaml) blueprint builds the app and runs `prisma migrate deploy` on
every deploy; `API_KEY` and `JWT_SECRET` are generated by Render. See
[`DEPLOY.md`](DEPLOY.md) for the step-by-step guide.

---

## 🌐 Endpoints

All routes except `/health` and `POST /auth/google` require a JWT.

| Area | Routes |
|---|---|
| Auth | `POST /auth/google`, `GET /auth/me` |
| Cards | `POST /cards/identify`, `POST /cards/recognize`, `GET /cards`, `GET /cards/printings`, `GET /cards/autocomplete`, `GET /cards/oracle/:oracleId/ownership`, `GET /cards/:id`, `GET /cards/:id/price-history` |
| Inventory | `POST /inventory`, `GET /inventory`, `GET /inventory/value`, `GET /inventory/sets`, `PATCH /inventory/:id`, `DELETE /inventory/:id` |
| Wishlist | `POST /wishlist`, `GET /wishlist`, `PATCH /wishlist/:id`, `DELETE /wishlist/:id`, `POST /wishlist/:id/move-to-collection` |
| Decks | `POST /decks`, `GET /decks`, `GET /decks/:id`, `GET /decks/:id/precon-diff`, `GET /decks/:id/tokens`, `PATCH /decks/:id`, `DELETE /decks/:id`, `POST /decks/:id/cards`, `PATCH /decks/:id/cards/:cardId`, `DELETE /decks/:id/cards/:cardId` |
| Precons | `GET /precon-decks/search`, `GET /precon-decks/:id`, `POST /precon-decks/:id/import` |
| Matches | `POST /matches`, `POST /matches/join`, `GET /matches/:id`, `POST /matches/:id/start`, `POST /matches/:id/actions`, `GET /matches/:id/peek` |
| Admin (users) | `GET /admin/users`, `DELETE /admin/users/:id` — JWT + admin role |
| Admin (ops) | `POST /admin/sync-prices`, `POST /admin/backfill-image-hashes` — `X-API-Key` |
