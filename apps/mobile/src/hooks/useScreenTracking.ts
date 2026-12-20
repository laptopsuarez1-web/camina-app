import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useSegments } from 'expo-router';
import { screenName, trackScreen } from '@/lib/analytics';

/** Cuenta cada pantalla que se abre (y la que está en pantalla cuando la app vuelve de segundo plano). Va una vez, en el layout raíz. */
export function useScreenTracking() {
  const segments = useSegments();
  const name = screenName(segments);
  const current = useRef(name);

  useEffect(() => {
    current.current = name;
    trackScreen(name);
  }, [name]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') trackScreen(current.current, true);
    });
    return () => sub.remove();
  }, []);
}
