
(() => {
    "use strict";

    const MARKET_API_URL = "https://safehaven-qguy.onrender.com/api/stock-prices";
    const REFRESH_INTERVAL = 60000;

    const DEFAULT_WATCHLIST = [
        "AAPL",
        "NVDA",
        "MSFT",
        "TSLA",
        "META"
    ];

    const ICONS = {
        AAPL: "A",
        NVDA: "N",
        MSFT: "M",
        TSLA: "T",
        JPM: "J",
        NFLX: "N",
        SPOT: "S",
        META: "M",
        AMZN: "A",
        GOOGL: "G",
        KO: "K",
        INTC: "I",
        MCD: "M",
        GME: "G",
        AMD: "A",
        ORCL: "O",
        AVGO: "A",
        CRM: "C",
        COST: "C",
        WMT: "W",
        DIS: "D",
        PFE: "P",
        BAC: "B",
        UBER: "U"
    };

    let marketPrices = [];
    let activeMoverTab = "gainers";
    let refreshTimer = null;

    const formatPrice = (price) => {
        return Number(price).toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
            minimumFractionDigits: 2,
            maximumFractionDigits: 4
        });
    };

    const formatChange = (change) => {
        const value = Number(change);

        if (!Number.isFinite(value)) return "N/A";

        return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
    };

    const getChangeClass = (change) => {
        const value = Number(change);

        if (value > 0) return "market-positive";
        if (value < 0) return "market-negative";

        return "market-neutral";
    };

    const getWatchlist = () => {
        try {
            const saved = JSON.parse(
                localStorage.getItem("dashboardWatchlist")
            );

            if (Array.isArray(saved)) {
                return saved.filter(
                    ticker => typeof ticker === "string"
                );
            }
        } catch (error) {
            console.warn("Watchlist could not be loaded:", error);
        }

        return [...DEFAULT_WATCHLIST];
    };

    const updateStatus = (id, message, state = "live") => {
        const element = document.getElementById(id);

        if (!element) return;

        const dot = element.parentElement?.querySelector(
            ".market-live-dot"
        );

        element.textContent = message;

        if (dot) {
            dot.classList.remove("stale", "offline");

            if (state === "stale") {
                dot.classList.add("stale");
            }

            if (state === "offline") {
                dot.classList.add("offline");
            }
        }
    };

    const createAssetRow = (asset, rank = null) => {
        const ticker = asset.ticker;
        const change = Number(asset.changePct);
        const icon = ICONS[ticker] || ticker.charAt(0);

        return `
            <a
                href="markets.html?ticker=${encodeURIComponent(ticker)}"
                class="market-asset-row"
                title="View ${ticker} market details"
            >
                <div class="market-asset-left">
                    <div class="market-asset-icon">
                        ${rank !== null ? rank : icon}
                    </div>

                    <div class="market-asset-details">
                        <span class="market-asset-name">
                            ${asset.name}
                        </span>

                        <span class="market-asset-symbol">
                            ${ticker}
                        </span>
                    </div>
                </div>

                <div class="market-asset-right">
                    <span class="market-asset-price">
                        ${formatPrice(asset.price)}
                    </span>

                    <span class="market-asset-change ${getChangeClass(change)}">
                        ${formatChange(change)}
                    </span>
                </div>
            </a>
        `;
    };

    const renderMovers = () => {
        const container = document.getElementById("moversList");

        if (!container) return;

        const sorted = [...marketPrices]
            .filter(asset =>
                Number.isFinite(Number(asset.changePct)) &&
                Number.isFinite(Number(asset.price))
            )
            .sort((a, b) => {
                return activeMoverTab === "gainers"
                    ? Number(b.changePct) - Number(a.changePct)
                    : Number(a.changePct) - Number(b.changePct);
            });

        const filtered = activeMoverTab === "gainers"
            ? sorted.filter(asset => Number(asset.changePct) > 0)
            : sorted.filter(asset => Number(asset.changePct) < 0);

        if (!filtered.length) {
            container.innerHTML = `
                <div class="market-empty">
                    No ${activeMoverTab} available in the current feed.
                </div>
            `;
            return;
        }

        container.innerHTML = filtered
            .slice(0, 5)
            .map((asset, index) => createAssetRow(asset, index + 1))
            .join("");
    };

    const renderWatchlist = () => {
        const container = document.getElementById("watchlistList");

        if (!container) return;

        const watchlist = getWatchlist();

        const assets = watchlist
            .map(ticker =>
                marketPrices.find(
                    asset => asset.ticker === ticker
                )
            )
            .filter(Boolean);

        if (!assets.length) {
            container.innerHTML = `
                <div class="market-empty">
                    No watchlist assets available.
                    <br>
                    Add supported stocks from Markets.
                </div>
            `;
            return;
        }

        container.innerHTML = assets
            .map(asset => createAssetRow(asset))
            .join("");
    };

    const loadMarketData = async () => {
        try {
            const response = await fetch(MARKET_API_URL, {
                method: "GET",
                cache: "no-store"
            });

            if (!response.ok) {
                throw new Error(
                    `Market request failed: ${response.status}`
                );
            }

            const data = await response.json();

            if (!Array.isArray(data.prices)) {
                throw new Error("Invalid market response.");
            }

            marketPrices = data.prices.filter(asset =>
                asset &&
                typeof asset.ticker === "string" &&
                Number.isFinite(Number(asset.price))
            );

            renderMovers();
            renderWatchlist();

            const updated = data.lastUpdated
                ? new Date(data.lastUpdated).toLocaleTimeString()
                : new Date().toLocaleTimeString();

            const isStale = Boolean(data.stale);

            const statusMessage = data.available === false
                ? "Market feed unavailable"
                : `${data.source || "Market feed"} · Updated ${updated}`;

            const status = isStale || data.available === false
                ? "stale"
                : "live";

            updateStatus("moversUpdated", statusMessage, status);
            updateStatus("watchlistUpdated", statusMessage, status);

        } catch (error) {
            console.error("Dashboard market error:", error);

            updateStatus(
                "moversUpdated",
                "Market data unavailable",
                "offline"
            );

            updateStatus(
                "watchlistUpdated",
                "Market data unavailable",
                "offline"
            );

            const movers = document.getElementById("moversList");
            const watchlist = document.getElementById("watchlistList");

            if (!marketPrices.length) {
                if (movers) {
                    movers.innerHTML = `
                        <div class="market-error">
                            Unable to load market prices.
                        </div>
                    `;
                }

                if (watchlist) {
                    watchlist.innerHTML = `
                        <div class="market-error">
                            Unable to load watchlist prices.
                        </div>
                    `;
                }
            }
        }
    };

    const initializeMoverTabs = () => {
        const tabs = document.getElementById("moversTabs");

        if (!tabs) return;

        tabs.addEventListener("click", (event) => {
            const button = event.target.closest("[data-tab]");

            if (!button) return;

            activeMoverTab = button.dataset.tab;

            tabs.querySelectorAll(".movers-tab").forEach(tab => {
                tab.classList.toggle("active", tab === button);
            });

            renderMovers();
        });
    };

    const initialize = () => {
        initializeMoverTabs();

        loadMarketData();

        if (refreshTimer) {
            clearInterval(refreshTimer);
        }

        refreshTimer = setInterval(
            loadMarketData,
            REFRESH_INTERVAL
        );
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize);
    } else {
        initialize();
    }
})();