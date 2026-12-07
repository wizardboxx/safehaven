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
            shares: 14.5,
            avgBuyPrice: 178.20,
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
            shares: 18.0,
            avgBuyPrice: 112.50,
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
            shares: 6.25,
            avgBuyPrice: 408.00,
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
            shares: 9.0,
            avgBuyPrice: 248.00,
            currentPrice: 236.50,
            dayChangePct: -1.85,
            dividendYieldPct: 0.00,
            lastBuyDate: '2026-11-12'
        },
        {
            ticker: 'JPM',
            name: 'JPMorgan Chase & Co.',
            sector: 'Financials',
            exchange: 'NYSE',
            shares: 11.0,
            avgBuyPrice: 204.00,
            currentPrice: 238.10,
            dayChangePct: 1.05,
            dividendYieldPct: 2.15,
            lastBuyDate: '2026-08-30'
        }
    ];

    const state = {
        user: null,
        cashBalanceUsd: 4250.00,
        stocks: DEFAULT_STOCKS.map((s) => ({ ...s })),
        selectedTicker: 'AAPL',
        currency: 'USD',
        masked: false,
        search: '',
        sector: 'all',
        sort: 'invested-desc',
        modalMode: null // 'buy' | 'sell'
    };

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

        if (totalBalanceEl) totalBalanceEl.textContent = formatMoney(totals.totalBalance);
        if (totalInvestedEl) totalInvestedEl.textContent = formatMoney(totals.totalInvested);
        if (cashEl) cashEl.textContent = `Cash: ${formatMoney(state.cashBalanceUsd)}`;
        if (mktValEl) mktValEl.textContent = `Market Value: ${formatMoney(totals.totalMarketValue)}`;
        if (countEl) countEl.textContent = `${state.stocks.length} ${state.stocks.length === 1 ? 'Stock' : 'Stocks'}`;
        if (codeEl) codeEl.textContent = state.currency;

        if (profitEl) {
            profitEl.textContent = formatSignedMoney(totals.totalUnrealizedGain);
            profitEl.classList.toggle('negative', totals.totalUnrealizedGain < 0);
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
            : `Current position value: $${(stock.shares * stock.currentPrice).toFixed(2)}`;

        input.value = '';
        backdrop.hidden = false;
        input.focus();
    }

    function closePositionModal() {
        document.getElementById('invModalBackdrop').hidden = true;
        state.modalMode = null;
    }

    async function loadUserPortfolio() {
        const email = getSessionEmail();
        const welcomeEl = document.getElementById('inv-welcome');
        const nameEl = document.getElementById('welcome-name');
        const handleEl = document.getElementById('welcome-handle');
        const avatarEl = document.getElementById('main-profile-avatar');
        const sideAvatarEl = document.getElementById('sidebar-avatar');

        if (!email) {
            if (welcomeEl) welcomeEl.textContent = 'Viewing sample portfolio (no active session)';
            if (nameEl) nameEl.textContent = 'INVESTOR';
            if (avatarEl) avatarEl.textContent = 'IN';
            if (sideAvatarEl) sideAvatarEl.textContent = 'IN';
            return;
        }

        try {
            const res = await fetch(`/api/user-dashboard?email=${encodeURIComponent(email)}`, {
                cache: 'no-store'
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const user = data && data.user ? data.user : data;
            if (!user || typeof user !== 'object') return;

            state.user = user;
            const displayName = user.name || user.username || email;

            if (welcomeEl) welcomeEl.textContent = `Welcome back, ${displayName}`;
            if (nameEl) nameEl.textContent = String(displayName).toUpperCase();
            if (handleEl && user.accountType) handleEl.textContent = String(user.accountType);

            const init = initials(displayName);
            if (avatarEl) avatarEl.textContent = init;
            if (sideAvatarEl) sideAvatarEl.textContent = init;

            if (typeof user.Tamount !== 'undefined') {
                const totalApi = parseNum(user.Tamount);
                const mktApi = state.stocks.reduce((sum, s) => sum + s.shares * s.currentPrice, 0);
                if (totalApi > mktApi) {
                    state.cashBalanceUsd = totalApi - mktApi;
                }
            }
            if (user.currency && RATES[user.currency]) {
                state.currency = user.currency;
                const sel = document.getElementById('invCurrencySelector');
                if (sel) sel.value = user.currency;
            }
            if (typeof user.masked === 'boolean') {
                state.masked = user.masked;
            }
        } catch (_) {
            // Keep default portfolio state if offline
        }
    }

    document.addEventListener('DOMContentLoaded', async () => {
        const drawerBtn = document.getElementById('invDrawerToggleBtn');
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebarOverlay');
        drawerBtn?.addEventListener('click', () => {
            sidebar?.classList.toggle('open');
            overlay?.classList.toggle('active');
        });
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

        document.getElementById('invPositionForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const amountUsd = parseNum(document.getElementById('invAmountInput').value);
            const stock = state.stocks.find((s) => s.ticker === state.selectedTicker);
            if (!stock || amountUsd <= 0) return;

            const addedShares = amountUsd / stock.currentPrice;

            if (state.modalMode === 'buy') {
                const prevInvested = stock.shares * stock.avgBuyPrice;
                const newShares = stock.shares + addedShares;
                stock.avgBuyPrice = (prevInvested + amountUsd) / newShares;
                stock.shares = newShares;
                stock.lastBuyDate = new Date().toISOString().slice(0, 10);
                state.cashBalanceUsd = Math.max(0, state.cashBalanceUsd - amountUsd);
            } else if (state.modalMode === 'sell') {
                const trimShares = Math.min(stock.shares, addedShares);
                stock.shares = Math.max(0, stock.shares - trimShares);
                state.cashBalanceUsd += trimShares * stock.currentPrice;
            }

            closePositionModal();
            renderAll();
        });

        await loadUserPortfolio();
        renderAll();
    });
})();