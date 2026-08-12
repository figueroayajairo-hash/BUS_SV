// ===== DATA INICIAL CON COORDENADAS SIMULADAS =====
const BASE_LAT = 13.9214;
const BASE_LNG = -89.8450;

// Trazado de calles incluyendo nombres específicos para paradas intermedias
// Organizados en orden secuencial de ruta
const ROUTE_210_PATH = [
  { coords: [13.9165, -89.8485], name: "Terminal Sur (Salida)" },
  { coords: [13.9190, -89.8485], name: "Parada El Espino" }, 
  { coords: [13.9190, -89.8450], name: "Hospital Nacional Ahuachapán" }, 
  { coords: [13.9214, -89.8450], name: "PARQUE CENTRAL (Destino)" }, 
  { coords: [13.9214, -89.8415], name: "Plaza Mayor Este" }, 
  { coords: [13.9255, -89.8415], name: "Estación Centro Norte" }
];

const ROUTE_214_PATH = [
  { coords: [13.9240, -89.8530], name: "Entrada desde Ataco (CA-8)" }, 
  { coords: [13.9240, -89.8450], name: "Cruces 2a Av. Norte" }, 
  { coords: [13.9214, -89.8450], name: "PARQUE CENTRAL (Destino)" }, 
  { coords: [13.9185, -89.8450], name: "Parada Arco Durán" }, 
  { coords: [13.9185, -89.8390], name: "Salida hacia San Lorenzo" }
];

const comparisons = [
  {
    id: 1,
    title: "Ruta 210 — Bus A",
    occupancy: "28%",
    occupancyStatus: "success",
    capacityLabel: "Baja",
    seats: "36 disponibles",
    arrival: "~4 minutos",
    arrivalMins: 4, 
    waiting: "18 esperando",
    note: "GPS en vivo",
    highlight: "Mejor opción",
    theme: "success",
    destination: "Parque Central → Estación Centro",
    routePath: ROUTE_210_PATH,
    lat: ROUTE_210_PATH[1].coords[0],
    lng: ROUTE_210_PATH[1].coords[1]
  },
  {
    id: 2,
    title: "Ruta 214 — Bus B",
    occupancy: "22%",
    occupancyStatus: "success",
    capacityLabel: "Baja",
    seats: "~39 libres",
    arrival: "~18 minutos",
    arrivalMins: 18,
    waiting: "Ahuchapán → San Lorenzo",
    note: "Estimado",
    destination: "Sale de terminal en",
    theme: "blue",
    routePath: ROUTE_214_PATH,
    lat: ROUTE_214_PATH[0].coords[0],
    lng: ROUTE_214_PATH[0].coords[1]
  },
  {
    id: 3,
    title: "Ruta 210 — Bus B",
    occupancy: "61%",
    occupancyStatus: "warning",
    capacityLabel: "Media",
    seats: "~19 disponibles",
    arrival: "~11 minutos",
    arrivalMins: 11,
    waiting: "18 esperando",
    note: "Estimado",
    destination: "Parque Central → San Lorenzo",
    theme: "warning",
    routePath: ROUTE_210_PATH,
    lat: ROUTE_210_PATH[2].coords[0],
    lng: ROUTE_210_PATH[2].coords[1]
  },
  {
    id: 4,
    title: "Ruta 214 — Bus A",
    occupancy: "89%",
    occupancyStatus: "danger",
    capacityLabel: "Alta",
    seats: "Solo 5",
    arrival: "~7 minutos",
    arrivalMins: 7,
    waiting: "No recomendado",
    note: "GPS en vivo",
    destination: "Áhuachapán → San Lorenzo",
    theme: "danger",
    routePath: ROUTE_214_PATH,
    lat: ROUTE_214_PATH[1].coords[0],
    lng: ROUTE_214_PATH[1].coords[1]
  },
];

const NOTES_POOL = ["GPS en vivo", "Estimado", "Histórico IA"];
const LABELS_POOL = {
  success: { text: "Baja", theme: "success", color: "#62d1a0" },
  warning: { text: "Media", theme: "warning", color: "#ffd25f" },
  danger: { text: "Alta", theme: "danger", color: "#ff5f7a" },
  blue: { text: "Baja", theme: "blue", color: "#73bfff" }
};

let map = null;
let mapMarkers = {}; 
let mapLines = {};    
let isMapView = false;

