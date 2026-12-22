
"use strict";



let withdrawalBalance = 0;
let btcPrice = 0;
let withdrawalBusy = false;

const withdrawalAssets = {
    USD: {
        name: "US Dollar (USD)",
        min: 10,
        fee: 0
    },
    USDT: {
        name: "Tether (USDT)",
        min: 10,
        fee: 0
    },
    BTC: {
        name: "Bitcoin (BTC)",
        min: 0.0001,
        fee: 0
    }
};

function getElement(id) {
    return document.getElementById(id);
}

function showWithdrawalAlert(message, type = "info", title = "Withdrawal") {
    if (typeof window.showAlert === "function") {
        window.showAlert(message, type, title);
    } else {
        alert(message);
    }
}

function parseAmount(value) {
    const amount = Number(String(value ?? "").replace(/[$,\s]/g, ""));
    return Number.isFinite(amount) ? amount : 0;
}

function formatAmount(value, decimals = 2) {
    return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });
}

// ==========================================
// LOAD LOGGED-IN USER BALANCE
// ==========================================

async function loadWithdrawalBalance() {
    try {
        const email = localStorage.getItem("userEmail");

        if (!email) {
            showWithdrawalAlert(
                "Your session could not be verified. Please log in again.",
                "error"
            );
            return;
        }

        const response = await fetch(
            `/api/user-dashboard?email=${encodeURIComponent(email)}`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || data.message || "Unable to load your balance.");
        }

        const user = data.user || data;

        withdrawalBalance = parseAmount(user.Tamount);

        const balanceLabel = getElement("labelTotalBalance");

        if (balanceLabel) {
            balanceLabel.textContent = `$${formatAmount(withdrawalBalance)}`;
        }

        syncWithdrawMetrics();

    } catch (error) {
        console.error("Withdrawal balance error:", error);

        showWithdrawalAlert(
            error.message || "Unable to load your withdrawal balance.",
            "error"
        );
    }
}

// ==========================================
// GET BTC PRICE
// ==========================================

async function loadBTCPrice() {
    try {
        const response = await fetch(
            "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd"
        );

        if (!response.ok) {
            throw new Error("Unable to retrieve BTC price.");
        }

        const data = await response.json();
        btcPrice = Number(data.bitcoin?.usd);

        if (!Number.isFinite(btcPrice) || btcPrice <= 0) {
            btcPrice = 0;
        }

    } catch (error) {
        console.error("BTC price error:", error);
        btcPrice = 0;
    }
}

// ==========================================
// ASSET SELECTION
// ==========================================

function setupWithdrawalAssets() {
    const select = getElement("withdrawAsset");

    if (!select) return;

    select.innerHTML = `
        <option value="USD">US Dollar (USD)</option>
        <option value="USDT">Tether (USDT)</option>
        <option value="BTC">Bitcoin (BTC)</option>
    `;

    syncWithdrawMetrics();
}

// ==========================================
// WITHDRAWAL METRICS
// ==========================================

function getSelectedAsset() {
    const select = getElement("withdrawAsset");
    return select ? select.value : "USD";
}

function getMinimumAmount() {
    const asset = getSelectedAsset();
    return withdrawalAssets[asset]?.min || 10;
}

function getNetworkFee() {
    const asset = getSelectedAsset();
    return withdrawalAssets[asset]?.fee || 0;
}

function syncWithdrawMetrics() {
    const asset = getSelectedAsset();
    const config = withdrawalAssets[asset];

    if (!config) return;

    const ticker = getElement("assetTickerLabel");
    const minimum = getElement("labelMinLimit");
    const fee = getElement("labelNetworkFee");

    if (ticker) ticker.textContent = asset;
    if (minimum) minimum.textContent = `${config.min} ${asset}`;
    if (fee) fee.textContent = `0 ${asset}`;

    calculateNetReceivable();
}

function calculateNetReceivable() {
    const amountInput = getElement("withdrawAmount");
    const netLabel = getElement("labelNetReceivable");

    if (!amountInput || !netLabel) return;

    const amount = parseAmount(amountInput.value);
    const asset = getSelectedAsset();

    if (amount <= 0) {
        netLabel.textContent = `0 ${asset}`;
        return;
    }

    // The server currently deducts the entered amount only.
    // Network fees are not deducted by the withdrawal route.
    netLabel.textContent = `${formatAmount(amount, 8)} ${asset}`;
}

