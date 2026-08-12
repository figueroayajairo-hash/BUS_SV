// ===== DATA =====
const stops = [
  {
    id: 1,
    name: "Parque Central",
    routes: "Rutas 210 y 214",
    count: 18,
    estimated: false,
    maxCapacity: 30,
    status: "normal",
    lastBus: "Hace 1 min",
    nextBus: "4 min",
    incident: null,
  },
  {
    id: 2,
    name: "Col. Bella Vista",
    routes: "Ruta 210",
    count: 4,
    estimated: false,
    maxCapacity: 30,
    status: "normal",
    lastBus: "Hace 2 min",
    nextBus: "15 min",
    incident: null,
  },
  {
    id: 3,
    name: "Mercado Municipal",
    routes: "Rutas 210 y 214",
    count: 24,
    estimated: true,
    maxCapacity: 30,
    status: "warning",
    lastBus: null,
    nextBus: "11 min",
    incident: null,
  },
  {
    id: 4,
    name: "Parada El Calvario",
    routes: "Ruta 214",
    count: 11,
    estimated: true,
    maxCapacity: 20,
    status: "danger",
    lastBus: null,
    nextBus: null,
    incident: ["Parada con incidencia reportada. Bus puede no detenerse aquí."],
    incidentBadge: "1 activa",
  },
  {
    id: 5,
    name: "Terminal Ahuachapán",
    routes: "Rutas 210 y 214",
    count: 7,
    estimated: false,
    maxCapacity: 30,
    status: "normal",
    lastBus: "Hace 3 min",
    nextBus: "7 min",
    incident: null,
  },
  {
    id: 6,
    name: "Parada San Lorenzo",
    routes: "Ruta 214",
    count: 3,
    estimated: false,
    maxCapacity: 30,
    status: "normal",
    lastBus: "Hace 4 min",
    nextBus: "20 min",
    incident: null,
  },
];

// ===== BANCO DE INCIDENCIAS POSIBLES =====
const INCIDENT_POOL = [
  "Bus con desperfecto mecánico en camino.",
  "Retraso por congestionamiento vial en la zona.",
  "Manifestación o bloqueo en los alrededores.",
  "Clima adverso disminuye la velocidad de la ruta.",
  "Parada temporalmente inhabilitada por mantenimiento de vía."
];

// ===== HELPERS =====
const STATUS_COLORS = {
  normal:   "var(--accent-blue)",
  warning:  "var(--accent-yellow)",
  danger:   "var(--accent-red)",
  inactive: "var(--text-secondary)",
};

function getStatusColor(status) {
  return STATUS_COLORS[status] || STATUS_COLORS.normal;
}

function buildPeopleIcons(count) {
  const shown = Math.min(count, 20);
  return Array(shown).fill(`<span class="person-icon">🧍</span>`).join("");
}

function buildBarFill(count, max) {
  return Math.min((count / max) * 100, 100);
}

function animateDelay(index) {
  return `animation-delay: ${index * 80}ms`;
}

function getStatusLabel(stop) {
  if (stop.incident && stop.incident.length > 0) return "Incidencia";
  if (stop.status === "warning") return "Advertencia";
  if (stop.status === "danger") return "Peligro";
  return "Normal";
}

function estimateWaitTime(stop) {
  if (stop.nextBus) return stop.nextBus;
  const base = Math.ceil(stop.count / 3);
  const extra = stop.status === "danger" ? 5 : stop.status === "warning" ? 3 : 2;
  return `~${Math.max(base + extra, 3)} min`;
}

