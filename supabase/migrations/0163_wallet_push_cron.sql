-- Tarjeta de Apple Wallet que se actualiza sola.
-- Causa: nada avisaba a Apple cuando cambiaban los pasos/Puntos (el cron del push nunca se programó); el pase solo se
-- refrescaba si la persona deslizaba hacia abajo dentro del pase. Esta tarea llama cada 10 minutos (6:00 a 23:59 hora de
-- Bolivia) a la función `wallet` /push, que recalcula los pases registrados y manda el aviso silencioso de Apple (APNs)
-- a los que cambiaron. No cambia la función: ya existe /push (solo con la service role key).
--
-- ANTES de correrlo: guardar la service role key en el Vault una sola vez (NO va al repo):
--   select vault.create_secret('PEGAR_AQUI_LA_SERVICE_ROLE_KEY', 'wallet_service_key');
do $$
begin
  perform cron.unschedule('wallet-push') from cron.job where jobname = 'wallet-push';
end $$;

select cron.schedule(
  'wallet-push',
  '*/10 10-23,0-3 * * *',
  $cron$
  select net.http_post(
    url := 'https://lcqqzufpkbdfitgtdjjk.supabase.co/functions/v1/wallet/push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'wallet_service_key' limit 1)
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
  $cron$
);
