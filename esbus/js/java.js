// ===========================
// VARIABLES GLOBALES
// ===========================

const STORAGE_KEY = 'esbus_routes_history';
const CURRENT_ROUTE_NUMBER = '210';

// Cambia a tu servidor OSRM si tienes uno (ruta debe terminar en "route/v1/driving/")
const OSRM_BASE_URL = 'https://router.project-osrm.org/route/v1/driving/';

// Referencias al panel de información
let infoPanel, infoTime, infoTraffic, infoObstruction;
let infoDistance, infoWeather, infoCoords, infoStartPoint, infoEndPoint;
let setStartButton, setEndButton, startRouteButton;

// Estado de selección de puntos
let selectedPreviewPoint = null;
let selectedStartPoint   = null;
let selectedEndPoint     = null;
let selectedRouteLayer   = null;
let routeStartMarker     = null;
let routeEndMarker       = null;

// Animación de ruta
let movingMarker   = null;
let movingInterval = null;
let routeStarted   = false;
let currentRouteTotalDistance    = 0;
let currentRouteTravelledDistance = 0;
let currentRouteSpeedKmPerSecond  = 0.015;

// Capas del mapa (proyecto 1)
let activeRouteLine  = null;
let originMarker     = null;
let destinationMarker = null;
// Última geometría real usada para la ruta actual (array [lat,lng])
let lastRoadCoords = null;

// ===========================
// SIMULACIÓN DE TRÁFICO Y CLIMA
// ===========================

const TRAFFIC_STATES = [
    { label: 'Tráfico intenso',  color: '#ff6b6b', mult: 2.2 },
    { label: 'Tráfico moderado', color: '#ffa94d', mult: 1.5 },
    { label: 'Tráfico fluido',   color: '#69db7c', mult: 1.1 },
    { label: 'Vía libre',        color: '#69db7c', mult: 1.0 },
];

const WEATHER_STATES = [
    { label: 'Soleado 28°C',        icon: '☀️',  mult: 1.0  },
    { label: 'Parcialmente nublado 26°C', icon: '⛅', mult: 1.05 },
    { label: 'Nublado 24°C',        icon: '☁️',  mult: 1.08 },
    { label: 'Lluvia ligera 20°C',  icon: '🌦️', mult: 1.15 },
    { label: 'Lluvia intensa 18°C', icon: '🌧️', mult: 1.3  },
    { label: 'Tormenta 17°C',       icon: '⛈️', mult: 1.5  },
    { label: 'Noche despejada 20°C',icon: '🌙',  mult: 1.0  },
];

let _currentTraffic = null;
let _currentWeather = null;
let _simInterval    = null;

// ===========================
// CLIMA REAL (Open-Meteo, sin API key)
// ===========================

async function fetchWeatherByCoords(lat, lon, units = 'celsius') {
    try {
        const tu = units === 'fahrenheit' ? 'fahrenheit' : 'celsius';
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&temperature_unit=${tu}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const j = await res.json();
        if (!j.current_weather) throw new Error('No current weather');
        return j.current_weather; // {temperature, windspeed, weathercode, time}
    } catch (err) {
        console.warn('fetchWeatherByCoords error', err);
        return null;
    }
}

function weatherCodeToIconLabel(code, temp, units) {
    // Simplified mapping WMO codes -> icon + label
    const t = typeof temp === 'number' ? Math.round(temp) : '';
    const u = units === 'fahrenheit' ? '°F' : '°C';
    if (code === 0) return { icon: '☀️', label: `Despejado ${t}${u}` };
    if (code === 1 || code === 2 || code === 3) return { icon: '⛅', label: `Parcial ${t}${u}` };
    if (code === 45 || code === 48) return { icon: '🌫️', label: `Niebla ${t}${u}` };
    if (code === 51 || code === 53 || code === 55) return { icon: '🌦️', label: `Llovizna ${t}${u}` };
    if (code === 61 || code === 63 || code === 65) return { icon: '🌧️', label: `Lluvia ${t}${u}` };
    if (code === 71 || code === 73 || code === 75 || code === 85 || code === 86) return { icon: '❄️', label: `Nieve ${t}${u}` };
    if (code === 80 || code === 81 || code === 82) return { icon: '🌧️', label: `Chubascos ${t}${u}` };
    if (code >= 95) return { icon: '⛈️', label: `Tormenta ${t}${u}` };
    return { icon: '🌤️', label: `Cond ${t}${u}` };
}

async function showRealWeatherForStops(names, units = 'celsius') {
    if (!Array.isArray(names) || !names.length) return;
    const results = [];
    for (const n of names) {
        const stop = findStopByName(n);
        if (!stop) {
            results.push({ name: n, error: 'Parada no encontrada' });
            continue;
        }
        const w = await fetchWeatherByCoords(stop.lat, stop.lng, units);
        if (!w) { results.push({ name: stop.nombre, error: 'No se pudo obtener' }); continue; }
        const wl = weatherCodeToIconLabel(w.weathercode, w.temperature, units);
        results.push({ name: stop.nombre, temp: w.temperature, units, icon: wl.icon, label: wl.label });
    }

    // Actualiza el panel de información con un resumen
    if (infoWeather) {
        infoWeather.innerHTML = results.map(r => {
            if (r.error) return `${r.name}: ${r.error}`;
            return `${r.icon} <strong>${r.name}:</strong> ${r.label}`;
        }).join(' · ');
    }

    // Ajusta el estado de simulación al primer resultado válido
    const first = results.find(r => !r.error);
    if (first) {
        _currentWeather = { label: `${first.label}`, icon: first.icon, mult: 1.0 };
        _applySimStateToDom();
    }

    // También muestra una notificación corta
    showNotification('Clima actualizado para: ' + results.map(r => r.name).join(', '), 'success');
    return results;
}

function _pickTrafficByHour() {
    const h = new Date().getHours();
    if ((h >= 7 && h <= 9) || (h >= 17 && h <= 19)) return TRAFFIC_STATES[0]; // intenso
    if (h >= 10 && h <= 16) return TRAFFIC_STATES[1];                          // moderado
    return TRAFFIC_STATES[3];                                                    // vía libre
}

function _pickWeatherByHour() {
    const h = new Date().getHours();
    if (h >= 19 || h <= 6)  return WEATHER_STATES[6]; // noche
    if (h >= 14 && h <= 18) return WEATHER_STATES[1]; // parcialmente nublado
    return WEATHER_STATES[0];                           // soleado
}

function _randomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