// ==========================================
// MAXIMUM WITHDRAWAL
// ==========================================

async function fillMaxBalance() {
    const amountInput = getElement("withdrawAmount");

    if (!amountInput) return;

    const asset = getSelectedAsset();

    if (asset === "BTC") {
        if (!btcPrice) {
            await loadBTCPrice();
        }

        if (!btcPrice) {
            showWithdrawalAlert(
                "BTC price is currently unavailable. Please try again.",
                "error"
            );
            return;
        }

        amountInput.value = (withdrawalBalance / btcPrice).toFixed(8);

    } else {
        amountInput.value = withdrawalBalance.toFixed(2);
    }

    calculateNetReceivable();
}

// ==========================================
// SUBMIT WITHDRAWAL
// ==========================================

async function handleFormSubmit(event) {
    if (event) event.preventDefault();

    if (withdrawalBusy) return;

    const email = localStorage.getItem("userEmail");
    const asset = getSelectedAsset();

    const addressInput = getElement("destinationAddress");
    const amountInput = getElement("withdrawAmount");

    const address = addressInput?.value.trim() || "";
    const amount = parseAmount(amountInput?.value);

    if (!email) {
        showWithdrawalAlert("Please log in again.", "error");
        return;
    }

    if (!withdrawalAssets[asset]) {
        showWithdrawalAlert("Please select a supported withdrawal asset.", "error");
        return;
    }

    if (!address || address.length < 3) {
        showWithdrawalAlert("Enter a valid destination address.", "warning");
        addressInput?.focus();
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        showWithdrawalAlert("Enter a valid withdrawal amount.", "warning");
        amountInput?.focus();
        return;
    }

    if (amount < getMinimumAmount()) {
        showWithdrawalAlert(
            `Minimum withdrawal is ${getMinimumAmount()} ${asset}.`,
            "warning"
        );
        return;
    }

    if (asset === "BTC" && !btcPrice) {
        await loadBTCPrice();

        if (!btcPrice) {
            showWithdrawalAlert(
                "BTC exchange rate is unavailable. Please try again.",
                "error"
            );
            return;
        }
    }

    const amountUsd = asset === "BTC"
        ? amount * btcPrice
        : amount;

    if (amountUsd > withdrawalBalance) {
        showWithdrawalAlert("Insufficient available balance.", "error");
        return;
    }

    const submitButton = getElement("withdrawalForm")
        ?.querySelector('button[type="submit"], input[type="submit"]');

    withdrawalBusy = true;

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.dataset.originalText =
            submitButton.textContent || submitButton.value || "";

        if (submitButton.tagName === "INPUT") {
            submitButton.value = "Processing...";
        } else {
            submitButton.textContent = "Processing...";
        }
    }

    try {
        const response = await fetch("/api/withdrawals", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email,
                asset,
                amount,
                address
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || result.message || "Withdrawal request failed."
            );
        }

        showWithdrawalAlert(
            `Your withdrawal request has been submitted. Reference: ${result.orderId}`,
            "success",
            "Withdrawal Submitted"
        );

        if (amountInput) amountInput.value = "";
        if (addressInput) addressInput.value = "";

        await loadWithdrawalBalance();
        calculateNetReceivable();

    } catch (error) {
        console.error("Withdrawal submission error:", error);

        showWithdrawalAlert(
            error.message || "Unable to submit withdrawal.",
            "error"
        );

    } finally {
        withdrawalBusy = false;

        if (submitButton) {
            submitButton.disabled = false;

            if (submitButton.tagName === "INPUT") {
                submitButton.value = submitButton.dataset.originalText;
            } else {
                submitButton.textContent = submitButton.dataset.originalText;
            }
        }
    }
}

// ==========================================
// MAKE FUNCTIONS AVAILABLE TO HTML
// ==========================================

window.handleFormSubmit = handleFormSubmit;
window.syncWithdrawMetrics = syncWithdrawMetrics;
window.fillMaxBalance = fillMaxBalance;
window.calculateNetReceivable = calculateNetReceivable;

// ==========================================
// INITIALIZE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
    setupWithdrawalAssets();

    await loadWithdrawalBalance();
    await loadBTCPrice();

    console.log("Withdrawal page initialized. 2FA is disabled.");
});
