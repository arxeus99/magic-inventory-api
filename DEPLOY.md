# Deploy gratuito: Neon + Render

Estos pasos requieren crear cuentas — eso lo tienes que hacer tú (yo no puedo crear
cuentas en tu nombre). Una vez que tengas las credenciales, avísame y termino de
conectar todo.

## 1. Base de datos en Neon (gratis, sin expiración)

1. Ve a [neon.tech](https://neon.tech) y crea una cuenta gratis (puedes usar tu
   cuenta de GitHub para entrar más rápido).
2. Crea un proyecto nuevo, por ejemplo `magic-inventory`.
3. En el dashboard del proyecto, busca "Connection Details" / "Connection string".
   Verás dos variantes:
   - **Pooled connection** (el host tiene `-pooler` en el nombre) → esta es tu `DATABASE_URL`.
   - **Direct connection** (sin `-pooler`) → esta es tu `DIRECT_URL`.
4. Guarda las dos, las necesitarás en el paso 3.

## 2. Subir el código a GitHub

Esto lo hacemos juntos cuando confirmes nombre y visibilidad del repo (ver el chat).

## 3. API en Render (gratis, 750h/mes, se duerme tras 15 min sin uso)

1. Ve a [render.com](https://render.com) y crea una cuenta gratis (puedes entrar
   con GitHub).
2. "New" → "Blueprint" → conecta tu repo `magic-inventory-api` de GitHub. Render
   detecta automáticamente el archivo `render.yaml` de este repo y configura el
   servicio solo.
3. Cuando te pida las env vars marcadas `sync: false`, pega:
   - `DATABASE_URL` → la pooled connection string de Neon (paso 1)
   - `DIRECT_URL` → la direct connection string de Neon (paso 1)
4. Deploy. Render ejecutará `prisma migrate deploy` automáticamente antes de
   arrancar el servidor (ver `startCommand` en `render.yaml`), así que las tablas
   se crean solas la primera vez.
5. Cuando termine, Render te dará una URL pública tipo
   `https://magic-inventory-api.onrender.com` con HTTPS incluido. Guárdala.
6. La API key para llamar a la API es la que Render generó automáticamente para
   la variable `API_KEY` (Render → tu servicio → Environment → ahí puedes verla).

## 4. Conectar la web al API deployado

En `magic-inventory-web/.env`, cambia:

```
VITE_API_BASE_URL="https://magic-inventory-api.onrender.com"
VITE_API_KEY="<la API_KEY que generó Render>"
```

La web sigue corriendo en tu máquina (`npm run dev`), pero ahora habla con la
base de datos y API reales en la nube en vez de tu Postgres local.

## 5. Email de verificación con Resend (gratis, 100 emails/día)

1. Ve a [resend.com](https://resend.com) y crea una cuenta gratis.
2. Dashboard → "API Keys" → crea una y cópiala.
3. En Render, en la variable `RESEND_API_KEY` (marcada `sync: false`), pega esa key.

**Importante — límite del modo de pruebas de Resend:** hasta que no verifiques un
dominio propio en Resend (Dashboard → Domains), solo podrás enviar emails desde
`onboarding@resend.dev` y únicamente **a la dirección de email con la que creaste
la cuenta de Resend**. Si alguien se registra en la app con otro email, el envío
del código fallará. Para abrir el registro a cualquier persona hace falta
verificar un dominio propio en Resend y cambiar `EMAIL_FROM` a una dirección de
ese dominio.

## Nota sobre el "sleep" de Render

El plan free de Render apaga el servicio tras 15 minutos sin tráfico. La primera
solicitud después de eso tarda ~1 minuto en responder mientras arranca de nuevo.
Es normal, no es un error — aceptable para un proyecto personal.