// Aplica el estado actual al panel sin recalcular distancia/tiempo
// (el tiempo de movimiento del bus tiene su propia lógica y no se toca)
function _applySimStateToDom() {
    if (!infoPanel || infoPanel.classList.contains('hidden')) return;

    if (infoTraffic) {
        infoTraffic.textContent = _currentTraffic.label;
        infoTraffic.style.color = _currentTraffic.color;
        infoTraffic.style.transition = 'color 0.4s ease';
    }
    if (infoWeather) {
        infoWeather.textContent = _currentWeather.icon + ' ' + _currentWeather.label;
        infoWeather.style.transition = 'opacity 0.4s ease';
    }
}

function _tickSim() {
    // Pequeña variación aleatoria alrededor del estado base según la hora
    const base = _pickTrafficByHour();
    // 30% de probabilidad de cambiar a un estado adyacente
    const roll = Math.random();
    if (roll < 0.3) {
        const idx = TRAFFIC_STATES.indexOf(base);
        const delta = Math.random() < 0.5 ? -1 : 1;
        _currentTraffic = TRAFFIC_STATES[Math.max(0, Math.min(TRAFFIC_STATES.length - 1, idx + delta))];
    } else {
        _currentTraffic = base;
    }

    // Clima: 20% de probabilidad de cambio leve
    if (Math.random() < 0.2) {
        const idx = WEATHER_STATES.indexOf(_currentWeather);
        const delta = Math.random() < 0.5 ? -1 : 1;
        _currentWeather = WEATHER_STATES[Math.max(0, Math.min(WEATHER_STATES.length - 1, idx + delta))];
    }

    _applySimStateToDom();
}

function startTrafficSim() {
    if (_simInterval) return;
    // Estado inicial basado en la hora
    _currentTraffic = _pickTrafficByHour();
    _currentWeather = _pickWeatherByHour();
    _applySimStateToDom();
    _simInterval = setInterval(_tickSim, 10000); // cambia cada 10 s
}

function stopTrafficSim() {
    clearInterval(_simInterval);
    _simInterval = null;
}

// Reemplaza las funciones originales — ahora devuelven el estado simulado
function getTrafficByHour() {
    if (!_currentTraffic) _currentTraffic = _pickTrafficByHour();
    return _currentTraffic.label;
}

function getWeatherByHour() {
    if (!_currentWeather) _currentWeather = _pickWeatherByHour();
    return _currentWeather.icon + ' ' + _currentWeather.label;
}

// ===========================
// PARADAS DE AHUACHAPAN_SANTA ANA 
// ===========================
const paradas = [
    { nombre: "Ahuachapán",                lat: 13.924553, lng: -89.843330, img: "https://lapagina.com.sv/wp-content/uploads/2025/05/IMG_2064.jpeg" },
    { nombre: "Los cerritos",              lat: 13.945912, lng: -89.820946, img: "fotos/los cerritos.png" },
    { nombre: "Puente escalante",          lat: 13.949850, lng: -89.816825, img: "fotos/Puente escalante.png" },
    { nombre: "Ashapuco",                  lat: 13.949982, lng: -89.813678, img: "fotos/ashapuco.png" },
    { nombre: "Str",                       lat: 13.950409, lng: -89.811339, img: "fotos/srt.png" },
    { nombre: "Plaza el bosque",           lat: 13.953641, lng: -89.799133, img: "fotos/plaza el bosque.png" },
    { nombre: "Hacienda del Mediterráneo", lat: 13.955296, lng: -89.792648, img: "fotos/Mediterraneo.jpeg" },
    { nombre: "La labor",                  lat: 13.956466, lng: -89.788132, img: "fotos/La labor.jpeg" },
    { nombre: "Gasolinera puma",           lat: 13.958337, lng: -89.781052, img: "fotos/Gasolinera.png" },
    { nombre: "STR",                       lat: 13.958931, lng: -89.778638, img: "fotos/srt_.png" },
    { nombre: "Canalito",                  lat: 13.960825, lng: -89.771530, img: "fotos/canalito.png" },
    { nombre: "Segunda de turin",          lat: 13.961323, lng: -89.769636, img: "fotos/segun_turin.png" },
    { nombre: "Primera de turín",          lat: 13.962301, lng: -89.765945, img: "fotos/primera turin.png" },
    { nombre: "El zapote",                 lat: 13.96499,  lng: -89.758300, img: "fotos/zapote.png" },
    { nombre: "La caseta",                 lat: 13.968713, lng: -89.754962, img: "fotos/caseta.png" },
    { nombre: "Doble vía",                 lat: 13.971990, lng: -89.754834, img: "fotos/doble via.png" },
    { nombre: "Parada para ahuachapán",    lat: 13.973641, lng: -89.755142, img: "fotos/par_ahuachapan.png" },
    { nombre: "Parada para Santa Ana",     lat: 13.974128, lng: -89.755511, img: "fotos/par_santa ana.png" },
    { nombre: "Pasarela",                  lat: 13.968135, lng: -89.754770, img: "fotos/pasarela.png" },
    { nombre: "La adoquinado",             lat: 13.970869, lng: -89.751275, img: "fotos/adoquinado.png" },
    { nombre: "El callejon",               lat: 13.971250, lng: -89.743984, img: "fotos/callejon.png" },
    { nombre: "san francisco",             lat: 13.971439, lng: -89.740550, img: "fotos/san francisco.png" },
    { nombre: "Amaya",                     lat: 13.971588, lng: -89.736599, img: "fotos/Amaya.png" },
    { nombre: "Complejo Educativo",        lat: 13.971819, lng: -89.731744, img: "fotos/escuela.png" },
    { nombre: "Cruz verde",                lat: 13.971990, lng: -89.726890, img: "fotos/cruz verde.png" },
    { nombre: "El bordo",                  lat: 13.972131, lng: -89.725357, img: "fotos/el bordo.jpeg" },
    { nombre: "San Ramon",                 lat: 13.972214, lng: -89.723350, img: "fotos/san ramon.jpeg" },
    { nombre: "Casa Blanca",               lat: 13.972259, lng: -89.720847, img: "fotos/casa blanca.jpeg" },
    { nombre: "La Gisela",                 lat: 13.972565, lng: -89.716255, img: "fotos/gisela.jpeg" },
    { nombre: "San Jorge",                 lat: 13.972644, lng: -89.714538, img: "fotos/san jorge.jpeg" },
    { nombre: "primera de el Refuguio",    lat: 13.972899, lng: -89.707162, img: "fotos/primera refujio.png" },
    { nombre: "Segunda de Refugio",        lat: 13.972986, lng: -89.705408, img: "fotos/segunda refugio.png" },
    { nombre: "Parada del manguito",       lat: 13.975988, lng: -89.692092, img: "fotos/el manguito.png" },
    { nombre: "Fabrica",                   lat: 13.988269, lng: -89.688771, img: "fotos/fabrica.png" },
    { nombre: "Desvio del coco",           lat: 13.987988, lng: -89.683470, img: "fotos/desvio.png" },
    { nombre: "Hospital",                  lat: 13.988680, lng: -89.677756, img: "fotos/hospital.png" },
    { nombre: "Trapiche",                  lat: 13.987559, lng: -89.670605, img: "fotos/trapiche.png" },
    { nombre: "Ciudad Real",               lat: 13.987369, lng: -89.641864, img: "fotos/la pla.png" },
    { nombre: "Parada la Pasarela",        lat: 13.987730, lng: -89.630464, img: "fotos/parada_pasarela.jpg" },
    { nombre: "Parada de eco terra",       lat: 13.987730, lng: -89.630464, img: "fotos/eco.png" },
    { nombre: "La cuchilla",               lat: 13.984821, lng: -89.588465, img: "fotos/cuchilla.jpeg" },
    { nombre: "Parada IEPROES",            lat: 13.988040, lng: -89.566059, img: "fotos/ieproes.jpeg" },
        { nombre: "Santa Ana",                 lat: 13.994500, lng: -89.559700, img: "" }, 

];