function formatTime12h(date) {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes} ${period}`;
}

// ===== INICIALIZAR EL MAPA BASE =====
function initMap() {
  if (map) return;

  map = L.map('liveMap').setView([BASE_LAT, BASE_LNG], 14);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CARTO'
  }).addTo(map);

  // Icono personalizado para el usuario (Parque Central)
  L.marker([BASE_LAT, BASE_LNG]).addTo(map)
    .bindPopup('📍 <b>Tu ubicación:</b> Parque Central')
    .openPopup();

  updateMapMarkers();
}

// ===== ACTUALIZAR MARCADORES, LÍNEAS Y VENTANAS POPUP CON ITINERARIO INTELIGENTE =====
function updateMapMarkers() {
  if (!map) return;

  comparisons.forEach(bus => {
    const statusColor = LABELS_POOL[bus.occupancyStatus]?.color || "#73bfff";
    
    const busIcon = L.divIcon({
      className: 'custom-bus-marker',
      html: `<div style="background-color: ${statusColor}; border: 2px solid #fff; width: 16px; height: 16px; border-radius: 50%; box-shadow: 0 0 10px ${statusColor}; cursor: pointer;"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });

    // Calcula el trayecto doblando correctamente en las esquinas
    const dynamicPath = calculateDynamicPath(bus);

    if (mapLines[bus.id]) {
      mapLines[bus.id].setLatLngs(dynamicPath);
      mapLines[bus.id].setStyle({ color: statusColor }); 
    } else {
      mapLines[bus.id] = L.polyline(dynamicPath, {
        color: statusColor,
        weight: 3,
        opacity: 0.7,
        dashArray: '6, 6' 
      }).addTo(map);
    }

    // Genera el Timeline del Popup del mapa
    const popupContent = generateSmartTimelineHTML(bus);

    if (mapMarkers[bus.id]) {
      mapMarkers[bus.id].setLatLng([bus.lat, bus.lng]);
      mapMarkers[bus.id].setIcon(busIcon);
      mapMarkers[bus.id].setPopupContent(popupContent);
    } else {
      const marker = L.marker([bus.lat, bus.lng], { icon: busIcon }).addTo(map)
        .bindPopup(popupContent);
      mapMarkers[bus.id] = marker;
    }
  });
}

// ===== CORRECCIÓN DE ENRUTAMIENTO: SIGUE LAS CALLES EN ÁNGULOS RECTOS =====
function calculateDynamicPath(bus) {
  const destination = [BASE_LAT, BASE_LNG]; 
  const path = [];

  // 1. Encontrar cuál es el punto de control/esquina más cercana al bus
  let closestIndex = 0;
  let minDistance = Infinity;

  bus.routePath.forEach((point, index) => {
    const dist = Math.hypot(point.coords[0] - bus.lat, point.coords[1] - bus.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closestIndex = index;
    }
  });

  // La línea arranca exactamente en las coordenadas vivas del bus
  path.push([bus.lat, bus.lng]);

  // 2. Trazar los puntos intermedios de la calle hasta llegar al Parque Central
  const destIndex = bus.routePath.findIndex(pt => pt.coords[0] === BASE_LAT && pt.coords[1] === BASE_LNG);

  if (destIndex !== -1) {
    if (closestIndex < destIndex) {
      // Si el bus viene antes de la parada central, mete las esquinas en orden ascendente
      for (let i = closestIndex + 1; i <= destIndex; i++) {
        path.push(bus.routePath[i].coords);
      }
    } else if (closestIndex > destIndex) {
      // Si viene desde el otro extremo de la ruta, las añade en reversa
      for (let i = closestIndex - 1; i >= destIndex; i--) {
        path.push(bus.routePath[i].coords);
      }
    }
  }

  // La línea termina exactamente en el centro del marcador de usuario
  path.push(destination);
  return path;
}

