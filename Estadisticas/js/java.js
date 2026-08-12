const STORAGE_KEY = 'esbus_routes_history';

function loadHistory() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
        return [];
    }
}

function computeStats(history) {
    const today = new Date();
    const currentDay = today.getDay();
    const diff = today.getDate() - currentDay + (currentDay === 0 ? -6 : 1);
    const monday = new Date(today.setDate(diff));
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    const weeklyTrips = history.filter(item => {
        const date = new Date(item.date);
        return date >= monday && date <= sunday;
    });

    const totalTrips = weeklyTrips.length;
    const totalKm = weeklyTrips.reduce((sum, item) => sum + (parseFloat(item.distanceKm) || 0), 0);
    const totalFare = weeklyTrips.reduce((sum, item) => sum + (parseFloat(item.fare) || 0), 0);

    return { totalTrips, totalKm, totalFare };
}

function renderStats(stats) {
    const tripsCount = document.getElementById('tripsCount');
    const kmCount = document.getElementById('kmCount');
    const totalFare = document.getElementById('totalFare');
    const tripsDelta = document.getElementById('tripsDelta');
    const kmSubtext = document.getElementById('kmSubtext');
    const fareSubtext = document.getElementById('fareSubtext');

    if (tripsCount) tripsCount.textContent = stats.totalTrips;
    if (kmCount) kmCount.textContent = stats.totalKm.toFixed(1);
    if (totalFare) totalFare.textContent = `$${stats.totalFare.toFixed(2)}`;
    if (tripsDelta) tripsDelta.textContent = `↑ +${stats.totalTrips} vs semana pasada`;
    if (kmSubtext) kmSubtext.textContent = `+${stats.totalKm.toFixed(1)} km vs semana pasada`;
    if (fareSubtext) fareSubtext.textContent = `+$${stats.totalFare.toFixed(2)} vs semana pasada`;
}

function getWeeklyData(history) {
    const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sab', 'Dom'];
    const tripsByDay = [0, 0, 0, 0, 0, 0, 0];

    const today = new Date();
    const currentDay = today.getDay();
    const diff = today.getDate() - currentDay + (currentDay === 0 ? -6 : 1);
    const monday = new Date(today.setDate(diff));
    monday.setHours(0, 0, 0, 0);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    history.forEach(item => {
        const date = new Date(item.date);
        if (date >= monday && date <= sunday) {
            const dayOfWeek = date.getDay();
            const index = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
            tripsByDay[index]++;
        }
    });

    return { days, tripsByDay };
}

function renderDailyTripsChart(history) {
    const container = document.getElementById('dailyTripsChart');
    if (!container) return;

    const { days, tripsByDay } = getWeeklyData(history);
    const maxTrips = Math.max(...tripsByDay, 1);
    const maxIndex = tripsByDay.indexOf(Math.max(...tripsByDay));

    container.innerHTML = days.map((day, index) => {
        const trips = tripsByDay[index];
        const height = (trips / maxTrips) * 100;
        const barClass = index === maxIndex && trips > 0 ? 'bar-highest' : '';

        return `
            <div class="bar-container">
                <div class="bar-count">${trips}</div>
                <div class="bar ${barClass}" style="height: ${height}%;"></div>
                <div class="bar-label">${day}</div>
            </div>
        `;
    }).join('');
}

function loadAndRenderHistory() {
    const history = loadHistory();
    const stats = computeStats(history);
    renderStats(stats);
    renderDailyTripsChart(history);
}

document.addEventListener('DOMContentLoaded', () => {
    const backButton = document.querySelector('.back-button');
    if (backButton) {
        backButton.addEventListener('click', () => {
            window.location.href = '../../esbus/html/index.html';
        });
    }

    loadAndRenderHistory();
});
