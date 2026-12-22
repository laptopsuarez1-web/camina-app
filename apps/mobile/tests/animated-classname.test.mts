import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// En el teléfono, NativeWind junta `className` y el estilo animado de Reanimated en un solo objeto, y Reanimated se
// queda solo con la parte animada: el componente pierde tamaño, márgenes y fondo. En la web no pasa, así que las
// capturas no lo muestran (rompió la app entera el 22 dic 2026). Un componente animado lleva `style`, nunca `className`.
const SRC = join(import.meta.dirname, '..', 'src');
const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'));

test('ningún componente animado de Reanimated usa className', () => {
  const bad: string[] = [];
  for (const file of files) {
    const code = readFileSync(join(SRC, file), 'utf8');
    if (!code.includes('react-native-reanimated')) continue;
    const name = code.match(/import (\w+)[^;]*from 'react-native-reanimated'/)?.[1];
    const made = [...code.matchAll(/const (\w+) = \w+\.createAnimatedComponent\(/g)].map((m) => m[1]);
    const tags = [...(name ? [`${name}\\.\\w+`] : []), ...made];
    for (const tag of tags) {
      for (const m of code.matchAll(new RegExp(`<${tag}\\s(?:=>|[^>])*?\\bclassName=`, 'g'))) bad.push(`${file}: ${m[0].slice(0, 60)}`);
    }
    for (const c of made) if (new RegExp(`cssInterop\\(\\s*${c}\\b`).test(code)) bad.push(`${file}: cssInterop(${c})`);
  }
  assert.deepEqual(bad, []);
});
