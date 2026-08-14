# Magic Inventory API

Backend para llevar registro de un inventario de cartas de Magic: The Gathering,
identificar cartas a partir de texto OCR (leído por la cámara del cliente móvil),
y trackear tendencia de precio a lo largo del tiempo.

## Arquitectura

Domain-Driven Design con tres capas:

```
src/
  domain/            # Entidades, value objects y puertos (interfaces) de repositorio.
                      # No depende de nada externo (ni Express, ni Prisma, ni Scryfall).
    catalog/          -> Card, Rarity, ManaColor, CardRepository
    inventory/         -> InventoryItem, CardCondition, InventoryRepository
    pricing/           -> PriceSnapshot, Money, PriceSnapshotRepository

  application/        # Casos de uso: orquestan dominio + puertos. Sin lógica de HTTP/SQL.
    catalog/           -> IdentifyCardUseCase, SearchCardsUseCase, GetCardDetailUseCase...
    inventory/          -> AddInventoryItemUseCase, ListInventoryUseCase...
    pricing/            -> SyncDailyPricesUseCase

  infrastructure/     # Implementaciones concretas de los puertos + entrada HTTP.
    persistence/prisma/ -> Prisma + PostgreSQL implementando los repositorios
    external/scryfall/  -> Cliente HTTP de la API de Scryfall + mapeo a entidades de dominio
    http/               -> Express: rutas, controladores, middleware
    jobs/               -> Cron diario de snapshots de precio

  container.ts        # Composition root: wiring manual de todas las dependencias
```

## Fuente de datos: Scryfall

[Scryfall](https://scryfall.com/docs/api) es gratuita, sin autenticación, y tiene
prácticamente todos los datos de cartas que necesitamos (nombre, colores, rareza,
expansión, imágenes, texto, y un precio "spot" del día). Lo único que Scryfall NO
da es tendencia histórica de precio — por eso el catálogo local guarda un
`PriceSnapshot` por carta y por día (`SyncDailyPricesUseCase`, corre a las 4am vía
`node-cron`), construyendo nuestra propia serie de tiempo con el correr de los días.

El catálogo local (`Card`) funciona como caché "cache-aside": cuando se identifica,
busca o agrega al inventario una carta que no está localmente, se trae de Scryfall
y se guarda. Esto evita tener que sincronizar las ~30k+ cartas que existen si el
usuario solo tiene unos cientos en su colección.

## Reconocimiento por cámara

La API **no** hace OCR ni visión por computadora — eso corre en el dispositivo
(recomendado: Apple Vision framework en el cliente iOS, es rápido y gratis).
El cliente manda el texto reconocido a `POST /cards/identify`, y el backend:

1. Le pide a Scryfall autocompletado sobre ese texto (ya hace fuzzy matching).
2. Trae la carta completa para cada nombre candidato y la cachea.
3. Rankea los candidatos por similitud contra el texto OCR original.
4. Devuelve la lista para que la app le muestre al usuario "¿es esta carta?"
   cuando la confianza no sea alta.

## Setup local

Requiere Node 22+ y PostgreSQL corriendo (local o vía `docker compose up db`).

```bash
cp .env.example .env   # ajustar DATABASE_URL / API_KEY si hace falta
npm install
npx prisma migrate dev
npm run dev
```

La API queda en `http://localhost:3000`. Todos los endpoints (excepto `/health`)
requieren el header `X-API-Key` con el valor de `API_KEY` en `.env`.

### Con Docker

```bash
docker compose up --build
```

## Deploy gratis (Neon + Render)

Ver [`DEPLOY.md`](DEPLOY.md) para los pasos completos. En resumen: Postgres en
[Neon](https://neon.tech) (gratis para siempre, scale-to-zero) y la API en
[Render](https://render.com) (gratis, 750h/mes, `render.yaml` en este repo
configura el deploy solo). El repo de la web (`magic-inventory-web`) sigue
corriendo en local por ahora.

## Endpoints principales

| Método | Ruta                        | Descripción                                              |
|--------|-----------------------------|-----------------------------------------------------------|
| POST   | `/cards/identify`           | Identifica una carta a partir de texto OCR                |
| GET    | `/cards?name=&colors=&rarity=&setCode=` | Busca en el catálogo (local, con fallback a Scryfall) |
| GET    | `/cards/:id`                 | Detalle de una carta + último precio conocido             |
| GET    | `/cards/:id/price-history`   | Serie histórica de precio (snapshots diarios)              |
| POST   | `/inventory`                 | Agrega copias de una carta al inventario                  |
| GET    | `/inventory?colors=&rarity=&setCode=&sortBy=` | Lista el inventario, filtrable/ordenable |
| PATCH  | `/inventory/:id`             | Actualiza cantidad, condición o notas de un ítem           |
| DELETE | `/inventory/:id`             | Elimina un ítem del inventario                             |
| GET    | `/inventory/value`           | Valor de mercado aproximado de todo el inventario          |

`sortBy` acepta `name`, `color`, `rarity`, `setCode`, `createdAt`.

## Próximos pasos sugeridos

- Cliente iOS (SwiftUI + Vision framework para el OCR de la cámara).
- Autenticación multi-usuario si en algún momento deja de ser un inventario personal.
- Reintentos/backoff en `SyncDailyPricesUseCase` si Scryfall empieza a fallar seguido.