// ===========================
// HELPER: crear ícono de parada
// ===========================

function createStopIcon() {
    return L.divIcon({
        className: '',
        html: '<div class="stop-marker stop-marker--gm"><span class="stop-marker__bubble"></span><span class="stop-marker__tail"></span><span class="stop-marker__center"></span></div>',
        iconSize:    [30, 46],
        iconAnchor:  [15, 46],
        popupAnchor: [0, -46]
    });
}

function resolveImagePath(path) {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/') || path.startsWith('../')) {
        return path;
    }
    return '../' + path;
}

function getStopDescription(parada) {
    return parada.description || `Punto de parada ubicado en ${parada.nombre}. Ideal para abordar o bajar del servicio ESBUS.`;
}

// ===========================
// MAPA
// ===========================
const map = L.map('map').setView([13.9945, -89.5597], 12);

L.tileLayer('http://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19
}).addTo(map);

// Pane dedicado para rutas/lineas para que se muestren por encima de las capas de los tiles
map.createPane('routesPane');
map.getPane('routesPane').style.zIndex = 650;
map.getPane('routesPane').style.pointerEvents = 'auto';
// Ruta base principal de Ahuachapán a Santa Ana
const santaAnaIndex = paradas.findIndex(p => normalizeText(p.nombre) === normalizeText("Santa Ana"));
const rutaBaseMainStops = paradas.slice(0, santaAnaIndex + 1);
const rutaBaseMain = rutaBaseMainStops.map(p => [p.lat, p.lng]);

// La línea verde debe usar el mismo recorrido que la línea roja
const rutaBaseSanLorenzo = rutaBaseMain.slice();

const sanLorenzoIndex = paradas.findIndex(p => normalizeText(p.nombre) === normalizeText("San Lorenzo"));

// Ruta específica de San Lorenzo hacia Santa Ana
let rutaSanLorenzoBranch = [];
const sanLorenzoBranchStops = [
    'San Lorenzo',
    'Jìcaro',
    'Colonia San Antonio',
    'Santa Teresita',
    'Parada IEPROES',
    'Santa Ana'
];
rutaSanLorenzoBranch = sanLorenzoBranchStops
    .map(name => paradas.find(p => normalizeText(p.nombre) === normalizeText(name)))
    .filter(Boolean)
    .map(p => [p.lat, p.lng]);
if (rutaSanLorenzoBranch.length < 2 && sanLorenzoIndex !== -1 && santaAnaIndex !== -1) {
    rutaSanLorenzoBranch = [
        [paradas[sanLorenzoIndex].lat, paradas[sanLorenzoIndex].lng],
        [paradas[santaAnaIndex].lat, paradas[santaAnaIndex].lng]
    ];
}

// Ruta independiente desde Terminal TUDO Santa Ana hacia San Salvador
let rutaBaseTudos = [];
const terminalIndex = paradas.findIndex(p => normalizeText(p.nombre) === normalizeText("Terminal TUDO Santa Ana"));
const terminalSanSalvadorIndex = paradas.findIndex(p => normalizeText(p.nombre) === normalizeText("Terminal de San Salvador"));
const rutaBaseTudosStops = terminalIndex !== -1 && terminalSanSalvadorIndex !== -1
    ? paradas.slice(terminalIndex, terminalSanSalvadorIndex + 1)
    : [];
if (rutaBaseTudosStops.length > 1) {
    rutaBaseTudos = rutaBaseTudosStops.map(p => [p.lat, p.lng]);
}

async function drawBaseRoutes() {
    let mainCoords = rutaBaseMain;
    try {
        const snappedMain = await snapRouteThroughStops(rutaBaseMainStops);
        if (snappedMain && snappedMain.length > 1) mainCoords = snappedMain;
    } catch (err) {
        console.warn('Error al ajustar ruta principal a la calle', err);
    }

    L.polyline(mainCoords, { pane: 'routesPane', color: "#ff0000", weight: 4, opacity: 0.65 }).addTo(map);
    if (rutaBaseSanLorenzo.length > 1) {
        L.polyline(mainCoords, { pane: 'routesPane', color: "#00ff37", weight: 4, opacity: 0.65 }).addTo(map);
    }

    if (rutaBaseTudos.length > 1) {
        let tudosCoords = rutaBaseTudos;
        try {
            const snappedTudos = await snapRouteThroughStops(rutaBaseTudosStops);
            if (snappedTudos && snappedTudos.length > 1) tudosCoords = snappedTudos;
        } catch (err) {
            console.warn('Error al ajustar ruta TUDO a la calle', err);
        }
        L.polyline(tudosCoords, { pane: 'routesPane', color: "#007bff", weight: 4, opacity: 0.65 }).addTo(map);
    }
}

drawBaseRoutes().catch(err => console.warn('Error dibujando rutas base', err));