// ===== RENDER =====
function renderCard(stop, index) {
  const color = getStatusColor(stop.status);
  const barPct = buildBarFill(stop.count, stop.maxCapacity);
  const icons = buildPeopleIcons(stop.count);
  const occupancyPercent = Math.round((stop.count / stop.maxCapacity) * 100);
  const statusLabel = getStatusLabel(stop);
  const statusClass = (stop.incident && stop.incident.length > 0) ? "incident" : stop.status;
  const estimatedWait = estimateWaitTime(stop);

  const incidentBadgeHtml = stop.incidentBadge
    ? `<span class="incident-badge">⚠ ${stop.incidentBadge}</span>`
    : "";

  const countClass = stop.estimated ? "people-count estimated" : "people-count";
  const countPrefix = stop.estimated ? "~" : "";

  const lastBusHtml = stop.lastBus
    ? `<span class="last-bus"><span class="last-bus-icon">⬤</span>${stop.lastBus}</span>`
    : `<span class="ia-badge">🤖 Estimación IA</span>`;

  const nextBusHtml = `<span class="next-bus">Próximo bus: ${estimatedWait}</span>`;

  let incidentAlertHtml = "";
  if (stop.incident && stop.incident.length > 0) {
    const listItems = stop.incident.map(inc => `<li style="margin-bottom: 2px;">⚠ ${inc}</li>`).join("");
    incidentAlertHtml = `
      <div class="incident-alert" style="flex-direction: column; align-items: flex-start; gap: 4px;">
        <ul style="list-style: none; padding: 0; margin: 0; width: 100%; text-align: left;">
          ${listItems}
        </ul>
        <span class="no-info-tag" style="align-self: flex-end; margin-top: 4px;">Sin info exacta</span>
      </div>
    `;
  }

  return `
    <div class="stop-card" style="--status-color: ${color}; ${animateDelay(index)}">
      <div class="card-header">
        <div class="stop-name-wrap">
          <div class="stop-dot"></div>
          <div>
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:4px;">
              <span class="stop-name">${stop.name}</span>
              ${incidentBadgeHtml}
            </div>
            <div class="stop-routes">${stop.routes}</div>
          </div>
        </div>
      </div>

      <div class="status-row">
        <span class="status-pill ${statusClass}">${statusLabel}</span>
        <span class="occupancy-text">${occupancyPercent}% ocupación</span>
      </div>

      <div class="people-row">
        <span class="${countClass}">${countPrefix}${stop.count}</span>
        <span class="people-label">personas esperando${stop.estimated ? " (est.)" : ""}</span>
      </div>

      <div class="bar-track">
        <div class="bar-fill" style="width: ${barPct}%"></div>
      </div>
      <div class="bar-meta">Capacidad máxima: ${stop.maxCapacity} personas</div>

      <div class="people-icons">${icons}</div>

      ${incidentAlertHtml}

      <div class="card-footer">
        ${lastBusHtml}
        ${nextBusHtml}
      </div>
    </div>
  `;
}

// ===== STATE =====
const STORAGE_KEY = "esbus-page-state";

const state = {
  searchTerm: "",
  activeFilter: "all",
};

function loadSavedState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    state.searchTerm = saved.searchTerm || "";
    state.activeFilter = saved.activeFilter || "all";
    const searchInput = document.getElementById("searchInput");
    if (searchInput) searchInput.value = state.searchTerm;
    updateFilterButtons(state.activeFilter);
  } catch (error) {
    console.warn("No se pudo cargar el estado guardado:", error);
  }
}

function savePageState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    searchTerm: state.searchTerm,
    activeFilter: state.activeFilter,
  }));
}

