import type { NextConfig } from "next";

// Cabeceras de seguridad (sin CSP estricta para no romper los scripts de Next).
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

// Datos públicos del proyecto Supabase (la clave anon va en el navegador igual). Si Vercel tiene las
// variables cargadas, mandan esas; si no, el build usa estas para no cortarse.
const SUPABASE_URL = "https://lcqqzufpkbdfitgtdjjk.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxjcXF6dWZwa2JkZml0Z3RkamprIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA1MTk1MjMsImV4cCI6MjEwNjA5NTUyM30.igGfflzJTGQGXaOccPOYYXqS20a536QC-27IIleC7mA";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Logos y fotos de premios que suben los locales (los muestra la portada).
  images: { remotePatterns: [{ protocol: "https", hostname: new URL(SUPABASE_URL).hostname, pathname: "/storage/v1/object/public/**" }] },
  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY,
  },
  // caminaapp.com/dossier: link corto al dossier para comercios (para mandarlo por Instagram o Facebook, que no aceptan PDF).
  async redirects() {
    return [
      { source: "/dossier", destination: "/dossier-camina.pdf", permanent: false },
      // caminaapp.com/p: link corto para que un partner entre a su panel (si ya entró antes, abre directo).
      { source: "/p", destination: "/partners/panel", permanent: false },
    ];
  },
  // caminaapp.com/alta: el link para que un comercio se registre. En Android, la app de Camina abre por sí sola todo link que
  // empiece con /r (por ejemplo /registro) y el comercio no podía registrarse; /alta no empieza con /r, así que abre en el navegador.
  async rewrites() {
    return [
      // caminaapp.com/app: link corto para la bio de Instagram (detecta iPhone o Android y lleva a la tienda).
      { source: "/app", destination: "/descargar" },
      { source: "/alta", destination: "/registro" },
      { source: "/comercios/registro", destination: "/registro" },
      // caminaapp.com/wallet/pase/<serie>?t=...: el archivo de la tarjeta de Apple Wallet. Lo arma la función "wallet" de Supabase,
      // pero se sirve por acá para que la persona vea la dirección de Camina y no la de Supabase.
      { source: "/wallet/pase/:serial", destination: `${SUPABASE_URL}/functions/v1/wallet/pass/:serial` },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Mosaicos del mapa 3D de la app: no cambian (una versión nueva va en otra carpeta), el teléfono los guarda.
      { source: "/app-mapa/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }, { key: "Access-Control-Allow-Origin", value: "*" }] },
      // Calles y letras del mapa de la web, que también usa el mapa en vivo de la app: el teléfono las guarda una semana.
      { source: "/web/mapa/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
      // La zona de partners es privada: que Google no la guarde (el link se manda directo por WhatsApp).
      { source: "/partners/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/partners", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      // iPhone lee este archivo para abrir la app directo al tocar caminaapp.com/r/... o /join-group/... (universal links).
      { source: "/.well-known/apple-app-site-association", headers: [{ key: "Content-Type", value: "application/json" }] },
      // Android lee este archivo para verificar los vínculos directos (App Links) de la app.
      { source: "/.well-known/assetlinks.json", headers: [{ key: "Content-Type", value: "application/json" }] },
    ];
  },
};

export default nextConfig;
