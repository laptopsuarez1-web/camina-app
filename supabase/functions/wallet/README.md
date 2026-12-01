# wallet: tarjeta de Camina en Apple Wallet

Pase `pass.bo.camina.app` (storeCard), morado de la app y limpio: logo con el nombre CAMINA, Puntos, pasos de hoy grandes y
las 10 monedas de la tarjeta de fidelidad. Próximo premio, meta y racha van en el reverso. Sin código (Marcos no quiere QR):
Apple da el mismo alto a todos los pases que no son de bancos, así que abajo queda el color de la tarjeta.

## Cómo llega al iPhone
- App con el módulo nativo `apps/mobile/modules/camina-wallet` (desde el build que lo incluya): baja el `.pkpass` y muestra la
  hoja de Apple "Agregar" sin salir de Camina. Si ya está en la Wallet, el botón dice "Ver en Apple Wallet".
- App sin el módulo (builds viejos): abre `caminaapp.com/wallet/agregar?s=&t=` dentro de la app; esa página baja el pase de
  `caminaapp.com/wallet/pase/<serie>` (Vercel lo pide a esta función). La persona nunca ve la dirección de Supabase.

## Puesta en marcha (una vez)
1. Pegar `supabase/migrations/0145_wallet_pase.sql` en el SQL Editor de Supabase.
2. En Edge Functions > Secrets cargar: `WALLET_PASS_CERT`, `WALLET_PASS_KEY`, `WALLET_WWDR` (los tres en PEM) y `APPLE_TEAM_ID` (N39NPQNQ9U).
3. Desplegar SIN verificar JWT (Apple no manda sesión): `supabase functions deploy wallet --no-verify-jwt`.

## Actualización
- `webServiceURL` es `.../functions/v1/wallet` SIN `/v1`: Apple le agrega `/v1/...`. (Los primeros pases salieron con `/v1` y
  Apple llamaba a `/v1/v1/...`; la función acepta las dos formas para que esos pases se registren.)
- Al cambiar el diseño, subir `DESIGN_AT` en index.ts: así los iPhone bajan el pase nuevo aunque los datos no hayan cambiado.
- Para que se actualice solo: programar `POST /functions/v1/wallet/push` con `Authorization: Bearer <service role key>` cada ~15-30 min (pg_cron + pg_net). Avisa solo de los pases cuyo contenido cambió.

## Imágenes
Viven en `apps/partner/public/wallet/` (caminaapp.com/wallet/...). Se generan con `node supabase/scripts/wallet-assets.mjs`.
La franja mide 375x144 puntos (si no, Wallet la recorta). Vista previa sin iPhone: `node supabase/scripts/wallet-preview.mjs <pase descomprimido> salida.png`.

## Renovación
El certificado del pase vence el 31 dic 2027: crear uno nuevo en developer.apple.com y reemplazar los secretos.
