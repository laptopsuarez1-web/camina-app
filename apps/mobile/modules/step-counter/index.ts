import { requireOptionalNativeModule } from 'expo';

// Módulo propio de Camina (solo Android). En iPhone, en la web o en una versión de la app instalada antes de este
// módulo no existe y vale null: quien lo usa tiene que tolerarlo (las actualizaciones por OTA llegan a versiones viejas).
type StepCounterNative = {
  isAvailable(): boolean;
  scheduleBackground(): boolean;
  drainReadings(): { at: number; count: number; bootMs: number }[];
  // Falta en las versiones instaladas antes de la Recording API.
  recordedStepsAsync?(startMs: number, endMs: number): Promise<number | null>;
  readAsync(timeoutMs: number): Promise<{ count: number; bootMs: number } | null>;
};

export default requireOptionalNativeModule<StepCounterNative>('StepCounter');
