// expo-crypto mínimo para probar en Node.
import { createHash } from 'node:crypto';
export const CryptoDigestAlgorithm = { SHA256: 'SHA-256' };
export async function digestStringAsync(_alg: string, data: string) { return createHash('sha256').update(data).digest('hex'); }
