import type { QueryClient } from '@tanstack/react-query';

// Las pestañas quedan montadas, así que el ranking no se vuelve a pedir solo: se marca viejo cada vez que
// el servidor recibe pasos y al entrar a la pantalla. Sin esto se veía "pausado" hasta cerrar la app.
export function refreshRankings(client: QueryClient) {
  for (const key of ['global-ranking', 'my-weekly-rank', 'friends-ranking']) client.invalidateQueries({ queryKey: [key] });
}