// ===== GENERADOR DE LÍNEA DE TIEMPO (ETA) EN EL POPUP =====
function generateSmartTimelineHTML(bus) {
  let html = `
    <div style="font-family: system-ui, sans-serif; min-width: 220px; color: #fff; background: #1a1a1e; padding: 4px; border-radius: 6px;">
      <b style="color: #73bfff; font-size: 13px; display:block; margin-bottom:4px;">📈 Cronograma Predictivo (ETA)</b>
      <span style="font-size:11px; color:#aaa; display:block; margin-bottom:10px;">${bus.title} (${bus.note})</span>
      <div style="border-left: 2px dashed #444; margin-left: 6px; padding-left: 12px; position: relative;">
  `;

  let passedBusLocation = false;

  // Evaluamos la esquina más cercana para saber el progreso del viaje
  let closestIndex = 0;
  let minDistance = Infinity;
  bus.routePath.forEach((point, index) => {
    const dist = Math.hypot(point.coords[0] - bus.lat, point.coords[1] - bus.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closestIndex = index;
    }
  });

  const destIndex = bus.routePath.findIndex(pt => pt.coords[0] === BASE_LAT && pt.coords[1] === BASE_LNG);

  bus.routePath.forEach((point, index) => {
    let statusLabel = "";
    let dotColor = "#555";

    if (index === closestIndex) {
      passedBusLocation = true;
      statusLabel = ` <span style='color:${LABELS_POOL[bus.occupancyStatus].color}; font-weight:bold;'>(Actual)</span>`;
      dotColor = LABELS_POOL[bus.occupancyStatus].color;
    } else if (!passedBusLocation) {
      statusLabel = " <span style='color:#666;'>(Ya pasó)</span>";
      dotColor = "#333";
    } else {
      // Cálculo predictivo basado en las paradas que le quedan por visitar en secuencia
      const diffStations = Math.abs(index - closestIndex);
      const estimatedStationMins = bus.arrivalMins + (diffStations * 3);
      statusLabel = ` <span style='color:#ffd25f; font-weight:500;'>~ ${estimatedStationMins} min</span>`;
      dotColor = "#ffd25f";
    }

    html += `
      <div style="margin-bottom: 10px; position: relative; font-size: 11px; line-height: 14px;">
        <div style="position: absolute; left: -17px; top: 3px; width: 8px; height: 8px; background: ${dotColor}; border-radius: 50%; box-shadow: 0 0 5px ${dotColor};"></div>
        <b style="color: #eee;">${point.name}</b><br>${statusLabel}
      </div>
    `;
  });

  html += `</div></div>`;
  return html;
}

// ===== SIMULACIÓN CON MOVIMIENTO DE PUNTOS Y LÍNEAS =====
function simulateLiveUpdate() {
  const grid = document.getElementById("comparisonGrid");
  
  if (grid && !isMapView) {
    grid.classList.add("shuffling");
  }

  setTimeout(() => {
    comparisons.forEach((item) => {
      const randomPct = Math.floor(Math.random() * 86) + 10;
      item.occupancy = `${randomPct}%`;

      let status = "success";
      if (randomPct > 75) status = "danger";
      else if (randomPct > 45) status = "warning";
      
      item.occupancyStatus = status;
      item.capacityLabel = LABELS_POOL[status].text;
      item.theme = LABELS_POOL[status].theme;

      const totalSeats = 45;
      const remainingSeats = Math.max(0, Math.round(totalSeats * (1 - randomPct / 100)));
      item.seats = remainingSeats === 0 ? "Lleno" : `${remainingSeats} disponibles`;

      const randomArrival = Math.floor(Math.random() * 24) + 2;
      item.arrivalMins = randomArrival; 
      item.arrival = `~${randomArrival} minutos`;

      item.note = NOTES_POOL[Math.floor(Math.random() * NOTES_POOL.length)];
      item.highlight = null;

      // El bus cambia de esquina de control de forma aleatoria
      const totalPoints = item.routePath.length;
      const randomPointIndex = Math.floor(Math.random() * totalPoints);
      const targetCorner = item.routePath[randomPointIndex].coords;

      item.lat = targetCorner[0] + (Math.random() - 0.5) * 0.00015;
      item.lng = targetCorner[1] + (Math.random() - 0.5) * 0.00015;
    });

    comparisons.sort(() => 0.5 - Math.random());

    const bestBus = comparisons.find(bus => bus.occupancyStatus === "success");
    if (bestBus) {
      bestBus.highlight = "Mejor opción";
    }

    renderComparisonCards();
    
    if (map) updateMapMarkers();
    updateCurrentTime();

    if (grid && !isMapView) {
      grid.classList.remove("shuffling");
    }
  }, 250);
}