// Marcadores de paradas con imagen
paradas.forEach(function(parada) {
    const marker = L.marker([parada.lat, parada.lng], { icon: createStopIcon() })
        .addTo(map)
        .bindPopup(`
            <div class="stop-popup__card">
                ${parada.img
                    ? `<img src="${resolveImagePath(parada.img)}" alt="${parada.nombre}" class="stop-popup__image"
                           onerror="this.style.display='none'">`
                    : ''}
                <div class="stop-popup__content">
                    <div class="stop-popup__title">${parada.nombre}</div>
                    <div class="stop-popup__subtitle">Parada ESBUS</div>
                    <div class="stop-popup__desc">${getStopDescription(parada)}</div>
                </div>
            </div>
        `);

    marker.on('click', function() {
        showParadaInfo(parada);
    });
});

// Clic libre en el mapa (handler async para soportar snap-to-road)
map.on('click', async function(e) {
    await handleMapClick(e);
});

// ===========================
// UTILIDADES
// ===========================

function getDistanceKm(lat1, lon1, lat2, lon2) {
    const toRad = v => (v * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2)**2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function interpolateLatLng(start, end, t) {
    return {
        lat: start.lat + (end.lat - start.lat) * t,
        lng: start.lng + (end.lng - start.lng) * t
    };
}

// mult opcional: permite que la simulación ajuste el tiempo estimado
function getEstimatedTime(distance, mult) {
    if (mult === undefined) {
        // Si no se pasa mult, usa el estado actual de la simulación
        const tm = _currentTraffic ? _currentTraffic.mult : 1.0;
        const wm = _currentWeather ? _currentWeather.mult : 1.0;
        mult = tm * wm;
    }
    const base = distance * 1.5 * mult;
    const variation = 0.7 + Math.random() * 0.6;
    return Math.round(base * variation);
}

function normalizeText(text) {
    return text.trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function findStopByName(query) {
    if (!query) return null;
    const q = normalizeText(query);
    return paradas.find(p => normalizeText(p.nombre) === q) ||
           paradas.find(p => normalizeText(p.nombre).includes(q));
}

function getMatchingStops(query) {
    const q = normalizeText(query);
    if (!q) {
        return paradas.slice();
    }
    return paradas.filter(p => normalizeText(p.nombre).includes(q));
}

// ===========================
// SNAP-TO-ROAD (OSRM)
// ===========================
// Snap de un punto a la calzada usando el servicio "nearest" de OSRM
async function snapPointToRoad(point) {
    if (!point || typeof point.lat !== 'number' || typeof point.lng !== 'number') return point;
    try {
        const coords = `${point.lng},${point.lat}`;
        const url = OSRM_BASE_URL.replace('route/v1/driving/', 'nearest/v1/driving/') + coords + '?number=1';
        const res = await fetch(url);
        const data = await res.json();
        if (data && data.waypoints && data.waypoints[0] && data.waypoints[0].location) {
            const [lon, lat] = data.waypoints[0].location;
            return { lat: lat, lng: lon };
        }
    } catch (e) {
        console.warn('snapPointToRoad error', e);
    }
    return point;
}

// Obtiene la geometría real (array [lat,lng]) entre dos puntos usando OSRM route
async function snapSegmentWithOSRM(originPoint, destPoint) {
    try {
        const coordsStr = `${originPoint.lng},${originPoint.lat};${destPoint.lng},${destPoint.lat}`;
        const url = `${OSRM_BASE_URL}${coordsStr}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        const data = await res.json();
        if (data && data.code === 'Ok' && data.routes && data.routes[0]) {
            return data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
        }
    } catch (e) {
        console.warn('snapSegmentWithOSRM error', e);
    }
    return null;
}

// Pide a OSRM la ruta pasando por todas las paradas del segmento (mejor snap, evita saltos)
async function snapRouteThroughStops(segment) {
    if (!Array.isArray(segment) || segment.length < 2) return null;
    try {
        const coordsStr = segment.map(s => `${s.lng},${s.lat}`).join(';');
        const url = `${OSRM_BASE_URL}${coordsStr}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        const data = await res.json();
        if (data && data.code === 'Ok' && data.routes && data.routes[0]) {
            return data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
        }
    } catch (e) {
        console.warn('snapRouteThroughStops error', e);
    }
    return null;
}

function renderStopSuggestions(inputId, stops) {
    const list = document.getElementById(inputId + 'Suggestions');
    if (!list) return;
    if (!stops.length) {
        list.innerHTML = '';
        list.style.display = 'none';
        return;
    }
    list.innerHTML = stops.map(s => `
        <div class="suggestion-item" data-input="${inputId}" data-stop="${s.nombre}">
            ${s.nombre}
        </div>
    `).join('');
    list.style.display = 'block';
}

function hideSuggestions(inputId) {
    const list = document.getElementById(inputId + 'Suggestions');
    if (!list) return;
    list.innerHTML = '';
    list.style.display = 'none';
}

function selectSuggestion(inputId, stopName) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.value = stopName;
    hideSuggestions(inputId);
}

function handleSuggestionClick(event) {
    const item = event.target.closest('.suggestion-item');
    if (!item) return;
    selectSuggestion(item.dataset.input, item.dataset.stop);
}

function getSegment(origin, destination) {
    const oi = paradas.indexOf(origin);
    const di = paradas.indexOf(destination);
    if (oi === -1 || di === -1) return null;
    if (oi <= di) return paradas.slice(oi, di + 1);
    return paradas.slice(di, oi + 1).reverse();
}

// ===========================
// PANEL DE INFORMACIÓN
// ===========================

function showRouteInfo({ lat, lng, nombre }) {
    if (!infoPanel) return;

    selectedPreviewPoint = { lat, lng, nombre: nombre || 'Punto seleccionado' };

    const tag = document.getElementById('panelTag');
    if (tag) tag.textContent = selectedPreviewPoint.nombre;

    const distance = getDistanceKm(lat, lng, 13.765, -89.988);
    const timeMinutes = getEstimatedTime(distance);

    if (infoCoords)    infoCoords.textContent    = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    if (infoTime)      infoTime.textContent      = `${timeMinutes} min`;
    if (infoDistance)  infoDistance.textContent  = `${distance.toFixed(1)} km`;

    // Tráfico con color
    if (infoTraffic) {
        infoTraffic.textContent = getTrafficByHour();
        infoTraffic.style.color = _currentTraffic ? _currentTraffic.color : '#ffffff';
        infoTraffic.style.transition = 'color 0.4s ease';
    }

    // Clima con icono
    if (infoWeather) {
        infoWeather.textContent = getWeatherByHour();
    }

    if (infoObstruction) infoObstruction.textContent = 'Sin alertas';

    updateSelectionDisplay();
    infoPanel.classList.remove('hidden');
}

function showParadaInfo(parada) {
    selectedPreviewPoint = { lat: parada.lat, lng: parada.lng, nombre: parada.nombre };
    if (!routeStarted) {
        stopRouteAnimation();
        if (movingMarker) movingMarker.setLatLng([parada.lat, parada.lng]);
    }
    showRouteInfo(selectedPreviewPoint);
}

async function handleMapClick(event) {
    const { lat, lng } = event.latlng;
    // Intentamos hacer snap al eje de la carretera
    const snapped = await snapPointToRoad({ lat, lng });
    selectedPreviewPoint = { lat: snapped.lat, lng: snapped.lng, nombre: 'Punto seleccionado' };
    if (!routeStarted) {
        stopRouteAnimation();
        if (movingMarker) movingMarker.setLatLng([snapped.lat, snapped.lng]);
    }
    showRouteInfo(selectedPreviewPoint);
}

function updateSelectionDisplay() {
    // Origen
    if (infoStartPoint) {
        if (selectedStartPoint) {
            let minD = Infinity, closest = null;
            paradas.forEach(p => {
                const d = getDistanceKm(selectedStartPoint.lat, selectedStartPoint.lng, p.lat, p.lng);
                if (d < minD) { minD = d; closest = p; }
            });
            infoStartPoint.textContent = closest ? closest.nombre : 'Inicio';
        } else {
            infoStartPoint.textContent = '--';
        }
    }

    // Destino
    if (infoEndPoint) {
        if (selectedEndPoint) {
            let minD = Infinity, closest = null;
            paradas.forEach(p => {
                const d = getDistanceKm(selectedEndPoint.lat, selectedEndPoint.lng, p.lat, p.lng);
                if (d < minD) { minD = d; closest = p; }
            });
            infoEndPoint.textContent = closest ? closest.nombre : 'Destino';
        } else {
            infoEndPoint.textContent = '--';
        }
    }

    // Si ambos puntos están listos: distancia + tiempo reales (con factor tráfico/clima)
    if (selectedStartPoint && selectedEndPoint) {
        const dist = getDistanceKm(
            selectedStartPoint.lat, selectedStartPoint.lng,
            selectedEndPoint.lat,   selectedEndPoint.lng
        );
        const tm = _currentTraffic ? _currentTraffic.mult : 1.0;
        const wm = _currentWeather ? _currentWeather.mult : 1.0;
        const mins = getEstimatedTime(dist, tm * wm);
        const secs = Math.ceil(mins * 60);
        if (infoDistance) infoDistance.textContent = `${dist.toFixed(1)} km`;
        if (infoTime) infoTime.textContent = `${Math.floor(secs/60)}:${(secs%60).toString().padStart(2,'0')}`;
        if (startRouteButton) { startRouteButton.hidden = false; startRouteButton.disabled = false; }
    } else {
        if (infoDistance) infoDistance.textContent = '--';
        if (infoTime)     infoTime.textContent     = '--';
        if (startRouteButton) { startRouteButton.hidden = true; startRouteButton.disabled = true; }
    }
}

function setRoutePoint(role) {
    if (!selectedPreviewPoint) return;
    if (role === 'start') {
        selectedStartPoint = { ...selectedPreviewPoint };
        document.getElementById('origin').value = selectedStartPoint.nombre !== 'Punto seleccionado'
            ? selectedStartPoint.nombre : '';
        if (movingMarker) movingMarker.setLatLng([selectedStartPoint.lat, selectedStartPoint.lng]);
    }
    if (role === 'end') {
        selectedEndPoint = { ...selectedPreviewPoint };
        document.getElementById('destination').value = selectedEndPoint.nombre !== 'Punto seleccionado'
            ? selectedEndPoint.nombre : '';
    }
    updateSelectionDisplay();
}

// ===========================
// RUTA SELECCIONADA (línea azul)
// ===========================

function drawSelectedRouteLine() {
    if (!selectedStartPoint || !selectedEndPoint) return;

    if (selectedRouteLayer) { map.removeLayer(selectedRouteLayer); selectedRouteLayer = null; }
    if (routeStartMarker)   { map.removeLayer(routeStartMarker);   routeStartMarker   = null; }
    if (routeEndMarker)     { map.removeLayer(routeEndMarker);     routeEndMarker     = null; }

    let si = 0, minSD = Infinity, ei = paradas.length - 1, minED = Infinity;
    paradas.forEach((p, i) => {
        const ds = getDistanceKm(selectedStartPoint.lat, selectedStartPoint.lng, p.lat, p.lng);
        const de = getDistanceKm(selectedEndPoint.lat,   selectedEndPoint.lng,   p.lat, p.lng);
        if (ds < minSD) { minSD = ds; si = i; }
        if (de < minED) { minED = de; ei = i; }
    });

    // Si hay una geometría real calculada recientemente, úsala (evita saltos)
    let coords = null;
    if (Array.isArray(lastRoadCoords) && lastRoadCoords.length > 1) {
        coords = lastRoadCoords;
    } else {
        coords = [];
        if (ei >= si) { for (let i = si; i <= ei; i++) coords.push([paradas[i].lat, paradas[i].lng]); }
        else          { for (let i = si; i >= ei; i--) coords.push([paradas[i].lat, paradas[i].lng]); }
    }

    selectedRouteLayer = L.polyline(coords, { pane: 'routesPane', color: '#44d7ff', weight: 4, dashArray: '8 6' }).addTo(map);
    routeStartMarker = L.circleMarker([selectedStartPoint.lat, selectedStartPoint.lng],
        { pane: 'routesPane', radius: 7, color: '#1b75ff', fillColor: '#44d7ff', fillOpacity: 0.9 })
        .addTo(map).bindPopup('Origen');
    routeEndMarker = L.circleMarker([selectedEndPoint.lat, selectedEndPoint.lng],
        { pane: 'routesPane', radius: 7, color: '#ff5d5d', fillColor: '#ff8a8a', fillOpacity: 0.9 })
        .addTo(map).bindPopup('Destino');
}

// ===========================
// ANIMACIÓN DEL BUS
// ===========================

function stopRouteAnimation() {
    if (movingInterval) { clearInterval(movingInterval); movingInterval = null; }
    routeStarted = false;
}

function startRouteAnimation(startPoint, endPoint, routeCoords) {
    if (!map || !startPoint || !endPoint) return;

    let routePoints = [];
    if (Array.isArray(routeCoords) && routeCoords.length >= 2) {
        routePoints = routeCoords.map((point) => {
            if (Array.isArray(point)) return { lat: point[0], lng: point[1] };
            return { lat: point.lat, lng: point.lng };
        });
    }

    if (routePoints.length < 2) {
        let si = 0, minSD = Infinity, ei = paradas.length - 1, minED = Infinity;
        paradas.forEach((p, i) => {
            const ds = getDistanceKm(startPoint.lat, startPoint.lng, p.lat, p.lng);
            const de = getDistanceKm(endPoint.lat,   endPoint.lng,   p.lat, p.lng);
            if (ds < minSD) { minSD = ds; si = i; }
            if (de < minED) { minED = de; ei = i; }
        });

        if (ei >= si) { for (let i = si; i <= ei; i++) routePoints.push(paradas[i]); }
        else          { for (let i = si; i >= ei; i--) routePoints.push(paradas[i]); }
    }

    if (routePoints.length < 2) return;

    const segDists = [];
    let totalDist = 0;
    for (let i = 0; i < routePoints.length - 1; i++) {
        const d = getDistanceKm(routePoints[i].lat, routePoints[i].lng, routePoints[i+1].lat, routePoints[i+1].lng);
        segDists.push(d);
        totalDist += d;
    }
    const cumDists = segDists.reduce((acc, d, i) => { acc.push((acc[i-1]||0)+d); return acc; }, []);

    currentRouteTotalDistance    = totalDist;
    currentRouteTravelledDistance = 0;

    const busIcon = L.divIcon({
        className: 'bus-icon',
        html: '<div class="bus-marker">🚍</div>',
        iconSize: [32, 32], iconAnchor: [16, 16]
    });

    if (!movingMarker) {
        movingMarker = L.marker([routePoints[0].lat, routePoints[0].lng], { pane: 'routesPane', icon: busIcon, opacity: 0.95 })
            .addTo(map).bindPopup('Vehículo en movimiento');
    } else {
        movingMarker.setIcon(busIcon);
        movingMarker.setLatLng([routePoints[0].lat, routePoints[0].lng]);
    }

    // Velocidad ajustada por tráfico y clima
    const tm = _currentTraffic ? _currentTraffic.mult : 1.0;
    const wm = _currentWeather ? _currentWeather.mult : 1.0;
    const speed = 0.030 / (tm * wm);

    let travelled = 0;
    if (movingInterval) clearInterval(movingInterval);

    movingInterval = setInterval(() => {
        travelled += speed * 0.05;
        if (travelled >= totalDist) travelled = totalDist;
        currentRouteTravelledDistance = travelled;

        let segIdx = 0;
        while (segIdx < cumDists.length && travelled > cumDists[segIdx]) segIdx++;
        segIdx = Math.min(segIdx, segDists.length - 1);

        const segStart    = routePoints[segIdx];
        const segEnd      = routePoints[segIdx + 1] || routePoints[segIdx];
        const segStartD   = segIdx === 0 ? 0 : cumDists[segIdx - 1];
        const segProgress = segDists[segIdx] > 0 ? (travelled - segStartD) / segDists[segIdx] : 0;
        const pos = interpolateLatLng(segStart, segEnd, Math.min(Math.max(segProgress, 0), 1));
        movingMarker.setLatLng([pos.lat, pos.lng]);

        if (infoPanel && !infoPanel.classList.contains('hidden')) {
            const rem = Math.max(totalDist - travelled, 0);
            const remSecs = Math.ceil(rem / speed);
            if (infoDistance) infoDistance.textContent = `${rem.toFixed(1)} km`;
            if (infoTime) infoTime.textContent = `${Math.floor(remSecs/60)}:${(remSecs%60).toString().padStart(2,'0')}`;
        }

        if (travelled >= totalDist) {
            clearInterval(movingInterval); movingInterval = null; routeStarted = false;
            if (infoTime)     infoTime.textContent     = '00:00';
            if (infoDistance) infoDistance.textContent = '0 km';
        }
    }, 50);
}

// ===========================
// BÚSQUEDA DE RUTA (proyecto 1)
// ===========================

async function handleSearch() {
    const originText = document.getElementById('origin').value.trim();
    const destText   = document.getElementById('destination').value.trim();

    if (!originText || !destText) { showNotification('Ingresa origen y destino', 'error'); return; }

    const originStop = findStopByName(originText);
    const destStop   = findStopByName(destText);

    if (!originStop || !destStop) { showNotification('Parada no encontrada', 'error'); return; }

    const segment = getSegment(originStop, destStop);
    if (!segment || segment.length < 2) { showNotification('No se pudo generar la ruta', 'error'); return; }

    showNotification('Trazando ruta...', 'success');

    if (activeRouteLine)    map.removeLayer(activeRouteLine);
    if (originMarker)       map.removeLayer(originMarker);
    if (destinationMarker)  map.removeLayer(destinationMarker);

    // Intentamos obtener la geometría real pasando por todas las paradas del segmento (mejor seguimiento de carretera)
    let roadCoords = await snapRouteThroughStops(segment);
    if (!roadCoords) {
        // Fallback: intentar solo origen->destino
        roadCoords = await snapSegmentWithOSRM(originStop, destStop);
    }
    if (!roadCoords) roadCoords = segment.map(s => [s.lat, s.lng]);
    lastRoadCoords = roadCoords;

    activeRouteLine = L.polyline(roadCoords, {
        pane: 'routesPane', color: '#ff7b1f', weight: 6, opacity: 0.95
    }).addTo(map);

    originMarker = L.circleMarker([originStop.lat, originStop.lng],
        { pane: 'routesPane', radius: 9, color: '#0d47a1', fillColor: '#fff', fillOpacity: 1, weight: 3 })
        .addTo(map).bindPopup(`<b>Origen:</b> ${originStop.nombre}`);

    destinationMarker = L.circleMarker([destStop.lat, destStop.lng],
        { pane: 'routesPane', radius: 9, color: '#d32f2f', fillColor: '#fff', fillOpacity: 1, weight: 3 })
        .addTo(map).bindPopup(`<b>Destino:</b> ${destStop.nombre}`);

    map.fitBounds(activeRouteLine.getBounds(), { padding: [50, 50] });

    selectedStartPoint = originStop;
    selectedEndPoint   = destStop;
    updateSelectionDisplay();

    if (infoPanel) {
        const tag = document.getElementById('panelTag');
        if (tag) tag.textContent = `${originStop.nombre} → ${destStop.nombre}`;
        if (infoCoords) infoCoords.textContent = `${originStop.nombre} → ${destStop.nombre}`;

        // Tráfico con color
        if (infoTraffic) {
            infoTraffic.textContent = getTrafficByHour();
            infoTraffic.style.color = _currentTraffic ? _currentTraffic.color : '#ffffff';
        }
        // Clima con icono
        if (infoWeather) infoWeather.textContent = getWeatherByHour();
        if (infoObstruction) infoObstruction.textContent = 'Sin alertas';
        infoPanel.classList.remove('hidden');
    }

    drawSelectedRouteLine();
    stopRouteAnimation();
    // Pasamos la geometría real a la animación para que siga la carretera sin saltos
    startRouteAnimation(originStop, destStop, roadCoords);
    routeStarted = true;

    const distance = segment.reduce((sum, item, index) => {
        if (index === 0) return 0;
        return sum + getDistanceKm(segment[index - 1].lat, segment[index - 1].lng, item.lat, item.lng);
    }, 0);
    const fare = 0.50;

    await saveRoute({
        origin: originStop.nombre,
        destination: destStop.nombre,
        routeNumber: CURRENT_ROUTE_NUMBER,
        date: new Date().toISOString(),
        stops: segment.map(s => s.nombre),
        distanceKm: parseFloat(distance.toFixed(1)),
        fare
    });
    await renderHistory();
}

document.getElementById('searchBtn').addEventListener('click', handleSearch);

function formatDate(dateString) {
    if (!dateString) return '';
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return dateString;
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth()+1).toString().padStart(2, '0')}/${d.getFullYear()} ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
}

