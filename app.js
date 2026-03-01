// ── Config ─────────────────────────────────────
const API_URL =
  "https://api.coingecko.com/api/v3/coins/markets" +
  "?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false" +
  "&price_change_percentage=24h";

const REFRESH_INTERVAL = 30000;
const WATCHLIST_KEY    = "cryptopulse_watchlist";
const THEME_KEY        = "cryptopulse_theme";
const SORT_KEY         = "cryptopulse_sort";

// ── State ──────────────────────────────────────
let allCoins    = [];
let watchlist   = loadWatchlist();
let searchQuery = "";
let sortField   = loadSort().field;   // "market_cap" | "current_price" | "price_change_percentage_24h"
let sortDir     = loadSort().dir;     // "desc" | "asc"
let refreshTimer = null;

// ── DOM ────────────────────────────────────────
const marketGrid      = document.getElementById("market-grid");
const watchlistGrid   = document.getElementById("watchlist-grid");
const watchlistSection= document.getElementById("watchlist-section");
const watchlistCount  = document.getElementById("watchlist-count");
const coinCount       = document.getElementById("coin-count");
const errorBanner     = document.getElementById("error-banner");
const lastUpdated     = document.getElementById("last-updated");
const searchInput     = document.getElementById("search-input");
const sortDirBtn      = document.getElementById("sort-dir-btn");
const tooltip         = document.getElementById("coin-tooltip");
const ttVolume        = document.getElementById("tt-volume");
const ttAth           = document.getElementById("tt-ath");
const ttSupply        = document.getElementById("tt-supply");
const ttAthChange     = document.getElementById("tt-ath-change");

// ── Theme ──────────────────────────────────────
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || "dark";
  applyTheme(saved);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const btn = document.getElementById("theme-toggle");
  btn.querySelector(".theme-icon").textContent = theme === "dark" ? "🌙" : "☀️";
  localStorage.setItem(THEME_KEY, theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
}

// ── Sort ───────────────────────────────────────
function loadSort() {
  try {
    return JSON.parse(localStorage.getItem(SORT_KEY)) || { field: "market_cap", dir: "desc" };
  } catch { return { field: "market_cap", dir: "desc" }; }
}

function saveSort() {
  localStorage.setItem(SORT_KEY, JSON.stringify({ field: sortField, dir: sortDir }));
}

function setSort(field) {
  // clicking the same field flips direction
  if (sortField === field) {
    sortDir = sortDir === "desc" ? "asc" : "desc";
  } else {
    sortField = field;
    sortDir = "desc";
  }
  saveSort();
  updateSortUI();
  renderMarketCards();
}

function toggleSortDir() {
  sortDir = sortDir === "desc" ? "asc" : "desc";
  saveSort();
  updateSortUI();
  renderMarketCards();
}

function updateSortUI() {
  // highlight active sort button
  document.querySelectorAll(".sort-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.sort === sortField);
  });
  // update direction button arrow
  sortDirBtn.textContent = sortDir === "desc" ? "↓" : "↑";
  sortDirBtn.title = sortDir === "desc" ? "Descending — click to reverse" : "Ascending — click to reverse";
}

function getSortedCoins(coins) {
  return [...coins].sort((a, b) => {
    const va = a[sortField] ?? 0;
    const vb = b[sortField] ?? 0;
    return sortDir === "desc" ? vb - va : va - vb;
  });
}

// ── Fetch Data ─────────────────────────────────
async function fetchMarketData() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("API Error");

    allCoins = await response.json();

    renderMarketCards();
    renderWatchlistCards();
    hideError();
    updateTimestamp();

  } catch (error) {
    console.error("Fetch failed:", error);
    showError();
  }
}

// ── Search ─────────────────────────────────────
function handleSearch() {
  searchQuery = searchInput.value.toLowerCase().trim();
  renderMarketCards();
}

// ── Render Market Cards ────────────────────────
function renderMarketCards() {
  const filtered = allCoins.filter(coin =>
    coin.name.toLowerCase().includes(searchQuery) ||
    coin.symbol.toLowerCase().includes(searchQuery)
  );

  const sorted = getSortedCoins(filtered);
  coinCount.textContent = `${sorted.length} coins`;

  if (sorted.length === 0) {
    marketGrid.innerHTML = `<div class="empty-state">No coins found for "<strong>${searchQuery}</strong>"</div>`;
    return;
  }

  marketGrid.innerHTML = sorted.map((coin, i) => buildCard(coin, i)).join("");
  attachTooltipListeners(marketGrid);
}

// ── Render Watchlist Cards ─────────────────────
function renderWatchlistCards() {
  const watchlistCoins = allCoins.filter(c => watchlist.includes(c.id));

  if (watchlistCoins.length === 0) {
    watchlistSection.classList.add("hidden");
    return;
  }

  watchlistSection.classList.remove("hidden");
  watchlistCount.textContent = `${watchlistCoins.length} coin${watchlistCoins.length !== 1 ? "s" : ""}`;
  watchlistGrid.innerHTML = getSortedCoins(watchlistCoins).map((coin, i) => buildCard(coin, i)).join("");
  attachTooltipListeners(watchlistGrid);
}