// ===== RENDER LISTA =====
function renderComparisonCards() {
  const grid = document.getElementById("comparisonGrid");
  if (grid) {
    grid.innerHTML = comparisons.map((item) => renderCard(item)).join("");
  }
}

function renderCard(item) {
  const badgeHtml = item.highlight ? `<span class="badge best">${item.highlight}</span>` : "";
  const dotClass = `small-dot ${item.occupancyStatus}`;
  const pillClass = `occupancy-pill ${item.occupancyStatus}`;

  return `
    <article class="card ${item.theme}" onclick="focusBusOnMap(${item.id})" style="cursor: pointer;">
      <div class="card-top">
        <div>
          <p class="card-title">${item.title}</p>
          <p class="card-subtitle">Ocupación</p>
        </div>
        ${badgeHtml}
      </div>
      <div class="card-body">
        <div class="stat-row"><span class="stat-label">Ocupación</span><span class="stat-value">${item.occupancy} — ${item.capacityLabel}</span></div>
        <div class="stat-row"><span class="stat-label">Asientos libres</span><span class="stat-value">${item.seats}</span></div>
        <div class="stat-row"><span class="stat-label">Llega en</span><span class="stat-value">${item.arrival}</span></div>
        <div class="stat-row"><span class="stat-label">Personas en parada</span><span class="stat-value">${item.waiting}</span></div>
        <div class="data-block">
          <div class="data-item"><span>Destino</span><span>${item.destination}</span></div>
          <div class="data-item"><span>Dato</span><span>${item.note}</span></div>
        </div>
      </div>
      <div class="footer-row">
        <span class="footer-note estimate">${item.note === "Estimado" ? "~Estimado" : item.note}</span>
        <span class="${pillClass}"><span class="${dotClass}"></span>${item.capacityLabel}</span>
      </div>
    </article>
  `;
}

// ===== ENFOQUE Y SEGUIMIENTO AUTOMÁTICO DESDE LA TARJETA =====
function focusBusOnMap(busId) {
  const selectedBus = comparisons.find(bus => bus.id === busId);
  if (!selectedBus) return;

  isMapView = true;
  
  const toggleBtn = document.getElementById("toggleViewBtn");
  const cardsGrid = document.getElementById("comparisonGrid");
  const mapContainer = document.getElementById("mapContainer");

  if (toggleBtn) toggleBtn.textContent = "📋 Ver Lista";
  if (cardsGrid) cardsGrid.style.display = "none";
  if (mapContainer) mapContainer.className = "map-visible";

  initMap();

  setTimeout(() => {
    if (map) {
      map.invalidateSize(); 
      
      map.flyTo([selectedBus.lat, selectedBus.lng], 16, {
        animate: true,
        duration: 1.2 
      });

      if (mapMarkers[busId]) {
        mapMarkers[busId].openPopup();
      }
    }
  }, 150);
}

function updateCurrentTime() {
  const timeEl = document.getElementById("currentTime");
  if (timeEl) {
    const now = new Date();
    timeEl.textContent = `Ahora ${formatTime12h(now)}`;
  }
}

function setupControls() {
  document.getElementById("backHome")?.addEventListener("click", () => {
    if (window.history.length > 1) { window.history.back(); } 
    else { window.location.href = "index.html"; }
  });

  document.getElementById("refreshCompBtn")?.addEventListener("click", simulateLiveUpdate);

  const toggleBtn = document.getElementById("toggleViewBtn");
  const cardsGrid = document.getElementById("comparisonGrid");
  const mapContainer = document.getElementById("mapContainer");

  toggleBtn?.addEventListener("click", () => {
    isMapView = !isMapView;
    if (isMapView) {
      toggleBtn.textContent = "📋 Ver Lista";
      if (cardsGrid) cardsGrid.style.display = "none";
      if (mapContainer) mapContainer.className = "map-visible";
      
      initMap();
      
      setTimeout(() => {
        if (map) map.invalidateSize();
      }, 200);
    } else {
      toggleBtn.textContent = "🗺️ Ver Mapa";
      if (cardsGrid) cardsGrid.style.display = "grid";
      if (mapContainer) mapContainer.className = "map-hidden";
    }
  });
}

function init() {
  renderComparisonCards();
  updateCurrentTime();
  setupControls();
  setInterval(simulateLiveUpdate, 12000);
}

window.addEventListener("DOMContentLoaded", init);