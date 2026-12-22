// Estilo oscuro para el mapa de Google (Google Maps style JSON — formato estable, no depende de la versión de Expo).
// Mismos colores que la ciudad 3D (components/map3d): así no se nota el borde donde terminan los mosaicos.
export const DARK_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#1f1250' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#cbbdf7' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a0f45' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#4a3590' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#3b2781' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#b3a3e6' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#6d50cc' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f0729' }] },
];

// Donde está la ciudad 3D los nombres de las calles ya vienen dibujados: los de Google saldrían repetidos encima.
export const CITY_MAP_STYLE = [...DARK_MAP_STYLE, { elementType: 'labels', stylers: [{ visibility: 'off' }] }];
