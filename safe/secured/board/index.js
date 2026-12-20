// Global Chart State
let activeTimeframe = '1D';

const historicalChartDataset = {
    '1D': { labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '24:00'], points: [150, 130, 95, 110, 75, 85, 45] },
    '1W': { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], points: [140, 120, 85, 95, 60, 70, 35] },
    '1M': { labels: ['W1', 'W2', 'W3', 'W4'], points: [160, 110, 90, 40] },
    '1Y': { labels: ['Q1', 'Q2', 'Q3', 'Q4'], points: [170, 135, 70, 50] }
};

// --- ACCOUNT CARD & DATA INJECTION ENGINE ---

const CURRENCY_RATES = {
    USD: 1,
    USDT: 1,
    BTC: 43256
};

const dashboardState = {
    user: null,
    currency: 'USD',
    masked: false
};

function parseNumericAmount(val) {
    if (typeof val === 'number' && !Number.isNaN(val)) return val;
    const cleaned = String(val ?? '').replace(/[^0-9.-]+/g, '');
    const parsed = parseFloat(cleaned);
    return Number.isNaN(parsed) ? 0 : parsed;
}

function getInitials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '--';
    return (parts.length > 1
        ? parts[0][0] + parts[parts.length - 1][0]
        : parts[0].slice(0, 2)).toUpperCase();
}

function getMerchantId(user) {
    if (!user) return '—';
    return String(user.merchantId || user.id || user._id || user.username || '—');
}

function formatConvertedValue(rawVal, currency = dashboardState.currency) {
    if (dashboardState.masked) {
        return currency === 'USD' ? '$****.**' : `****.** ${currency}`;
    }
    const baseUsd = parseNumericAmount(rawVal);
    const rate = CURRENCY_RATES[currency] || 1;
    const converted = baseUsd / rate;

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

function renderAccountCardUI() {
    const user = dashboardState.user;
    if (!user) return;

    const nameElem = document.getElementById('welcome-name');
    const modeElem = document.getElementById('cvModePill');
    const handleElem = document.getElementById('welcome-handle');
    const merchantShortElem = document.getElementById('cvMerchantShort');
    const merchantFullElem = document.getElementById('cvMerchantFull');
    const avatarElem = document.getElementById('main-profile-avatar');
    const amountElem = document.getElementById('Tamount');
    const codeElem = document.getElementById('cvBalanceCurrencyCode');
    const summaryCurrElem = document.getElementById('cvSummaryCurrency');
    const interestElem = document.getElementById('Tintrest');
    const investElem = document.getElementById('Tinvest');
    const eyeSvg = document.getElementById('eyeIconSvg');

    const displayName = user.name || user.username || user.email || 'Account Holder';
    const merchantId = getMerchantId(user);

    if (nameElem) nameElem.textContent = String(displayName).toUpperCase();
    if (modeElem && user.accountMode) modeElem.textContent = String(user.accountMode);
    if (handleElem && user.accountType) handleElem.textContent = String(user.accountType);

    if (merchantShortElem) {
        merchantShortElem.textContent = merchantId.length > 12
            ? `${merchantId.slice(0, 10)}…`
            : merchantId;
    }
    if (merchantFullElem) merchantFullElem.textContent = merchantId;

    if (avatarElem) {
        if (user.avatar || user.profileImage) {
            avatarElem.innerHTML = `<img src="${String(user.avatar || user.profileImage)}" alt="${displayName}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;">`;
        } else {
            avatarElem.textContent = getInitials(displayName);
        }
    }

    if (amountElem) amountElem.textContent = formatConvertedValue(user.Tamount, dashboardState.currency);
    if (codeElem) codeElem.textContent = dashboardState.currency;
    if (summaryCurrElem) summaryCurrElem.textContent = dashboardState.currency;
    if (interestElem) interestElem.textContent = formatConvertedValue(user.Tintrest, dashboardState.currency);
    if (investElem) investElem.textContent = formatConvertedValue(user.Tinvest, dashboardState.currency);

    if (eyeSvg) {
        eyeSvg.innerHTML = dashboardState.masked
            ? '<path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
            : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
    }
}

async function persistCardPreferences() {
    const email = dashboardState.user?.email || localStorage.getItem('userEmail') || '';
    if (!email) return;

    try {
        await fetch('/api/account/preferences', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email,
                currency: dashboardState.currency,
                masked: dashboardState.masked
            })
        });
    } catch (_) {
        // Ignore network errors so UI toggles remain responsive
    }
}