function updateFilterButtons(activeFilter) {
  document.querySelectorAll(".filter-btn").forEach((button) => {
    const isActive = button.dataset.filter === activeFilter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function renderGrid() {
  const grid = document.getElementById("stopsGrid");
  const filteredStops = getFilteredStops();

  if (!filteredStops.length) {
    grid.innerHTML = `<div class="empty-state">No se encontraron paradas con esos filtros. Ajusta la búsqueda o los filtros.</div>`;
    return;
  }

  grid.innerHTML = filteredStops.map((stop, i) => renderCard(stop, i)).join("");
}

function getFilteredStops() {
  const term = state.searchTerm.trim().toLowerCase();
  return stops.filter((stop) => {
    const matchesSearch =
      !term ||
      stop.name.toLowerCase().includes(term) ||
      stop.routes.toLowerCase().includes(term);

    const hasIncidents = stop.incident && stop.incident.length > 0;

    const matchesFilter =
      state.activeFilter === "all" ||
      (state.activeFilter === "incident" && hasIncidents) ||
      (state.activeFilter !== "all" && state.activeFilter !== "incident" && stop.status === state.activeFilter);

    return matchesSearch && matchesFilter;
  });
}

// ===== LIVE CLOCK =====
function formatTime12h(date) {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "PM" : "AM";
  const hours12 = hours % 12 || 12;
  return `${hours12}:${minutes} ${period}`;
}

// ===== SIMULATE LIVE DATA =====
function simulateLiveUpdate() {
  const statuses = ["normal", "warning", "danger"];

  stops.forEach((stop) => {
    // 1. Variación de pasajeros
    const delta = Math.floor(Math.random() * 3) - 1;
    stop.count = Math.max(0, stop.count + delta);

    // 2. Intercambio aleatorio de colores/estados primarios
    const randomStatusIndex = Math.floor(Math.random() * statuses.length);
    stop.status = statuses[randomStatusIndex];

    // 3. Manejo aleatorio de múltiples incidencias (50% de probabilidad)
    if (Math.random() > 0.5) {
      const shuffled = [...INCIDENT_POOL].sort(() => 0.5 - Math.random());
      const numberOfIncidents = Math.floor(Math.random() * 3) + 1;
      
      stop.incident = shuffled.slice(0, numberOfIncidents);
      stop.incidentBadge = `${numberOfIncidents} activas`;
      stop.status = "danger"; // Prioriza color rojo ante incidentes
    } else {
      stop.incident = null;
      stop.incidentBadge = null;
    }
  });

  renderGrid();
  showNotifications();
}

let lastRefreshTime = new Date();

function updateTimestamp() {
  const now = new Date();
  const minutesAgo = Math.floor((now - lastRefreshTime) / 60000);
  const timeAgo = minutesAgo === 0 ? "menos de 1 min" : `${minutesAgo} min`;
  document.getElementById("lastUpdate").textContent =
    `Última actualización: hace ${timeAgo} · ${formatTime12h(now)}`;
}

function showNotifications() {
  const incidentStops = stops.filter((stop) => stop.incident && stop.incident.length > 0);
  const bar = document.getElementById("notificationsBar");
  const text = document.getElementById("notificationText");

  if (incidentStops.length > 0) {
    bar.hidden = false;
    text.textContent = `Hay ${incidentStops.length} paradas con incidencias activas. Usa el filtro para verlas.`;
    return;
  }

  bar.hidden = true;
}

function setFilter(filter) {
  state.activeFilter = filter;
  updateFilterButtons(filter);
  renderGrid();
  showNotifications();
  savePageState();
}

function attachControlEvents() {
  const searchInput = document.getElementById("searchInput");
  const refreshBtn = document.getElementById("refreshBtn");
  const viewIncidentsBtn = document.getElementById("viewIncidentsBtn");

  if (searchInput) {
    searchInput.addEventListener("input", (event) => {
      state.searchTerm = event.target.value;
      savePageState();
      renderGrid();
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      simulateLiveUpdate();
      lastRefreshTime = new Date();
      updateTimestamp();
    });
  }

  if (viewIncidentsBtn) {
    viewIncidentsBtn.addEventListener("click", () => setFilter("incident"));
  }

  document.querySelectorAll(".filter-btn").forEach((button) => {
    button.addEventListener("click", () => setFilter(button.dataset.filter));
  });
}

function init() {
  loadSavedState();
  lastRefreshTime = new Date();
  renderGrid();
  updateTimestamp();
  showNotifications();
  attachControlEvents();

  setInterval(() => {
    simulateLiveUpdate();
    lastRefreshTime = new Date();
    updateTimestamp();
  }, 300000);
}

window.addEventListener("DOMContentLoaded", init);