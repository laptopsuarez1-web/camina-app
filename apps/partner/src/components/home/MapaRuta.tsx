'use client';

import Mapa, { type Punto, type Vista } from './Mapa';

// Ruta del mes sobre el mapa 3D: ChaCha, Mush y La Galera, con el camino a pie real entre los tres (OSRM, 1,2 km).
const VISTA: Vista = { center: [-64.7283, -21.5362], zoom: 15.35, pitch: 58, bearing: 14 };
const MOVIL: Vista = { center: [-64.7278, -21.5362], zoom: 14.15, pitch: 52, bearing: 14 };
const PUNTOS: Punto[] = [
  { id: 'chacha', nombre: 'ChaCha', logo: '/web/locales/chacha-app.jpg', lugar: [-64.732924, -21.534775], clase: 'is-ruta' },
  { id: 'mush', nombre: 'Mush', logo: '/web/locales/mush-app.jpg', lugar: [-64.731884, -21.536047], clase: 'is-ruta' },
  { id: 'galera', nombre: 'Salteñería La Galera', logo: '/web/locales/galera-app.jpg', lugar: [-64.723725, -21.537374], clase: 'is-ruta' },
];
const CAMINO: [number, number][] = [
  [-64.732924, -21.534775], [-64.732363, -21.534951], [-64.732256, -21.534988], [-64.7323, -21.535097], [-64.732482, -21.535618], [-64.731935, -21.535801],
  [-64.73181, -21.535846], [-64.731854, -21.535962], [-64.731884, -21.536047], [-64.731854, -21.535962], [-64.731029, -21.536241], [-64.730181, -21.536526],
  [-64.729262, -21.536844], [-64.728621, -21.537044], [-64.727583, -21.537372], [-64.726525, -21.53771], [-64.726358, -21.537423], [-64.726086, -21.536959],
  [-64.725248, -21.537231], [-64.724576, -21.537461], [-64.723941, -21.537684], [-64.723857, -21.537734], [-64.723831, -21.537666], [-64.723725, -21.537374],
];

export default function MapaRuta() {
  return (
    <div className="w-mapa-ruta">
      <Mapa puntos={PUNTOS} vista={VISTA} vistaMovil={MOVIL} recorrido={CAMINO} etiqueta="Mapa de la Ruta del mes con ChaCha, Mush y La Salteñería y el camino a pie" />
    </div>
  );
}
