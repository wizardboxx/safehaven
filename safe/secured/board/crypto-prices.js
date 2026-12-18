
const COINS = {
    BTC: "bitcoin",
    ETH: "ethereum",
    SOL: "solana",
    DOGE: "dogecoin",
    ADA: "cardano",
    XRP: "ripple",
    DOT: "polkadot"
};

let cryptoData = {};
let activeMoverTab = "gainers";

// Fetch through your Node.js backend to avoid CORS
const API_URL = "https://safehaven-qguy.onrender.com/api/crypto-prices";

// FORMAT PRICE
function formatPrice(price) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: price < 1 ? 4 : 2,
        maximumFractionDigits: price < 1 ? 6 : 2
    }).format(price);
}

// FORMAT CHANGE
function formatChange(change) {
    return `${change >= 0 ? "+" : ""}${change.toFixed(2)}%`;
}

// UPDATE CHANGE COLOR
function updateChange(element, change) {
    element.textContent = formatChange(change);

    element.classList.remove("positive", "negative");

    element.classList.add(
        change >= 0 ? "positive" : "negative"
    );
}

// FETCH LIVE CRYPTO PRICES
async function fetchCryptoPrices() {
    try {
        console.log("Fetching live cryptocurrency prices...");

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid API response");
        }

        data.forEach(coin => {
            cryptoData[coin.symbol.toUpperCase()] = {
                price: coin.current_price,
                change: coin.price_change_percentage_24h ?? 0
            };
        });

        updateWatchlist();
        updateTopMovers();
        updateTradingPairs();

        console.log("Live cryptocurrency prices updated successfully.");

    } catch (error) {
        console.error("Price update failed:", error);
    }
}

// WATCHLIST
function updateWatchlist() {
    document.querySelectorAll(".watchlist-item").forEach(item => {
        const symbol = item.querySelector(".coin-symbol")
            ?.textContent.trim().toUpperCase();

        const coin = cryptoData[symbol];

        if (!coin) return;

        const price = item.querySelector(".coin-price");
        const change = item.querySelector(".coin-change");

        if (price) {
            price.textContent = formatPrice(coin.price);
        }

        if (change) {
            updateChange(change, coin.change);
        }
    });
}

// TOP MOVERS
function updateTopMovers() {
    const list = document.querySelector(".movers-list");

    if (!list) return;

    const items = Array.from(
        list.querySelectorAll(".mover-item")
    );

    items.sort((a, b) => {
        const symbolA = a.querySelector(".coin-symbol")
            ?.textContent.trim().toUpperCase();

        const symbolB = b.querySelector(".coin-symbol")
            ?.textContent.trim().toUpperCase();

        const changeA = cryptoData[symbolA]?.change ?? 0;
        const changeB = cryptoData[symbolB]?.change ?? 0;

        return activeMoverTab === "gainers"
            ? changeB - changeA
            : changeA - changeB;
    });

    items.forEach((item, index) => {
        const symbol = item.querySelector(".coin-symbol")
            ?.textContent.trim().toUpperCase();

        const coin = cryptoData[symbol];

        if (coin) {
            const price = item.querySelector(".mover-price");
            const change = item.querySelector(".mover-change");

            if (price) {
                price.textContent = formatPrice(coin.price);
            }

            if (change) {
                updateChange(change, coin.change);
            }
        }

        const rank = item.querySelector(".mover-rank");

        if (rank) {
            rank.textContent = index + 1;
        }

        list.appendChild(item);
    });
}

// BTC/USD AND ETH/USD
function updateTradingPairs() {
    document.querySelectorAll(".trading-pair").forEach(pair => {
        const card = pair.closest(".card");

        const title = card?.querySelector(".card-title")
            ?.textContent.trim();

        const symbol = title?.split("/")[0];

        const coin = cryptoData[symbol];

        if (!coin) return;

        const price = pair.querySelector(".pair-price");
        const change = pair.querySelector(".pair-change");

        if (price) {
            price.textContent = formatPrice(coin.price);
        }

        if (change) {
            updateChange(change, coin.change);
        }
    });
}

// GAINERS / LOSERS BUTTONS
function setupMoverTabs() {
    document.querySelectorAll(".movers-tab").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll(".movers-tab").forEach(tab => {
                tab.classList.remove("active");
            });

            button.classList.add("active");

            activeMoverTab = button.textContent
                .trim()
                .toLowerCase();

            updateTopMovers();
        });
    });
}

// INITIALIZE
document.addEventListener("DOMContentLoaded", () => {
    setupMoverTabs();

    // Fetch immediately
    fetchCryptoPrices();

    // Refresh every 60 seconds
    setInterval(fetchCryptoPrices, 60000);
});