function getLocalHistory() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch (err) {
        return [];
    }
}

function saveLocalHistory(route) {
    const history = getLocalHistory();
    history.unshift(route);
    if (history.length > 50) history.length = 50;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

async function saveRoute(route) {
    try {
        let dateValue = new Date();
        if (route.date) {
            const parsed = new Date(route.date);
            if (!Number.isNaN(parsed.getTime())) {
                dateValue = parsed;
            }
        }

        const fecha = dateValue.toISOString().slice(0, 10);
        const hora = dateValue.toTimeString().split(' ')[0];

        const now = new Date();
        // Enviar el viaje al backend para guardarlo en la base de datos.
        const response = await fetch('../php/guardar_ruta.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                // Número de ruta que identifica a qué línea se está registrando el viaje.
                numeroRuta: route.routeNumber || CURRENT_ROUTE_NUMBER,
                // Datos del viaje a guardar.
                origen: route.origin,
                destino: route.destination,
                fecha,
                hora,
                fechaCompleta: route.date || now.toISOString()
            })
        });

        const text = await response.text();
        let data;
        try {
            data = JSON.parse(text);
        } catch (err) {
            console.error('guardarRuta response text', text);
            throw new Error('Respuesta inválida del servidor: ' + text);
        }

        if (!response.ok) {
            throw new Error('HTTP ' + response.status + ': ' + (data.error || text));
        }

        if (data.success) {
            saveLocalHistory(route);
            showNotification('Ruta guardada correctamente en la base de datos.', 'success');
            return true;
        }

        console.warn('guardarRuta error', data);
        saveLocalHistory(route);
        showNotification('No se pudo guardar el historial en el servidor: ' + (data.error || 'Error desconocido'), 'error');
        return false;
    } catch (err) {
        console.error('guardarRuta fetch error', err);
        saveLocalHistory(route);
        showNotification('No se pudo guardar el historial en el servidor: ' + err.message, 'error');
        return false;
    }
}