function bindAccountCardControls() {
    const currencySelect = document.getElementById('currencySelector');
    const toggleMaskBtn = document.getElementById('toggleMaskBtn');
    const copyMerchantBtn = document.getElementById('cvCopyMerchantBtn');
    const summaryMerchantRow = document.getElementById('cvSummaryMerchantRow');
    const historyActionBtn = document.getElementById('cvHistoryActionBtn');

    if (currencySelect) {
        currencySelect.addEventListener('change', (e) => {
            dashboardState.currency = e.target.value;
            renderAccountCardUI();
            persistCardPreferences();
        });
    }

    if (toggleMaskBtn) {
        toggleMaskBtn.addEventListener('click', () => {
            dashboardState.masked = !dashboardState.masked;
            renderAccountCardUI();
            persistCardPreferences();
        });
    }

    const handleCopy = () => {
        const id = getMerchantId(dashboardState.user);
        if (id && id !== '—' && navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(id).catch(() => {});
        }
    };

    if (copyMerchantBtn) copyMerchantBtn.addEventListener('click', handleCopy);
    if (summaryMerchantRow) summaryMerchantRow.addEventListener('click', handleCopy);

    if (historyActionBtn) {
        historyActionBtn.addEventListener('click', () => {
            const viewAll = document.getElementById('viewAllTransactionsBtn');
            if (viewAll) {
                viewAll.click();
            } else {
                document.getElementById('transactions-list')?.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }
}

// Updates your stat cards & account card using data objects loaded from your DB/profile
function updateDashboardUI(userData) {
    if (!userData || typeof userData !== 'object') return;

    dashboardState.user = userData;

    if (userData.currency && CURRENCY_RATES[userData.currency]) {
        dashboardState.currency = userData.currency;
        const currencySelect = document.getElementById('currencySelector');
        if (currencySelect) currencySelect.value = userData.currency;
    }

    if (typeof userData.masked === 'boolean') {
        dashboardState.masked = userData.masked;
    }

    renderAccountCardUI();
    updatePortfolioHealth();
}

// --- CHART ENGINE FUNCTIONS ---

function switchLiveTimeframe(selectedKey) {
    const tabs = document.querySelectorAll('.chart-tab');
    tabs.forEach(tab => {
        tab.innerText === selectedKey ? tab.classList.add('active') : tab.classList.remove('active');
    });
    activeTimeframe = selectedKey;
    renderChartDataset(historicalChartDataset[selectedKey]);
}

function renderChartDataset(dataObject) {
    const chartLine = document.getElementById('liveChartLine');
    if (!chartLine || !dataObject) return;

    const totalPointsCount = dataObject.points.length;
    const startX = 50;
    const endX = 650;
    const horizontalDistanceGap = (endX - startX) / (totalPointsCount - 1);
    let calculatedCoordinatePoints = [];
    let svgCirclesElementsMarkup = '';

    dataObject.points.forEach((yValue, itemIndex) => {
        const xPos = startX + (itemIndex * horizontalDistanceGap);
        calculatedCoordinatePoints.push(`${xPos},${yValue}`);
        svgCirclesElementsMarkup += `<circle cx="${xPos}" cy="${yValue}" r="5" fill="#b87333" style="transition: all 0.3s ease;"></circle>`;
    });

    const linesStringCoordinates = calculatedCoordinatePoints.join(' ');
    chartLine.setAttribute('points', linesStringCoordinates);

    const chartArea = document.getElementById('liveChartArea');
    if (chartArea) chartArea.setAttribute('points', `${startX},200 ${linesStringCoordinates} ${endX},200`);

    const chartCircles = document.getElementById('liveChartCircles');
    if (chartCircles) chartCircles.innerHTML = svgCirclesElementsMarkup;

    const chartLabels = document.getElementById('liveChartLabels');
    if (chartLabels) {
        let textLabelsMarkup = '';
        dataObject.labels.forEach(labelText => {
            textLabelsMarkup += `<span>${labelText}</span>`;
        });
        chartLabels.innerHTML = textLabelsMarkup;
    }
}

// Chart pricing tick simulation loop
setInterval(() => {
    const chartLine = document.getElementById('liveChartLine');
    if (!chartLine) return;

    const targetedDataset = historicalChartDataset[activeTimeframe];
    if (!targetedDataset) return;

    const trackingLastPointIndex = targetedDataset.points.length - 1;
    const randomMarketFlux = (Math.random() - 0.5) * 24;

    let modifiedLatestYCoordinate = targetedDataset.points[trackingLastPointIndex] + randomMarketFlux;
    if (modifiedLatestYCoordinate < 20) modifiedLatestYCoordinate = 20;
    if (modifiedLatestYCoordinate > 180) modifiedLatestYCoordinate = 180;

    targetedDataset.points[trackingLastPointIndex] = modifiedLatestYCoordinate;
    renderChartDataset(targetedDataset);
}, 3000);

// --- INITIALIZATION RUNTIME ENGINE ---

document.addEventListener('DOMContentLoaded', async () => {
    bindAccountCardControls();

    const userProfile = await checkSessionAndLoadProfile();

    if (userProfile) {
        updateDashboardUI(userProfile);
        renderChartDataset(historicalChartDataset[activeTimeframe]);
    }
});




function updatePortfolioHealth() {
    const available = Number(
        document.getElementById("Tamount")?.textContent.replace(/[^0-9.-]/g, "")
    ) || 0;

    const invested = Number(
        document.getElementById("Tinvest")?.textContent.replace(/[^0-9.-]/g, "")
    ) || 0;

    const savings = Number(
        document.getElementById("Tintrest")?.textContent.replace(/[^0-9.-]/g, "")
    ) || 0;

    const total = available + invested + savings;

    const investedPercent = total > 0
        ? (invested / total) * 100
        : 0;

    const availablePercent = total > 0
        ? (available / total) * 100
        : 0;

    const score = Math.round(investedPercent);

    const gauge = document.getElementById("portfolioGaugeProgress");
    const value = document.getElementById("portfolioHealthValue");
    const label = document.getElementById("portfolioHealthLabel");
    const status = document.getElementById("portfolioHealthStatus");

    if (!gauge) return;

    const circumference = 141.37;
    const progress = (score / 100) * circumference;

    gauge.setAttribute(
        "stroke-dasharray",
        `${progress} ${circumference}`
    );

    value.textContent = `${score}%`;

    label.textContent = total > 0
        ? "Invested"
        : "No portfolio";

    status.textContent = total > 0
        ? "Live account allocation"
        : "Waiting for account activity";

    document.getElementById("portfolioTotalValue").textContent =
        `$${total.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

    document.getElementById("portfolioInvestedPercent").textContent =
        `${investedPercent.toFixed(1)}%`;

    document.getElementById("portfolioAvailablePercent").textContent =
        `${availablePercent.toFixed(1)}%`;
}