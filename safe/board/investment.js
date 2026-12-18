// investment.js - Investment Portfolio Dashboard Controller

(function () {
    const RATES = {
        USD: 1,
        USDT: 1,
        BTC: 43256
    };

    const DEFAULT_STOCKS = [
        {
            ticker: 'AAPL',
            name: 'Apple Inc.',
            sector: 'Technology',
            exchange: 'NASDAQ',
            shares: 0,
            avgBuyPrice: 0,
            currentPrice: 224.80,
            dayChangePct: 1.42,
            dividendYieldPct: 0.48,
            lastBuyDate: '2026-10-18'
        },
        {
            ticker: 'NVDA',
            name: 'NVIDIA Corporation',
            sector: 'Semiconductors',
            exchange: 'NASDAQ',
            shares: 0,
            avgBuyPrice: 0,
            currentPrice: 146.90,
            dayChangePct: 3.18,
            dividendYieldPct: 0.03,
            lastBuyDate: '2026-11-04'
        },
        {
            ticker: 'MSFT',
            name: 'Microsoft Corporation',
            sector: 'Technology',
            exchange: 'NASDAQ',
            shares: 0,
            avgBuyPrice: 0,
            currentPrice: 432.40,
            dayChangePct: 0.76,
            dividendYieldPct: 0.72,
            lastBuyDate: '2026-09-22'
        },
        {
            ticker: 'TSLA',
            name: 'Tesla, Inc.',
            sector: 'Automotive & EV',
            exchange: 'NASDAQ',
            shares: 0,
            avgBuyPrice: 0,
            currentPrice: 236.50,
            dayChangePct: -1.85,
            dividendYieldPct: 0.00,
            lastBuyDate: '2026-11-12'
        },
        {
            ticker: 'JPM', name: 'JPMorgan Chase & Co.', sector: 'Financials', exchange: 'NYSE',
            shares: 0, avgBuyPrice: 0, currentPrice: 238.10, dayChangePct: 1.05,
            dividendYieldPct: 2.15, lastBuyDate: '2026-08-30'
        },
        { ticker: 'NFLX', name: 'Netflix Inc.', sector: 'Communication Services', exchange: 'NASDAQ', shares: 0, avgBuyPrice: 0, currentPrice: 894.20, dayChangePct: 1.84, dividendYieldPct: 0, lastBuyDate: null },
        { ticker: 'SPOT', name: 'Spotify Technology', sector: 'Communication Services', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 468.75, dayChangePct: 2.15, dividendYieldPct: 0, lastBuyDate: null },
        { ticker: 'META', name: 'Meta Platforms', sector: 'Technology', exchange: 'NASDAQ', shares: 0, avgBuyPrice: 0, currentPrice: 612.90, dayChangePct: 1.28, dividendYieldPct: 0.32, lastBuyDate: null },
        { ticker: 'AMZN', name: 'Amazon.com Inc.', sector: 'Consumer Discretionary', exchange: 'NASDAQ', shares: 0, avgBuyPrice: 0, currentPrice: 214.65, dayChangePct: 0.96, dividendYieldPct: 0, lastBuyDate: null },
        { ticker: 'GOOGL', name: 'Alphabet Inc.', sector: 'Communication Services', exchange: 'NASDAQ', shares: 0, avgBuyPrice: 0, currentPrice: 179.30, dayChangePct: 0.74, dividendYieldPct: 0.45, lastBuyDate: null },
        { ticker: 'KO', name: 'Coca-Cola Co.', sector: 'Consumer Staples', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 63.45, dayChangePct: 0.34, dividendYieldPct: 3.05, lastBuyDate: null },
        { ticker: 'INTC', name: 'Intel Corporation', sector: 'Semiconductors', exchange: 'NASDAQ', shares: 0, avgBuyPrice: 0, currentPrice: 24.80, dayChangePct: -0.65, dividendYieldPct: 2.10, lastBuyDate: null },
        { ticker: 'MCD', name: "McDonald's Corp.", sector: 'Consumer Discretionary', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 296.10, dayChangePct: 0.52, dividendYieldPct: 2.20, lastBuyDate: null },
        { ticker: 'GME', name: 'GameStop Corp.', sector: 'Consumer Discretionary', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 28.45, dayChangePct: 4.38, dividendYieldPct: 0, lastBuyDate: null }
,
        { ticker: 'AMD', name: 'Advanced Micro Devices', sector: 'Semiconductors', exchange: 'NASDAQ', shares: 0, avgBuyPrice: 0, currentPrice: 168.50, dayChangePct: 1.35, dividendYieldPct: 0.00, lastBuyDate: null },
        { ticker: 'ORCL', name: 'Oracle Corporation', sector: 'Technology', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 188.20, dayChangePct: 0.82, dividendYieldPct: 1.05, lastBuyDate: null },
        { ticker: 'AVGO', name: 'Broadcom Inc.', sector: 'Semiconductors', exchange: 'NASDAQ', shares: 0, avgBuyPrice: 0, currentPrice: 231.40, dayChangePct: 1.62, dividendYieldPct: 0.85, lastBuyDate: null },
        { ticker: 'CRM', name: 'Salesforce Inc.', sector: 'Technology', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 276.30, dayChangePct: 0.58, dividendYieldPct: 0.00, lastBuyDate: null },
        { ticker: 'COST', name: 'Costco Wholesale', sector: 'Consumer Staples', exchange: 'NASDAQ', shares: 0, avgBuyPrice: 0, currentPrice: 982.70, dayChangePct: 0.44, dividendYieldPct: 0.50, lastBuyDate: null },
        { ticker: 'WMT', name: 'Walmart Inc.', sector: 'Consumer Staples', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 104.60, dayChangePct: 0.71, dividendYieldPct: 0.95, lastBuyDate: null },
        { ticker: 'DIS', name: 'Walt Disney Co.', sector: 'Communication Services', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 112.80, dayChangePct: -0.32, dividendYieldPct: 0.95, lastBuyDate: null },
        { ticker: 'PFE', name: 'Pfizer Inc.', sector: 'Healthcare', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 25.40, dayChangePct: 0.26, dividendYieldPct: 6.10, lastBuyDate: null },
        { ticker: 'BAC', name: 'Bank of America', sector: 'Financials', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 46.20, dayChangePct: 0.63, dividendYieldPct: 2.20, lastBuyDate: null },
        { ticker: 'UBER', name: 'Uber Technologies', sector: 'Technology', exchange: 'NYSE', shares: 0, avgBuyPrice: 0, currentPrice: 78.90, dayChangePct: 1.14, dividendYieldPct: 0.00, lastBuyDate: null }
    ];

    const state = {
        user: null,
        cashBalanceUsd: 0,
        stocks: DEFAULT_STOCKS.map((s) => ({ ...s })),
        selectedTicker: 'AAPL',
        currency: 'USD',
        masked: false,
        search: '',
        sector: 'all',
        sort: 'invested-desc',
        modalMode: null // 'buy' | 'sell'
    };

    let quoteRefreshTimer = null;

    async function refreshInvestmentQuotes() {
        const statusEl = document.getElementById('invMarketDataStatus');
        try {
            const response = await fetch('/api/stock-prices', { cache: 'no-store', headers: { Accept: 'application/json' } });
            const payload = await response.json();
            if (!response.ok) throw new Error(payload.error || `Quote service returned ${response.status}`);
            if (payload.available && Array.isArray(payload.prices)) {
                const quotes = new Map(payload.prices.map(q => [String(q.ticker).toUpperCase(), q]));
                state.stocks = state.stocks.map(stock => {
                    const quote = quotes.get(stock.ticker);
                    return quote && Number(quote.price) > 0
                        ? { ...stock, currentPrice: Number(quote.price), dayChangePct: Number(quote.changePct) || 0 }
                        : stock;
                });
                if (statusEl) {
                    const when = payload.lastUpdated ? new Date(payload.lastUpdated).toLocaleString() : 'unknown time';
                    statusEl.textContent = `${payload.stale ? 'Cached provider quotes' : 'Provider stock quotes'} · Updated ${when}${payload.stale ? ' · refresh delayed' : ' · exchange delays may apply'}`;
                }
                renderAll();
            } else if (statusEl) {
                statusEl.textContent = 'Yahoo Finance reference prices · prices may be delayed.';
            }
        } catch (error) {
            console.warn('Investment stock quote refresh failed:', error);
            if (statusEl) statusEl.textContent = 'Stock quote service unavailable · displayed reference prices are not live.';
        }
    }

    function parseNum(val) {
        if (typeof val === 'number' && !Number.isNaN(val)) return val;
        const n = parseFloat(String(val ?? '').replace(/[^0-9.-]+/g, ''));
        return Number.isNaN(n) ? 0 : n;
    }

    function getSessionEmail() {
        const keys = ['userEmail', 'email', 'loggedInEmail', 'currentUserEmail'];
        for (const store of [window.localStorage, window.sessionStorage]) {
            for (const k of keys) {
                const v = store?.getItem(k);
                if (v && v.includes('@')) return v.trim();
            }
            for (const objKey of ['user', 'currentUser', 'loggedInUser', 'account']) {
                const raw = store?.getItem(objKey);
                if (!raw) continue;
                try {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed.email === 'string' && parsed.email.includes('@')) {
                        return parsed.email.trim();
                    }
                } catch (_) {}
            }
        }
        return '';
    }

    function initials(name) {
        const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return '--';
        return (parts.length > 1
            ? parts[0][0] + parts[parts.length - 1][0]
            : parts[0].slice(0, 2)).toUpperCase();
    }

    function formatMoney(usdAmount, currency = state.currency) {
        if (state.masked) {
            return currency === 'USD' ? '$****.**' : `****.** ${currency}`;
        }
        const rate = RATES[currency] || 1;
        const converted = parseNum(usdAmount) / rate;
        if (currency === 'USD') {
            return '$' + converted.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        }
        if (currency === 'USDT') {
            return converted.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }) + ' USDT';
        }
        return converted.toLocaleString('en-US', {
            minimumFractionDigits: 6,
            maximumFractionDigits: 6
        }) + ' BTC';
    }

    function formatSignedMoney(usdAmount, currency = state.currency) {
        if (state.masked) return '****.**';
        const num = parseNum(usdAmount);
        const prefix = num >= 0 ? '+' : '−';
        return prefix + formatMoney(Math.abs(num), currency);
    }

    function computeStockMetrics(stock) {
        const invested = stock.shares * stock.avgBuyPrice;
        const marketValue = stock.shares * stock.currentPrice;
        const gainUsd = marketValue - invested;
        const gainPct = invested > 0 ? (gainUsd / invested) * 100 : 0;
        return { invested, marketValue, gainUsd, gainPct };
    }

    function getPortfolioTotals() {
        let totalInvested = 0;
        let totalMarketValue = 0;

        for (const stock of state.stocks) {
            const m = computeStockMetrics(stock);
            totalInvested += m.invested;
            totalMarketValue += m.marketValue;
        }

        const totalUnrealizedGain = totalMarketValue - totalInvested;
        const totalReturnPct = totalInvested > 0 ? (totalUnrealizedGain / totalInvested) * 100 : 0;
        const totalBalance = state.cashBalanceUsd + totalMarketValue;

        return {
            totalInvested,
            totalMarketValue,
            totalUnrealizedGain,
            totalReturnPct,
            totalBalance
        };
    }

    function getFilteredSortedStocks() {
        const q = state.search.trim().toLowerCase();

        const filtered = state.stocks.filter((stock) => {
            const matchesSector = state.sector === 'all' || stock.sector === state.sector;
            const matchesSearch = !q ||
                stock.ticker.toLowerCase().includes(q) ||
                stock.name.toLowerCase().includes(q) ||
                stock.sector.toLowerCase().includes(q);
            return matchesSector && matchesSearch;
        });

        filtered.sort((a, b) => {
            const ma = computeStockMetrics(a);
            const mb = computeStockMetrics(b);
            if (state.sort === 'value-desc') return mb.marketValue - ma.marketValue;
            if (state.sort === 'gain-desc') return mb.gainPct - ma.gainPct;
            if (state.sort === 'ticker-asc') return a.ticker.localeCompare(b.ticker);
            return mb.invested - ma.invested;
        });

        return filtered;
    }

    function renderTotals() {
        const totals = getPortfolioTotals();

        const totalBalanceEl = document.getElementById('Tamount');
        const totalInvestedEl = document.getElementById('Tinvest');
        const profitEl = document.getElementById('Tintrest');
        const cashEl = document.getElementById('invAvailableCash');
        const mktValEl = document.getElementById('invCurrentMarketVal');
        const countEl = document.getElementById('invPositionsCount');
        const codeEl = document.getElementById('invBalanceCode');
        const returnPctEl = document.getElementById('invTotalReturnPct');
        const eyeIcon = document.getElementById('invEyeIcon');

        if (totalBalanceEl) totalBalanceEl.textContent = formatMoney(state.cashBalanceUsd);
        if (totalInvestedEl) totalInvestedEl.textContent = formatMoney(state.user && state.user.Tinvest !== undefined ? parseNum(state.user.Tinvest) : totals.totalInvested);
        if (cashEl) cashEl.textContent = `Cash: ${formatMoney(state.cashBalanceUsd)}`;
        if (mktValEl) mktValEl.textContent = `Market Value: ${formatMoney(totals.totalMarketValue)}`;
        const positionCount = state.stocks.filter(s => s.shares > 0).length;
        if (countEl) countEl.textContent = `${positionCount} ${positionCount === 1 ? 'Position' : 'Positions'}`;
        if (codeEl) codeEl.textContent = state.currency;

        // Tintrest belongs to the account ledger and must not change during stock trades.
        if (profitEl) {
            profitEl.textContent = formatMoney(parseNum(state.user && state.user.Tintrest));
            profitEl.classList.remove('negative');
        }

        if (returnPctEl) {
            const isPos = totals.totalReturnPct >= 0;
            returnPctEl.textContent = state.masked
                ? '***.**%'
                : `${isPos ? '+' : ''}${totals.totalReturnPct.toFixed(2)}%`;
            returnPctEl.classList.toggle('positive', isPos);
            returnPctEl.classList.toggle('negative', !isPos);
        }

        if (eyeIcon) {
            eyeIcon.innerHTML = state.masked
                ? '<path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
                : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
        }
    }

    function renderStockCards() {
        const grid = document.getElementById('stockCardsGrid');
        if (!grid) return;

        const list = getFilteredSortedStocks();
        if (!list.length) {
            grid.innerHTML = '<div class="inv-detail-empty">No stocks match your current filter.</div>';
            renderStockDetail(null);
            return;
        }

        if (!list.some((s) => s.ticker === state.selectedTicker)) {
            state.selectedTicker = list[0].ticker;
        }

        grid.innerHTML = list.map((stock) => {
            const m = computeStockMetrics(stock);
            const isActive = stock.ticker === state.selectedTicker;
            const isPos = m.gainPct >= 0;

            return `
                <button type="button" class="inv-stock-card ${isActive ? 'active' : ''}" data-ticker="${stock.ticker}">
                    <div class="inv-stock-top">
                        <div class="inv-stock-sym-wrap">
                            <span class="inv-ticker-badge">${stock.ticker}</span>
                            <div>
                                <span class="inv-stock-name">${stock.name}</span>
                                <span class="inv-stock-sector">${stock.sector} · ${stock.shares.toFixed(4)} sh</span>
                            </div>
                        </div>
                        <span class="inv-chip ${isPos ? 'positive' : 'negative'}">
                            ${state.masked ? '**%' : `${isPos ? '+' : ''}${m.gainPct.toFixed(2)}%`}
                        </span>
                    </div>
                    <div class="inv-stock-metrics">
                        <div>
                            <span class="inv-mini-label">Invested</span>
                            <span class="inv-mini-val">${formatMoney(m.invested)}</span>
                        </div>
                        <div>
                            <span class="inv-mini-label">Current Value</span>
                            <span class="inv-mini-val">${formatMoney(m.marketValue)}</span>
                        </div>
                    </div>
                </button>
            `;
        }).join('');

        const selectedStock = list.find((s) => s.ticker === state.selectedTicker) || list[0];
        renderStockDetail(selectedStock);
    }

    function renderStockDetail(stock) {
        const emptyEl = document.getElementById('stockDetailEmpty');
        const contentEl = document.getElementById('stockDetailContent');
        if (!emptyEl || !contentEl) return;

        if (!stock) {
            emptyEl.hidden = false;
            contentEl.hidden = true;
            return;
        }

        emptyEl.hidden = true;
        contentEl.hidden = false;

        const m = computeStockMetrics(stock);
        const totals = getPortfolioTotals();
        const allocPct = totals.totalMarketValue > 0
            ? (m.marketValue / totals.totalMarketValue) * 100
            : 0;
        const isPos = m.gainUsd >= 0;
        const dayPos = stock.dayChangePct >= 0;

        document.getElementById('detailTicker').textContent = stock.ticker;
        document.getElementById('detailName').textContent = stock.name;
        document.getElementById('detailSectorExchange').textContent = `${stock.sector} · ${stock.exchange}`;

        const badgeEl = document.getElementById('detailReturnBadge');
        badgeEl.textContent = state.masked
            ? '***.**%'
            : `${isPos ? '+' : ''}${m.gainPct.toFixed(2)}%`;
        badgeEl.className = `inv-chip ${isPos ? 'positive' : 'negative'}`;

        document.getElementById('detailInvested').textContent = formatMoney(m.invested);
        document.getElementById('detailMarketValue').textContent = formatMoney(m.marketValue);

        const gainEl = document.getElementById('detailGain');
        gainEl.textContent = formatSignedMoney(m.gainUsd);
        gainEl.style.color = isPos ? 'var(--inv-positive)' : 'var(--inv-negative)';

        document.getElementById('detailShares').textContent = state.masked
            ? '****.****'
            : stock.shares.toFixed(4);

        document.getElementById('detailAvgPrice').textContent = formatMoney(stock.avgBuyPrice);
        document.getElementById('detailCurrentPrice').textContent = formatMoney(stock.currentPrice);
        document.getElementById('detailAllocation').textContent = state.masked ? '**.**%' : `${allocPct.toFixed(1)}%`;
        document.getElementById('detailDividend').textContent = `${stock.dividendYieldPct.toFixed(2)}%`;

        const dayEl = document.getElementById('detailDayChange');
        dayEl.textContent = `${dayPos ? '+' : ''}${stock.dayChangePct.toFixed(2)}%`;
        dayEl.style.color = dayPos ? 'var(--inv-positive)' : 'var(--inv-negative)';

        document.getElementById('detailLastBuy').textContent = stock.lastBuyDate || '—';
    }

    function renderAll() {
        renderTotals();
        renderStockCards();
    }

    function openPositionModal(mode) {
        const stock = state.stocks.find((s) => s.ticker === state.selectedTicker);
        if (!stock) return;

        state.modalMode = mode;
        const backdrop = document.getElementById('invModalBackdrop');
        const title = document.getElementById('invModalTitle');
        const desc = document.getElementById('invModalDesc');
        const input = document.getElementById('invAmountInput');

        title.textContent = mode === 'buy'
            ? `Add Investment — ${stock.ticker}`
            : `Trim Position — ${stock.ticker}`;
        desc.textContent = mode === 'buy'
            ? `Current price: $${stock.currentPrice.toFixed(2)} · Available cash: $${state.cashBalanceUsd.toFixed(2)}`
            : `Enter the USD sale value. Maximum position value: $${(stock.shares * stock.currentPrice).toFixed(2)}`;

        input.value = '';
        backdrop.hidden = false;
        input.focus();
    }

    function closePositionModal() {
        document.getElementById('invModalBackdrop').hidden = true;
        state.modalMode = null;
        if (window.location.search) {
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }

    async function loadUserPortfolio() {
        const email = getSessionEmail();
        const welcomeEl = document.getElementById('inv-welcome');
        const nameEl = document.getElementById('welcome-name');
        const handleEl = document.getElementById('welcome-handle');
        const avatarEl = document.getElementById('main-profile-avatar');
        const sideAvatarEl = document.getElementById('sidebar-avatar');

        if (!email) {
            if (welcomeEl) welcomeEl.textContent = 'Please sign in to view your investment portfolio.';
            if (nameEl) nameEl.textContent = 'INVESTOR';
            if (avatarEl) avatarEl.textContent = 'IN';
            if (sideAvatarEl) sideAvatarEl.textContent = 'IN';
            state.stocks = [];
            state.cashBalanceUsd = 0;
            return;
        }

        try {
            const res = await fetch(`https://safehaven-qguy.onrender.com/api/user-dashboard?email=${encodeURIComponent(email)}`, {
                cache: 'no-store',
                headers: { 'Accept': 'application/json' }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

            const user = data && data.user ? data.user : data;
            if (!user || typeof user !== 'object') throw new Error('User record was not returned.');

            state.user = user;
            const displayName = user.name || user.username || email;

            if (welcomeEl) welcomeEl.textContent = `Welcome back, ${displayName}`;
            if (nameEl) nameEl.textContent = String(displayName).toUpperCase();
            if (handleEl && user.accountType) handleEl.textContent = String(user.accountType);

            const init = initials(displayName);
            if (avatarEl) avatarEl.textContent = init;
            if (sideAvatarEl) sideAvatarEl.textContent = init;

            const portfolio = user.investmentPortfolio || {};
            // Tamount is the canonical available-cash balance for this account.
            state.cashBalanceUsd = parseNum(user.Tamount);

            // Keep the stock catalogue, but only show holdings actually saved for this user.
            const savedStocks = Array.isArray(portfolio.stocks) ? portfolio.stocks : [];
            state.stocks = DEFAULT_STOCKS.map(catalogue => {
                const saved = savedStocks.find(item =>
                    String(item.ticker || '').toUpperCase() === catalogue.ticker
                );
                return {
                    ...catalogue,
                    ...(saved || {}),
                    shares: saved ? Math.max(0, parseNum(saved.shares)) : 0,
                    avgBuyPrice: saved ? Math.max(0, parseNum(saved.avgBuyPrice)) : 0,
                    currentPrice: catalogue.currentPrice
                };
            });

            if (user.currency && RATES[user.currency]) {
                state.currency = user.currency;
                const sel = document.getElementById('invCurrencySelector');
                if (sel) sel.value = user.currency;
            }
            if (typeof user.masked === 'boolean') state.masked = user.masked;
        } catch (error) {
            console.error('Investment portfolio load failed:', error);
            state.stocks = [];
            state.cashBalanceUsd = 0;
            if (welcomeEl) welcomeEl.textContent = 'Unable to load your saved investment portfolio.';
        }
    }

    async function submitInvestmentTrade(amountUsd) {
        const email = getSessionEmail();
        const stock = state.stocks.find(s => s.ticker === state.selectedTicker);
        if (!email) throw new Error('Please sign in before placing an investment.');
        if (!stock) throw new Error('Select a stock first.');
        if (!Number.isFinite(amountUsd) || amountUsd <= 0) throw new Error('Enter a valid amount.');

        const response = await fetch('https://safehaven-qguy.onrender.com/api/investments/trade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({
                email,
                side: state.modalMode,
                ticker: stock.ticker,
                amountUsd
            })
        });

        const result = await response.json();
        if (!response.ok || !result.success) {
            throw new Error(result.error || 'Investment could not be saved.');
        }

        const portfolio = result.investmentPortfolio;
        state.cashBalanceUsd = parseNum(portfolio.cashBalanceUsd);
        const savedStocks = Array.isArray(portfolio.stocks) ? portfolio.stocks : [];
        state.stocks = DEFAULT_STOCKS.map(catalogue => {
            const saved = savedStocks.find(item => String(item.ticker || '').toUpperCase() === catalogue.ticker);
            const current = state.stocks.find(item => item.ticker === catalogue.ticker);
            return {
                ...catalogue,
                ...(saved || {}),
                shares: saved ? Math.max(0, parseNum(saved.shares)) : 0,
                avgBuyPrice: saved ? Math.max(0, parseNum(saved.avgBuyPrice)) : 0,
                currentPrice: current ? current.currentPrice : catalogue.currentPrice
            };
        });

        state.user = result.user || state.user;
        closePositionModal();
        renderAll();
    }

    document.addEventListener('DOMContentLoaded', async () => {
        const drawerBtn = document.getElementById('invDrawerToggleBtn');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('sidebarOverlay');

// Mobile navigation drawer: keep the sidebar and backdrop in sync.
const closeMobileMenu = () => {
    sidebar?.classList.remove('open');
    overlay?.classList.remove('active');
    drawerBtn?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('inv-menu-open');
};

const openMobileMenu = () => {
    sidebar?.classList.add('open');
    overlay?.classList.add('active');
    drawerBtn?.setAttribute('aria-expanded', 'true');
    document.body.classList.add('inv-menu-open');
};

if (drawerBtn && sidebar && overlay) {
    drawerBtn.setAttribute('aria-controls', 'sidebar');
    drawerBtn.setAttribute('aria-expanded', 'false');

    drawerBtn.addEventListener('click', () => {
        if (sidebar.classList.contains('open')) {
            closeMobileMenu();
        } else {
            openMobileMenu();
        }
    });

    overlay.addEventListener('click', closeMobileMenu);

    sidebar.querySelectorAll('.nav-item').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            closeMobileMenu();
        }
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth > 768) {
            closeMobileMenu();
        }
    });
}
        overlay?.addEventListener('click', () => {
            sidebar?.classList.remove('open');
            overlay?.classList.remove('active');
        });

        document.getElementById('invCurrencySelector')?.addEventListener('change', (e) => {
            state.currency = e.target.value;
            renderAll();
        });

        document.getElementById('invToggleMaskBtn')?.addEventListener('click', () => {
            state.masked = !state.masked;
            renderAll();
        });

        document.getElementById('invSearchInput')?.addEventListener('input', (e) => {
            state.search = e.target.value;
            renderStockCards();
        });

        document.getElementById('invSectorFilter')?.addEventListener('change', (e) => {
            state.sector = e.target.value;
            renderStockCards();
        });

        document.getElementById('invSortSelect')?.addEventListener('change', (e) => {
            state.sort = e.target.value;
            renderStockCards();
        });

        document.getElementById('stockCardsGrid')?.addEventListener('click', (e) => {
            const card = e.target.closest('.inv-stock-card[data-ticker]');
            if (!card) return;
            state.selectedTicker = card.getAttribute('data-ticker');
            renderStockCards();
        });

        document.getElementById('detailBuyBtn')?.addEventListener('click', () => openPositionModal('buy'));
        document.getElementById('detailSellBtn')?.addEventListener('click', () => openPositionModal('sell'));
        document.getElementById('invModalClose')?.addEventListener('click', closePositionModal);
        document.getElementById('invModalCancel')?.addEventListener('click', closePositionModal);

        document.getElementById('invPositionForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const submitBtn = form.querySelector('[type="submit"]');
            const amountUsd = parseNum(document.getElementById('invAmountInput').value);

            try {
                if (submitBtn) submitBtn.disabled = true;
                await submitInvestmentTrade(amountUsd);
            } catch (error) {
                console.error('Investment trade failed:', error);
                alert(error.message || 'Unable to save this investment. Please try again.');
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });

        await loadUserPortfolio();
        await refreshInvestmentQuotes();
        quoteRefreshTimer = window.setInterval(refreshInvestmentQuotes, 60000);
        const params = new URLSearchParams(window.location.search);
        const requestedTicker = String(params.get('ticker') || '').toUpperCase();
        const requestedAmount = params.get('amount');
        const requestedAction = String(params.get('action') || 'buy').toLowerCase();
        if (requestedTicker) {
            const requestedStock = state.stocks.find(stock => stock.ticker === requestedTicker);
            if (requestedStock) {
                state.selectedTicker = requestedTicker;
                renderAll();
                if (requestedAction === 'buy') openPositionModal('buy');
                else alert('Unsupported order action.');
                if (requestedAmount && Number.isFinite(parseNum(requestedAmount)) && parseNum(requestedAmount) > 0) {
                    document.getElementById('invAmountInput').value = parseNum(requestedAmount).toFixed(2);
                }
            } else {
                renderAll();
                alert(`Trading for ${requestedTicker} is not available in this portfolio.`);
            }
        } else {
            renderAll();
        }
    });
})();