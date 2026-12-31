# Salud (HealthKit / Health Connect)

Camina lee el conteo de pasos del día desde la fuente real de salud del teléfono en vez de
depender solo del sensor interno: en iOS via HealthKit (`@kingstinct/react-native-healthkit`),
en Android via Health Connect (`react-native-health-connect`). Si no hay permiso o la plataforma
no está disponible, cae automáticamente al sensor crudo (`expo-sensors` Pedometer) — ver
`src/hooks/usePedometer.ts`.

## Requisitos para que funcione de verdad

Esto **no funciona en Expo Go** — son módulos nativos, hace falta un development build:

```bash
npx expo prebuild --clean
eas build --profile development --platform ios      # o android
```

### iOS

- La capability "HealthKit" tiene que estar habilitada para el App ID en
  developer.apple.com. Con EAS credenciales manejadas, esto se hace solo al compilar.
- Los textos de permiso (`NSHealthShareUsageDescription`, `NSHealthUpdateUsageDescription`) ya
  están en `app.json` vía el plugin `@kingstinct/react-native-healthkit`.
- En un dispositivo real: Ajustes → Salud → Acceso de apps → Camina, para revisar/revocar.

### Android

- Necesita la app "Health Connect" instalada (viene de fábrica desde Android 14; en versiones
  anteriores el usuario la instala desde Play Store — la librería no la instala por vos).
- El permiso `android.permission.health.READ_STEPS` ya está declarado en `app.json`.
- **Antes de publicar en Play Store**: hay que declarar el uso de datos de salud en Play
  Console (Google revisa esto — puede tardar hasta ~2 semanas entre la aprobación y que
  el acceso realmente se habilite). Sin esta declaración, Google rechaza la build.
- En un dispositivo real: la app Health Connect → Apps con acceso → Camina, para revisar/revocar.

### Android: contador del teléfono + Health Connect (sin Google Fit)

- Camina lee DIRECTO de Health Connect; nunca se conecta con Google Fit ni manda a instalarla.
- En Android 14+ (sistema al día) Health Connect cuenta pasos solo apenas una app tiene el permiso de Pasos.
  En Android 13 o menos solo guarda lo que le escribe otra app (Samsung Health, Fitbit...).
- Por eso el primer paso es siempre el contador del propio teléfono (`modules/step-counter`, permiso «Actividad
  física»): se muestra el mayor de los dos. La lógica de qué pedir está en `src/lib/android-steps-setup.ts`
  (pura, con pruebas) y los botones en `src/lib/android-steps-probe.ts`.
- El contador del sensor (`TYPE_STEP_COUNTER`) solo cuenta mientras alguna app lo escucha, y Android 9+ no lo entrega
  en segundo plano. Con la app cerrada cuenta la Recording API de Google (`StepRecording.kt`): se suscribe la primera
  vez que hay permiso, guarda hasta 10 días y necesita Google Play services. Se muestra la mayor de las dos cuentas.
- Al abrir la app no se abre ninguna ventana de permisos: solo se miran. Todas las peticiones pasan por
  `oneAtATime` con tope de tiempo, para que nada quede trabado.

## Qué pasa si el usuario no da permiso

La app sigue funcionando: `useTodaySteps()` cae al Pedometer del teléfono (mismo comportamiento
que antes de esta integración). Ganás y canjeás Puntos igual, solo que el conteo puede ser menos
preciso que agregando todas las fuentes de Salud (relojes, otras apps de fitness, etc.).
