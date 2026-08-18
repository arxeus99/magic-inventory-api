# 🧙 Magic Inventory API

Backend de **Magic Inventory**: una herramienta personal para llevar el registro de una
colección de cartas de *Magic: The Gathering* — inventario, lista de deseos, construcción
de mazos (Standard y Commander), importación de mazos preconstruidos de Commander, y
seguimiento de la tendencia de precio de cada carta a lo largo del tiempo.

🔗 **API en producción:** `https://magic-inventory-api.onrender.com`
🔗 **Repo de la web:** [magic-inventory-web](https://github.com/arxeus99/magic-inventory-web)

---

## 📑 Índice

- [🏗️ Arquitectura](#️-arquitectura)
- [🔮 Fuentes de datos](#-fuentes-de-datos)
- [📸 Reconocimiento de cartas](#-reconocimiento-de-cartas)
- [🃏 Mazos y lista de deseos](#-mazos-y-lista-de-deseos)
- [🚀 Puesta en marcha local](#-puesta-en-marcha-local)
- [☁️ Deploy](#️-deploy)
- [🌐 Endpoints](#-endpoints)
- [🔑 Autenticación](#-autenticación)
- [🗺️ Próximos pasos](#️-próximos-pasos)

---

## 🏗️ Arquitectura

El backend sigue **Domain-Driven Design** con tres capas bien separadas:

```
src/
  domain/            # 🧠 Entidades, value objects y puertos (interfaces).
                      #    No depende de nada externo: ni Express, ni Prisma, ni Scryfall.
    catalog/           → Card, Legality, ManaColor, CardRepository
    inventory/          → InventoryItem, CardCondition, InventoryRepository
    wishlist/            → WishlistItem, WishlistRepository
    deck/                → Deck, DeckFormat, DeckValidationService
    precon/               → PreconDeck, PreconDeckRepository
    pricing/               → PriceSnapshot, Money, PriceSnapshotRepository

  application/        # ⚙️ Casos de uso: orquestan dominio + puertos, sin lógica de HTTP/SQL.
    catalog/, inventory/, wishlist/, deck/, precon/, pricing/

  infrastructure/     # 🔌 Implementaciones concretas de los puertos + entrada HTTP.
    persistence/prisma/  → Prisma + PostgreSQL implementando los repositorios
    external/scryfall/    → Cliente HTTP de Scryfall + mapeo a entidades de dominio
    external/mtgjson/      → Cliente HTTP de MTGJSON (mazos preconstruidos de Commander)
    http/                    → Express: rutas, controladores, middleware
    jobs/                     → Cron diario de snapshots de precio

  container.ts        # 🧩 Composition root: wiring manual de todas las dependencias (sin
                       #    framework de DI)
```

Cada caso de uso depende solo de **puertos** (interfaces definidas en `domain/`), nunca
de una implementación concreta — así el dominio no sabe que existe Prisma o Scryfall.

---

## 🔮 Fuentes de datos

### Scryfall — catálogo de cartas

[Scryfall](https://scryfall.com/docs/api) es gratuita, sin autenticación, y tiene
prácticamente todo lo que necesitamos: nombre, colores, rareza, expansión, imágenes,
texto de reglas, legalidades por formato y un precio "spot" del día (USD y EUR). Lo
único que **no** da es tendencia histórica de precio.

El catálogo local (`Card`) funciona como caché *cache-aside*: cuando se identifica,
busca o agrega al inventario una carta que no está localmente, se trae de Scryfall y se
guarda. Esto evita sincronizar las +30.000 cartas que existen cuando el usuario solo
tiene unos cientos en su colección.

### Snapshots de precio propios

Como Scryfall no ofrece histórico, `SyncDailyPricesUseCase` corre cada noche (`node-cron`,
4am) y guarda un `PriceSnapshot` por carta y por día — así se construye una serie de
tiempo propia con el correr de los días, tanto en USD como en EUR.

### MTGJSON — mazos preconstruidos de Commander

Scryfall no modela el concepto de "mazo preconstruido". [MTGJSON](https://mtgjson.com/api/v5/)
sí lo hace, y cada carta de su decklist ya trae su `scryfallId` exacto — así que importar
un precon no necesita fuzzy-matching: se resuelve carta por carta contra Scryfall y se
crea un `Deck` real con todo su contenido.

---

## 📸 Reconocimiento de cartas

La API **no** hace OCR — eso corre en el propio navegador del cliente web
(`tesseract.js`, vía WebAssembly, sin round-trip al servidor). El cliente manda el
texto ya reconocido a `POST /cards/identify`, y el backend:

1. Le pide a Scryfall autocompletado sobre ese texto (ya hace fuzzy matching).
2. Trae la carta completa para cada nombre candidato y la cachea.
3. Rankea los candidatos por similitud contra el texto OCR original.
4. Devuelve la lista para que la app muestre "¿es esta carta?" cuando la confianza
   no sea alta.

---

## 🃏 Mazos y lista de deseos

- **Mazos** (`Deck`): soporta los formatos **Standard** (60+ cartas, máximo 4 copias por
  nombre, legalidad de rotación actual) y **Commander** (100 cartas exactas incluyendo
  comandante, singleton salvo tierras básicas, comandante legendario o con permiso
  explícito, identidad de color, lista de cartas baneadas). Toda la validación de
  legalidad/baneo lee `Card.legalities` (viene de Scryfall), nunca listas hardcodeadas.
- **Lista de deseos** (`WishlistItem`, "buscados"): cartas que el usuario quiere pero
  todavía no posee. Al añadir una carta a un mazo que no está en la colección, la API
  expone `GET /cards/oracle/:oracleId/ownership` para que el cliente pregunte si
  añadirla a la colección o a la lista de deseos.
- **Importación de precons**: `POST /precon-decks/:id/import` crea un mazo completo a
  partir de un preconstruido de Commander y devuelve qué cartas no están todavía en la
  colección, para resolverlas en bloque desde el cliente.

---

## 🚀 Puesta en marcha local

Requiere **Node 22+** y **PostgreSQL** corriendo (local o vía `docker compose up db`).

```bash
cp .env.example .env   # ajustar DATABASE_URL / API_KEY si hace falta
npm install
npx prisma migrate dev
npm run dev
```

La API queda escuchando en `http://localhost:3000`. Todos los endpoints (excepto
`/health`) requieren el header `X-API-Key` con el valor de `API_KEY` en `.env`.

### 🐳 Con Docker

```bash
docker compose up --build
```

---

## ☁️ Deploy

La API corre en producción sobre **Neon** (PostgreSQL gratis, *scale-to-zero*) +
**Render** (gratis, 750h/mes). El archivo [`render.yaml`](render.yaml) de este repo
configura el deploy como blueprint, corriendo `prisma migrate deploy` en cada push a
`main`. Ver [`DEPLOY.md`](DEPLOY.md) para los pasos completos paso a paso.

> 💡 Después de agregar un campo nuevo a `Card` (p. ej. legalidades), conviene forzar
> `POST /admin/sync-prices` en vez de esperar al cron nocturno — así se rellena el dato
> también en las cartas ya cacheadas.

---

## 🌐 Endpoints

### Cartas

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/cards/identify` | Identifica una carta a partir de texto OCR |
| `GET` | `/cards?name=&colors=&rarity=&setCode=` | Busca en el catálogo (local, con fallback a Scryfall) |
| `GET` | `/cards/printings?name=` | Lista todas las impresiones/ediciones de una carta |
| `GET` | `/cards/oracle/:oracleId/ownership` | Cuántas copias posee el usuario (cualquier edición) |
| `GET` | `/cards/:id` | Detalle de una carta + último precio conocido |
| `GET` | `/cards/:id/price-history` | Serie histórica de precio (snapshots diarios) |

### Inventario

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/inventory` | Agrega copias de una carta al inventario |
| `GET` | `/inventory?name=&colors=&rarity=&setCode=&sortBy=&limit=&offset=` | Lista el inventario — filtrable, ordenable y paginado |
| `GET` | `/inventory/value` | Valor de mercado aproximado de todo el inventario (USD y EUR) |
| `GET` | `/inventory/sets` | Expansiones distintas presentes en el inventario |
| `PATCH` | `/inventory/:id` | Actualiza cantidad, edición o notas de un ítem |
| `DELETE` | `/inventory/:id` | Elimina un ítem del inventario |

`sortBy` acepta `name`, `color`, `rarity`, `setCode`, `createdAt`.

### Lista de deseos ("buscados")

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/wishlist` | Añade una carta a la lista de deseos |
| `GET` | `/wishlist` | Lista la lista de deseos |
| `PATCH` | `/wishlist/:id` | Actualiza cantidad o notas |
| `DELETE` | `/wishlist/:id` | Quita una carta de la lista |
| `POST` | `/wishlist/:id/move-to-collection` | La mueve al inventario (ya conseguida) |

### Mazos

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/decks` | Crea un mazo vacío (`standard` o `commander`) |
| `GET` | `/decks` | Lista los mazos |
| `GET` | `/decks/:id` | Detalle de un mazo + validación de legalidad + valor total |
| `PATCH` | `/decks/:id` | Renombra o cambia el comandante |
| `DELETE` | `/decks/:id` | Elimina un mazo |
| `POST` | `/decks/:id/cards` | Añade una carta al mazo |
| `PATCH` | `/decks/:id/cards/:cardId` | Cambia la cantidad de una carta en el mazo |
| `DELETE` | `/decks/:id/cards/:cardId` | Quita una carta del mazo |

### Mazos preconstruidos de Commander

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/precon-decks/search?q=` | Busca precons de Commander por nombre |
| `GET` | `/precon-decks/:id` | Detalle de un precon (comandante + lista de cartas) |
| `POST` | `/precon-decks/:id/import` | Importa el precon completo como un mazo nuevo |

### Administración

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/admin/sync-prices` | Dispara manualmente la sincronización diaria de precios/datos |

---

## 🔑 Autenticación

Un único API key vía header `X-API-Key` — sin cuentas ni multiusuario, pensado para
una colección personal. El key viaja también desde el navegador (visible en devtools):
un compromiso aceptable para este caso de uso, pero no es seguridad real de cara a
un uso multiusuario.

---

## 🗺️ Próximos pasos

- App **React Native** reutilizando `magic-inventory-web/src/lib/api/` tal cual.
- Más formatos de mazo si hace falta (`DeckFormat` ya está pensado como una unión
  pequeña y extensible, no hardcodeada a Standard/Commander para siempre).
- Reintentos/backoff en `SyncDailyPricesUseCase` si Scryfall empieza a fallar seguido.
- Dominio propio si se quiere dejar atrás el subdominio gratuito de Render.
