// Copia compilada de src/components/home/mapa-estilo.ts (el mismo mapa de la portada). Si cambia allá, se vuelve a compilar en una carpeta nueva.
var Estilo = {};
(function (exports) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LIMITES = void 0;
exports.estilo = estilo;
// Mapa de Tarija con los colores del mapa de la app. Las calles y edificios son de OpenStreetMap (esquema OpenMapTiles) y están
// guardados en public/web/mapa: la web no depende de ningún servicio externo de mapas ni de una clave.
exports.LIMITES = [-64.785, -21.575, -64.67, -21.5];
const ancho = (a, b, c) => ['interpolate', ['exponential', 1.6], ['zoom'], 12, a, 15, b, 19, c];
function estilo(origen) {
    const base = { source: 'tarija' };
    const clase = (...c) => ['match', ['get', 'class'], c, true, false];
    return {
        version: 8,
        glyphs: `${origen}/web/mapa/letras/{range}.pbf?f={fontstack}`,
        sources: {
            tarija: {
                type: 'vector',
                tiles: [`${origen}/web/mapa/{z}/{x}/{y}.pbf`],
                minzoom: 10,
                maxzoom: 14,
                bounds: exports.LIMITES,
                attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> <a href="https://openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a>',
            },
        },
        sky: { 'sky-color': '#150b35', 'horizon-color': '#4a2f96', 'fog-color': '#1f1250', 'fog-ground-blend': 0.55, 'horizon-fog-blend': 0.6, 'sky-horizon-blend': 0.7 },
        light: { anchor: 'viewport', color: '#cdbfff', intensity: 0.45, position: [1.2, 210, 40] },
        layers: [
            { id: 'fondo', type: 'background', paint: { 'background-color': '#1f1250' } },
            { id: 'verde', type: 'fill', ...base, 'source-layer': 'landcover', filter: clase('grass', 'wood', 'farmland'), paint: { 'fill-color': '#22205c', 'fill-opacity': 0.8 } },
            { id: 'parque', type: 'fill', ...base, 'source-layer': 'park', paint: { 'fill-color': '#1f3b62', 'fill-opacity': 0.6 } },
            { id: 'uso', type: 'fill', ...base, 'source-layer': 'landuse', filter: clase('pitch', 'stadium', 'school', 'university', 'hospital', 'cemetery'), paint: { 'fill-color': '#2b1a66' } },
            { id: 'agua', type: 'fill', ...base, 'source-layer': 'water', paint: { 'fill-color': '#0f0729' } },
            { id: 'rio', type: 'line', ...base, 'source-layer': 'waterway', paint: { 'line-color': '#0f0729', 'line-width': ancho(1, 3, 14) } },
            { id: 'senda', type: 'line', ...base, 'source-layer': 'transportation', minzoom: 14, filter: clase('path', 'track'), paint: { 'line-color': '#4a3590', 'line-width': ancho(0.2, 1, 5), 'line-dasharray': [2, 1.5] } },
            { id: 'calle', type: 'line', ...base, 'source-layer': 'transportation', filter: clase('minor', 'service'), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#3b2781', 'line-width': ancho(0.4, 3.2, 26) } },
            { id: 'avenida', type: 'line', ...base, 'source-layer': 'transportation', filter: clase('tertiary', 'secondary'), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#5238a8', 'line-width': ancho(0.9, 5, 34) } },
            { id: 'troncal', type: 'line', ...base, 'source-layer': 'transportation', filter: clase('primary', 'trunk', 'motorway'), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#6d50cc', 'line-width': ancho(1.4, 6.5, 40) } },
            {
                id: 'edificio',
                type: 'fill-extrusion',
                ...base,
                'source-layer': 'building',
                minzoom: 13,
                paint: {
                    'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, '#3a2585', 20, '#5a3fc0', 60, '#7d63e0'],
                    'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.4, ['*', 1.3, ['coalesce', ['get', 'render_height'], 6]]],
                    'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
                    'fill-extrusion-opacity': 0.82,
                },
            },
            {
                id: 'nombre-calle',
                type: 'symbol',
                ...base,
                'source-layer': 'transportation_name',
                minzoom: 13.8,
                filter: ['step', ['zoom'], clase('primary', 'trunk', 'secondary'), 15.7, true],
                layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 12.5, 'symbol-placement': 'line', 'symbol-spacing': 340, 'text-pitch-alignment': 'viewport' },
                paint: { 'text-color': '#c3b5f2', 'text-halo-color': '#1a0f45', 'text-halo-width': 1.6 },
            },
            {
                id: 'nombre-zona',
                type: 'symbol',
                ...base,
                'source-layer': 'place',
                filter: clase('suburb', 'quarter', 'neighbourhood', 'city'),
                maxzoom: 15.6,
                layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 14, 'text-max-width': 8 },
                paint: { 'text-color': '#e6defc', 'text-halo-color': '#1a0f45', 'text-halo-width': 1.8, 'text-opacity': 0.85 },
            },
        ],
    };
}

})(Estilo);
