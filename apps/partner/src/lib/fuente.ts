import localFont from 'next/font/local';

// Mona Sans (variable en peso y ancho): la usan la web pública, el registro y el panel de comercios.
export const mona = localFont({
  src: '../fonts/MonaSans-Variable.woff2',
  weight: '200 900',
  variable: '--hm-sans',
  display: 'swap',
  declarations: [{ prop: 'font-stretch', value: '75% 125%' }],
});
