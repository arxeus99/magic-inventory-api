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
6. `API_KEY` (que Render genera solo) ya no hace falta para el tráfico normal de
   la app — cada usuario se autentica con su propia sesión (ver paso 5). Solo
   protege el endpoint operativo `/admin/sync-prices`.

## 4. Conectar la web al API deployado

En `magic-inventory-web/.env`, cambia:

```
VITE_API_BASE_URL="https://magic-inventory-api.onrender.com"
```

La web sigue corriendo en tu máquina (`npm run dev`), pero ahora habla con la
base de datos y API reales en la nube en vez de tu Postgres local.

## 5. Iniciar sesión con Google (gratis, sin dominio ni tarjeta)

La app se autentica exclusivamente con "Iniciar sesión con Google" — Google ya
verifica la propiedad del email, así que no hace falta gestionar contraseñas ni
enviar códigos por correo (y por tanto no hay límite de destinatarios que
preocuparse, a diferencia de un envío de email propio en modo de pruebas).

1. Ve a [console.cloud.google.com](https://console.cloud.google.com) y crea un
   proyecto (o usa uno existente).
2. "APIs y servicios" → "Pantalla de consentimiento OAuth" → tipo "Externo" →
   rellena nombre de la app y tu email → guardar. Con el modo "Testing" alcanza
   para uso personal; "Publicar" la app permite que cualquiera entre sin que la
   añadas a mano como tester.
3. "APIs y servicios" → "Credenciales" → "Crear credenciales" → "ID de cliente de
   OAuth" → tipo "Aplicación web".
4. En "Orígenes de JavaScript autorizados" añade la URL de la web local
   (`http://localhost:5173`) y la de producción (`https://magic-inventory-web.vercel.app`).
5. Crea las credenciales y copia el Client ID (termina en `.apps.googleusercontent.com`).
6. Pega ese mismo Client ID en **ambos** repos:
   - API (Render): variable `GOOGLE_CLIENT_ID` (marcada `sync: false`).
   - Web (Vercel): variable `VITE_GOOGLE_CLIENT_ID`.

No hace falta un "Client Secret" — el flujo usado (Google Identity Services, ID
token verificado en el backend) no lo requiere.

## Nota sobre el "sleep" de Render

El plan free de Render apaga el servicio tras 15 minutos sin tráfico. La primera
solicitud después de eso tarda ~1 minuto en responder mientras arranca de nuevo.
Es normal, no es un error — aceptable para un proyecto personal.
