import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

// Ciudades activas y sus zonas (los administra el equipo de Camina desde el panel).
export function usePlaces() {
  return useQuery({
    queryKey: ['places'],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const [{ data: cities, error }, { data: zones, error: zError }] = await Promise.all([
        supabase.from('cities').select('name, active, sort').order('sort'),
        supabase.from('zones').select('id, city, name').order('name'),
      ]);
      if (error) throw error;
      if (zError) throw zError;
      const all = cities ?? [];
      // `cities` = solo las abiertas (Tarija); `allCities` = todas, para elegir ciudad al registrarse (las cerradas ven «Próximamente»).
      return { cities: all.filter((c) => c.active).map((c) => c.name), allCities: all.map((c) => c.name), zones: zones ?? [] };
    },
  });
}