async function renderHistory() {
    const hp = document.getElementById('historyPanel');
    if (!hp) return;
    try {
        // Obtener el historial desde el servidor para mostrarlo en la interfaz.
        const response = await fetch('../php/obtener_historial.php');
        const data = await response.json();
        if (data.success && Array.isArray(data.rutas)) {
            renderHistoryUI(data.rutas, hp);
            return;
        }
        console.warn('obtenerHistorial error', data.error);
    } catch (err) {
        console.warn('obtenerHistorial fetch error', err);
    }
    renderHistoryUI(getLocalHistory(), hp);
}

function parseRouteFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const origin = params.get('origin');
    const destination = params.get('destination');
    if (!origin || !destination) return;

    const originInput = document.getElementById('origin');
    const destinationInput = document.getElementById('destination');
    if (originInput) originInput.value = origin;
    if (destinationInput) destinationInput.value = destination;

    handleSearch();
}

function renderHistoryUI(history, hp) {
    if (!history.length) { hp.innerHTML = '<h2>Historial de rutas</h2><p style="color:rgba(255,255,255,0.5);font-size:.85rem">No hay rutas guardadas.</p>'; return; }
    hp.innerHTML = `
        <h2>Historial de rutas</h2>
        ${history.map(r => `
            <div class="history-item">
                <strong>${r.origin} → ${r.destination}</strong>
                <small>${formatDate(r.date)}</small>
                <small>${Array.isArray(r.stops) ? r.stops.length : 0} paradas</small>
            </div>
        `).join('')}
        <div class="history-footer">
            <button id="clearHistory">Borrar historial</button>
        </div>
    `;
    document.getElementById('clearHistory').addEventListener('click', () => {
        // Borrar el historial guardado localmente y también en el servidor.
        localStorage.removeItem(STORAGE_KEY);
        fetch('../php/limpiar_historial.php', { method: 'POST' }).catch(() => {});
        renderHistory();
    });
}

