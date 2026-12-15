import { create } from 'zustand';
import type { DeviceStatus } from '@/lib/device';

// Estado del celular de esta sesión: 'blocked' = otra cuenta es la dueña del celular (no suma pasos ni Puntos aquí).
export const useDeviceStatus = create<{ status: DeviceStatus; set: (s: DeviceStatus) => void }>((set) => ({
  status: 'unknown',
  set: (status) => set({ status }),
}));
