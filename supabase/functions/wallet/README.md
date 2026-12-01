# wallet: tarjeta de Camina en Apple Wallet

Pase `pass.bo.camina.app`: pasos de hoy, tarjeta de fidelidad (monedas), Puntos, meta y racha.

## Puesta en marcha (una vez)
1. Pegar `supabase/migrations/0145_wallet_pase.sql` en el SQL Editor de Supabase.
2. En Edge Functions > Secrets cargar: `WALLET_PASS_CERT`, `WALLET_PASS_KEY`, `WALLET_WWDR` (los tres en PEM) y `APPLE_TEAM_ID` (N39NPQNQ9U).
3. Desplegar SIN verificar JWT (Apple no manda sesión): `supabase functions deploy wallet --no-verify-jwt`.
4. Probar en un iPhone: Tarjetas de fidelidad > "Agregar a Apple Wallet".

## Actualización
- El pase se vuelve a pedir al deslizar hacia abajo en su reverso (servicio web de Apple, ya incluido).
- Para que se actualice solo: programar `POST /functions/v1/wallet/push` con `Authorization: Bearer <service role key>` cada ~15-30 min (pg_cron + pg_net). Avisa solo de los pases cuyo contenido cambió. El aviso a Apple (APNs con el certificado del pase) está implementado pero NO probado todavía.

## Imágenes
Las imágenes viven en `apps/partner/public/wallet/` (caminaapp.com/wallet/...) y se generan con `node supabase/scripts/wallet-assets.mjs`.

## Renovación
El certificado del pase vence el 31 dic 2027: crear uno nuevo en developer.apple.com y reemplazar los secretos.