document.getElementById('historyBtn').addEventListener('click', () => {
    const hp = document.getElementById('historyPanel');
    hp.classList.toggle('hidden');
    renderHistory();
});

// ===========================
// NOTIFICACIONES
// ===========================

const notifStyle = document.createElement('style');
notifStyle.textContent = `
    @keyframes slideIn  { from{transform:translateX(400px);opacity:0} to{transform:translateX(0);opacity:1} }
    @keyframes slideOut { from{transform:translateX(0);opacity:1} to{transform:translateX(400px);opacity:0} }
`;
document.head.appendChild(notifStyle);

function showNotification(message, type) {
    const n = document.createElement('div');
    n.style.cssText = `
        position:fixed;top:70px;right:20px;padding:12px 18px;
        background:${type === 'success' ? '#2e7d32' : '#c62828'};
        color:white;border-radius:8px;font-weight:600;font-size:.85rem;
        z-index:9999;box-shadow:0 4px 12px rgba(0,0,0,.3);
        animation:slideIn .3s ease;
    `;
    n.textContent = message;
    document.body.appendChild(n);
    setTimeout(() => { n.style.animation = 'slideOut .3s ease'; setTimeout(() => n.remove(), 300); }, 3000);
}

// ===========================
// INICIALIZACIÓN DEL PANEL
// ===========================

