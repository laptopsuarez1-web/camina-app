// Escribe en JSON los cuadros donde gira cada letra del tablero (para mezclar los «clac» del sonido).
import { writeFileSync } from 'node:fs';
import { B, CORTE, eventosLetras, GIRO_PASOS, MONEDAS, PAGINAS_F, VUELVE } from '../src/t15datos.ts';
const out = { letras: eventosLetras(), paginas: PAGINAS_F, monedas: MONEDAS, corte: CORTE, vuelve: VUELVE, giroPasos: GIRO_PASOS, b: Array.from({ length: 30 }, (_, i) => B(i - 6)) };
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(out.letras.length, 'giros', out.paginas, out.corte, out.vuelve);
