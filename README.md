# ₿ CryptoPulse — Crypto Market Overview

A live cryptocurrency market dashboard built with vanilla HTML, CSS, and JavaScript. No frameworks, no UI libraries — just clean, fast, production-grade frontend code.

---

## 🚀 Live Demo

> **Deployed URL:** https://aishusss100.github.io/Crypto_Market_Overview/
> **GitHub Repo:** https://github.com/Aishusss100/Crypto_Market_Overview

---

## ✨ Features

### Level 1 — Market Viewer
- Fetches top 50 cryptocurrencies from the [CoinGecko API](https://www.coingecko.com/en/api)
- Displays: coin name, symbol, current price, 24h price change %
- Price change is **green** for positive, **red** for negative
- Auto-refreshes data every **30 seconds**
- Shows an error banner if the API call fails

### Level 2 — Search & Watchlist
- **Search input** filters coins by name or symbol in real time
- **Add to Watchlist** star button (☆/★) on every card
- **Watchlist section** appears at the top when coins are starred, showing selected coins separately
- Watchlist is **persisted in `localStorage`** — survives page refreshes and browser restarts
- Watchlist is **loaded from `localStorage`** on page load automatically

---

## 🗂 Project Structure

```
cryptopulse/
├── index.html      # App shell & layout
├── style.css       # All styling (CSS variables, cards, animations)
├── app.js          # Data fetching, rendering, search & watchlist logic
└── README.md       # This file
```

---

## 🏗 Architecture

### `index.html`
Defines the page skeleton:
- Sticky header with logo and live refresh indicator
- Search bar and sort controls
- Watchlist section (hidden by default, shown when watchlist is non-empty)
- Market overview card grid (renders skeleton cards on load)
- Footer with data attribution

### `style.css`
- **CSS custom properties** for dark and light themes (`--bg`, `--green`, `--red`, etc.)
- **Card-based layout** using CSS Grid with `auto-fill` for responsive columns
- Dynamic `--card-accent` variable per card drives the top border color (green/red)
- Skeleton shimmer loading state using CSS `@keyframes`
- Fully responsive — adapts to mobile with tighter grid columns

### `app.js`
- **State**: `allCoins[]`, `watchlist[]`, `searchQuery`, `sortField`, `sortDir`
- `fetchMarketData()` — async fetch from CoinGecko, updates state, triggers renders
- `renderMarketCards()` — filters and sorts `allCoins`, builds card HTML
- `renderWatchlistCards()` — filters `allCoins` by `watchlist[]`, shows/hides section
- `buildCard(coin, index)` — pure function that returns a card HTML string
- `toggleWatchlist(coinId)` — adds/removes ID from `watchlist[]`, saves to localStorage
- `toggleTheme()` — switches dark/light mode, persists to localStorage
- `setSort(field)` — updates sort field/direction, re-renders cards
- `startAutoRefresh()` — sets a 30-second interval calling `fetchMarketData()`

### Data Flow

```
CoinGecko API
     │
     ▼
fetchMarketData()
     │
     ├──► allCoins[] (state)
     │
     ├──► renderMarketCards()  ──► #market-grid
     │         └── filtered by searchQuery + sorted
     │
     └──► renderWatchlistCards() ──► #watchlist-grid
               └── filtered by watchlist[]
```

### localStorage Schema

```json
Key:   "cryptopulse_watchlist"
Value: ["bitcoin", "ethereum", "solana"]

Key:   "cryptopulse_theme"
Value: "dark" | "light"

Key:   "cryptopulse_sort"
Value: { "field": "market_cap", "dir": "desc" }
```

---

## 🛠 Running Locally

No build step required. Just open the file in a browser:

```bash
# Option 1 — Open directly
open index.html

# Option 2 — Serve with VS Code Live Server
# Install the Live Server extension, right-click index.html → Open with Live Server

# Option 3 — Python HTTP server
python3 -m http.server 3000
# then visit http://localhost:3000
```

---

## 🌐 Deployment

Deployed via **GitHub Pages** from the `main` branch.

```bash
git add .
git commit -m "your message"
git push
```

Changes go live automatically at:
https://aishusss100.github.io/Crypto_Market_Overview/