window.addEventListener('DOMContentLoaded', () => {
    infoPanel       = document.getElementById('infoPanel');
    infoTime        = document.getElementById('infoTime');
    infoDistance    = document.getElementById('infoDistance');
    infoTraffic     = document.getElementById('infoTraffic');
    infoWeather     = document.getElementById('infoWeather');
    infoObstruction = document.getElementById('infoObstruction');
    infoCoords      = document.getElementById('infoCoords');
    infoStartPoint  = document.getElementById('infoStartPoint');
    infoEndPoint    = document.getElementById('infoEndPoint');
    setStartButton  = document.getElementById('setStartButton');
    setEndButton    = document.getElementById('setEndButton');
    startRouteButton = document.getElementById('startRouteButton');

    // ── Arranca la simulación de tráfico y clima ──
    startTrafficSim();
    // Obtener clima real para Ahuachapán y Santa Ana al iniciar
    showRealWeatherForStops(['Ahuachapán', 'Santa Ana'], 'celsius').catch(() => {});

    const originInput = document.getElementById('origin');
    const destinationInput = document.getElementById('destination');

    if (originInput) {
        originInput.addEventListener('input', (event) => renderStopSuggestions('origin', getMatchingStops(event.target.value)));
        originInput.addEventListener('focus', (event) => renderStopSuggestions('origin', getMatchingStops(event.target.value)));
    }
    if (destinationInput) {
        destinationInput.addEventListener('input', (event) => renderStopSuggestions('destination', getMatchingStops(event.target.value)));
        destinationInput.addEventListener('focus', (event) => renderStopSuggestions('destination', getMatchingStops(event.target.value)));
    }

    document.addEventListener('click', function(event) {
        if (!event.target.closest('.input-wrapper')) {
            hideSuggestions('origin');
            hideSuggestions('destination');
        }
    });

    document.addEventListener('click', handleSuggestionClick);

    if (infoPanel)        infoPanel.classList.add('hidden');
    if (startRouteButton) { startRouteButton.hidden = true; startRouteButton.disabled = true; }

    document.getElementById('closeInfoPanel').addEventListener('click', () => {
        infoPanel.classList.add('hidden');
        if (startRouteButton) startRouteButton.hidden = true;
    });

    if (setStartButton) {
        setStartButton.addEventListener('click', () => setRoutePoint('start'));
    }
    if (setEndButton) {
        setEndButton.addEventListener('click', () => setRoutePoint('end'));
    }

    if (startRouteButton) {
        startRouteButton.addEventListener('click', async () => {
            if (selectedStartPoint && selectedEndPoint) {
                stopRouteAnimation();
                drawSelectedRouteLine();
                let routeCoords = selectedRouteLayer ? selectedRouteLayer.getLatLngs().map(p => [p.lat, p.lng]) : lastRoadCoords;
                if ((!routeCoords || routeCoords.length < 2) && selectedStartPoint && selectedEndPoint) {
                    // Intentar obtener geometría pasando por las paradas intermedias
                    const seg = getSegment(selectedStartPoint, selectedEndPoint);
                    if (seg && seg.length > 1) {
                        const snapped = await snapRouteThroughStops(seg);
                        if (snapped && snapped.length > 1) {
                            routeCoords = snapped;
                            lastRoadCoords = snapped;
                        }
                    }
                }
                startRouteAnimation(selectedStartPoint, selectedEndPoint, routeCoords);
                routeStarted = true;
                startRouteButton.hidden = true;
            }
        });
    }

    renderHistory();

    // ===========================
    // RESPONSIVE SEARCH BAR
    // ===========================

    const searchBar = document.querySelector('.search-bar');
    const searchBtn = document.getElementById('searchBtn');

    function toggleSearchBar() {
        if (window.innerWidth <= 768) {
            searchBar.classList.add('collapsed');
        } else {
            searchBar.classList.remove('collapsed');
        }
    }

    toggleSearchBar();

    searchBtn.addEventListener('click', function(event) {
        if (window.innerWidth <= 768 && searchBar.classList.contains('collapsed')) {
            searchBar.classList.remove('collapsed');
            event.preventDefault();
            document.getElementById('origin').focus();
        }
    });

    document.addEventListener('click', function(event) {
        if (window.innerWidth <= 768 &&
            !searchBar.contains(event.target) &&
            !searchBar.classList.contains('collapsed')) {
            searchBar.classList.add('collapsed');
        }
    });

    window.addEventListener('resize', toggleSearchBar);

    // ===========================
    // PANEL LATERAL (SIDE MENU)
    // ===========================
    const menuBtn       = document.getElementById('menuBtn');
    const sidePanel     = document.getElementById('sidePanel');
    const menuOverlay   = document.getElementById('menuOverlay');
    const closePanelBtn = document.getElementById('closePanelBtn');

    function openSidePanel() {
        sidePanel.classList.add('open');
        menuOverlay.classList.add('open');
    }

    function closeSidePanel() {
        sidePanel.classList.remove('open');
        menuOverlay.classList.remove('open');
    }

    menuBtn.addEventListener('click', openSidePanel);
    closePanelBtn.addEventListener('click', closeSidePanel);
    menuOverlay.addEventListener('click', closeSidePanel);

    document.getElementById('menuHorarios')?.addEventListener('click', () => {
        closeSidePanel();
        showNotification('Horarios (próximamente)', 'success');
    });

    document.getElementById('menuPuntos')?.addEventListener('click', () => {
        closeSidePanel();
        // Navega a la página de estados en la carpeta Estado
        window.location.href = '../../Estado/html/index.html';
    });

    document.getElementById('menuEstadisticas')?.addEventListener('click', () => {
        closeSidePanel();
        window.location.href = '../../Estadisticas/html/index.html';
    });

    document.getElementById('menuOcupacion')?.addEventListener('click', () => {
        closeSidePanel();
        window.location.href = '../../ocupacion/html/index.html';
    });

    document.getElementById('menuAjustes')?.addEventListener('click', () => {
        closeSidePanel();
        window.location.href = '../../perfil/html/index.html';
    });

    document.getElementById('menuMisRutas')?.addEventListener('click', () => {
        closeSidePanel();
        window.location.href = '../../html/index.html';
    });

    document.getElementById('menuNotificaciones')?.addEventListener('click', () => {
        closeSidePanel();
        showNotification('Notificaciones (próximamente)', 'success');
    });
});