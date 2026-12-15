import { useAuthStore } from '@/store/useAuthStore';
import { usePlaces } from '@/hooks/usePlaces';
import { DEFAULT_CITY } from '@/constants/cities';

// true cuando la ciudad del perfil todavía no está abierta (aún no llegó Camina). Si no se pudo leer la lista, se deja pasar.
export function useCityClosed() {
  const city = useAuthStore((s) => s.profile?.city);
  const { data } = usePlaces();
  if (!city || !data || city === DEFAULT_CITY) return false;
  return !data.cities.includes(city);
}
