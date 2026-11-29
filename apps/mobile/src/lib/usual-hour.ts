import AsyncStorage from '@react-native-async-storage/async-storage';
import { usualHour } from '@/lib/daily-notices-plan';

// Guarda en el teléfono a qué hora abrió la app por primera vez cada día (últimos 14 días) para elegir la hora del aviso diario.
const KEY = 'camina_open_hours';

export async function recordOpenAndGetHour(now: Date = new Date()): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const map: Record<string, number> = raw ? JSON.parse(raw) : {};
    const key = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    if (map[key] == null) {
      map[key] = now.getHours();
      const keep = Object.entries(map).slice(-14);
      await AsyncStorage.setItem(KEY, JSON.stringify(Object.fromEntries(keep)));
      return usualHour(keep.map(([, h]) => h));
    }
    return usualHour(Object.values(map));
  } catch {
    return usualHour([]);
  }
}