// ── Build Card ─────────────────────────────────
function buildCard(coin, index) {
  const change     = coin.price_change_percentage_24h || 0;
  const isPositive = change >= 0;
  const inWatchlist = watchlist.includes(coin.id);
  const accentColor = isPositive ? "var(--green)" : "var(--red)";

  return `
    <div class="crypto-card"
      style="--card-accent: ${accentColor}; animation-delay: ${index * 0.04}s"
      data-coin-id="${coin.id}">

      <div class="card-top">
        <div class="card-identity">
          <img src="${coin.image}" class="card-icon" alt="${coin.name}" loading="lazy" />
          <div>
            <div class="card-name">${coin.name}</div>
            <div class="card-symbol">${coin.symbol.toUpperCase()}</div>
          </div>
        </div>
        <button
          class="watchlist-btn ${inWatchlist ? "in-watchlist" : ""}"
          onclick="toggleWatchlist('${coin.id}')"
          title="${inWatchlist ? "Remove from watchlist" : "Add to watchlist"}"
        >${inWatchlist ? "★" : "☆"}</button>
      </div>

      <div class="card-divider"></div>

      <div class="card-bottom">
        <div class="card-price">$${formatPrice(coin.current_price)}</div>
        <div class="card-change ${isPositive ? "positive" : "negative"}">
          ${isPositive ? "▲" : "▼"} ${Math.abs(change).toFixed(2)}%
        </div>
      </div>

      <div class="card-mcap">
        <span class="mcap-label">MKT CAP</span>
        <span class="mcap-value">$${formatMarketCap(coin.market_cap)}</span>
      </div>

    </div>`;
}

// ── Tooltip ────────────────────────────────────
function attachTooltipListeners(grid) {
  grid.querySelectorAll(".crypto-card").forEach(card => {
    card.addEventListener("mouseenter", (e) => showTooltip(e, card.dataset.coinId));
    card.addEventListener("mouseleave", hideTooltip);
    card.addEventListener("mousemove", moveTooltip);
  });
}

function showTooltip(e, coinId) {
  const coin = allCoins.find(c => c.id === coinId);
  if (!coin) return;

  const athChange = coin.ath_change_percentage ?? 0;
  ttVolume.textContent    = "$" + formatMarketCap(coin.total_volume);
  ttAth.textContent       = "$" + formatPrice(coin.ath);
  ttSupply.textContent    = formatSupply(coin.circulating_supply) + " " + coin.symbol.toUpperCase();
  ttAthChange.textContent = (athChange >= 0 ? "+" : "") + athChange.toFixed(2) + "%";
  ttAthChange.className   = "tooltip-val " + (athChange >= 0 ? "positive" : "negative");

  tooltip.classList.remove("hidden");
  moveTooltip(e);
}

function moveTooltip(e) {
  const pad = 16;
  let x = e.clientX + pad;
  let y = e.clientY + pad;

  // keep inside viewport
  if (x + 230 > window.innerWidth)  x = e.clientX - 230 - pad;
  if (y + 160 > window.innerHeight) y = e.clientY - 160 - pad;

  tooltip.style.left = x + "px";
  tooltip.style.top  = y + "px";
}

function hideTooltip() {
  tooltip.classList.add("hidden");
}

// ── Watchlist ──────────────────────────────────
function toggleWatchlist(coinId) {
  if (watchlist.includes(coinId)) {
    watchlist = watchlist.filter(id => id !== coinId);
  } else {
    watchlist.push(coinId);
  }
  saveWatchlist();
  renderMarketCards();
  renderWatchlistCards();
}

function loadWatchlist() {
  try { return JSON.parse(localStorage.getItem(WATCHLIST_KEY)) || []; }
  catch { return []; }
}

function saveWatchlist() {
  localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
}

// ── Formatters ─────────────────────────────────
function formatPrice(price) {
  if (!price) return "0.00";
  if (price >= 1) return price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return price.toFixed(6);
}

function formatMarketCap(val) {
  if (!val) return "N/A";
  if (val >= 1e12) return (val / 1e12).toFixed(2) + "T";
  if (val >= 1e9)  return (val / 1e9).toFixed(2) + "B";
  if (val >= 1e6)  return (val / 1e6).toFixed(2) + "M";
  return val.toLocaleString();
}

function formatSupply(val) {
  if (!val) return "N/A";
  if (val >= 1e9) return (val / 1e9).toFixed(2) + "B";
  if (val >= 1e6) return (val / 1e6).toFixed(2) + "M";
  if (val >= 1e3) return (val / 1e3).toFixed(2) + "K";
  return val.toLocaleString();
}

function updateTimestamp() {
  lastUpdated.textContent = "Updated " + new Date().toLocaleTimeString();
}

function showError()    { errorBanner.classList.remove("hidden"); }
function hideError()    { errorBanner.classList.add("hidden"); }
function dismissError() { errorBanner.classList.add("hidden"); }

// ── Auto Refresh ───────────────────────────────
function startAutoRefresh() {
  clearInterval(refreshTimer);
  refreshTimer = setInterval(fetchMarketData, REFRESH_INTERVAL);
}

// ── Init ───────────────────────────────────────
(function init() {
  initTheme();
  updateSortUI();
  fetchMarketData();
  startAutoRefresh();
})();