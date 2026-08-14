# Deploy gratuito: Neon + Render

Estos pasos requieren crear cuentas — eso lo tenés que hacer vos (yo no puedo crear
cuentas en tu nombre). Una vez que tengas las credenciales, avisame y termino de
conectar todo.

## 1. Base de datos en Neon (gratis, sin expiración)

1. Andá a [neon.tech](https://neon.tech) y creá una cuenta gratis (podés usar tu
   cuenta de GitHub para entrar más rápido).
2. Creá un proyecto nuevo, por ejemplo `magic-inventory`.
3. En el dashboard del proyecto, buscá "Connection Details" / "Connection string".
   Vas a ver dos variantes:
   - **Pooled connection** (el host tiene `-pooler` en el nombre) → esta es tu `DATABASE_URL`.
   - **Direct connection** (sin `-pooler`) → esta es tu `DIRECT_URL`.
4. Guardá las dos, las vas a necesitar en el paso 3.

## 2. Subir el código a GitHub

Esto lo hacemos juntos cuando confirmes nombre y visibilidad del repo (ver el chat).

## 3. API en Render (gratis, 750h/mes, se duerme tras 15 min sin uso)

1. Andá a [render.com](https://render.com) y creá una cuenta gratis (podés entrar
   con GitHub).
2. "New" → "Blueprint" → conectá tu repo `magic-inventory-api` de GitHub. Render
   detecta automáticamente el archivo `render.yaml` de este repo y configura el
   servicio solo.
3. Cuando te pida las env vars marcadas `sync: false`, pegá:
   - `DATABASE_URL` → la pooled connection string de Neon (paso 1)
   - `DIRECT_URL` → la direct connection string de Neon (paso 1)
4. Deploy. Render va a correr `prisma migrate deploy` automáticamente antes de
   arrancar el servidor (ver `startCommand` en `render.yaml`), así que las tablas
   se crean solas la primera vez.
5. Cuando termine, Render te da una URL pública tipo
   `https://magic-inventory-api.onrender.com` con HTTPS incluido. Guardala.
6. La API key para llamar a la API es la que Render generó automáticamente para
   la variable `API_KEY` (Render → tu servicio → Environment → ahí la podés ver).

## 4. Conectar la web al API deployado

En `magic-inventory-web/.env`, cambiar:

```
VITE_API_BASE_URL="https://magic-inventory-api.onrender.com"
VITE_API_KEY="<la API_KEY que generó Render>"
```

La web sigue corriendo en tu máquina (`npm run dev`), pero ahora habla con la
base de datos y API reales en la nube en vez de tu Postgres local.

## Nota sobre el "sleep" de Render

El plan free de Render apaga el servicio tras 15 minutos sin tráfico. El primer
request después de eso tarda ~1 minuto en responder mientras arranca de nuevo.
Es normal, no es un error — aceptable para un proyecto personal.
