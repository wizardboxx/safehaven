
"use strict";

const API = "https://safehaven-qguy.onrender.com";

let totalBalance = 0;
let withdrawalBalance = 0;
let currentUser = null;
let btcPrice = 0;
let withdrawalBusy = false;

const withdrawalAssets = {
    USD: { min: 10, fee: 0 },
    USDT: { min: 10, fee: 0 },
    BTC: { min: 0.0001, fee: 0 }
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
    const amount = Number(
        String(value ?? "").replace(/[$,₦\s]/g, "")
    );

    return Number.isFinite(amount) ? amount : 0;
}

function formatAmount(value, decimals = 2) {
    return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimals
    });
}

// ==========================================
// SAVE PENDING WITHDRAWAL
// ==========================================

function savePendingWithdrawal(amount, asset) {
    sessionStorage.setItem("pendingWithdrawal", JSON.stringify({
        amount,
        asset,
        returnTo: "withdrwal.html"
    }));
}

// ==========================================
// REDIRECT TO TOTAL BALANCE
// ==========================================

function redirectToTotalBalance(amount, asset) {
    savePendingWithdrawal(amount, asset);
    window.location.href = "total-balance.html";
}

// ==========================================
// REDIRECT TO DESTINATION SELECTION
// ==========================================

function redirectToDestinations(amount, asset) {
    savePendingWithdrawal(amount, asset);
    window.location.href = "withdrawal-destination.html";
}

// ==========================================
// RESTORE PENDING WITHDRAWAL
// ==========================================

function restorePendingWithdrawal() {
    const pending = sessionStorage.getItem("pendingWithdrawal");

    if (!pending) return;

    try {
        const saved = JSON.parse(pending);

        if (!saved || !withdrawalAssets[saved.asset]) {
            throw new Error("Invalid pending withdrawal details.");
        }

        const amountInput = getElement("withdrawAmount");
        const assetSelect = getElement("withdrawAsset");

        if (assetSelect) {
            assetSelect.value = saved.asset;
        }

        if (amountInput) {
            amountInput.value = saved.amount;
        }

        syncWithdrawMetrics();

        console.log("Pending withdrawal restored.");

    } catch (error) {
        console.error("Could not restore pending withdrawal:", error);
        sessionStorage.removeItem("pendingWithdrawal");
    }
}

// ==========================================
// LOAD USER BALANCES
// ==========================================

function loadWithdrawalBalance(user) {
    if (!user) {
        showWithdrawalAlert("Unable to verify your account.", "error");
        return;
    }

    currentUser = user;

    if (user.Tamount === undefined || user.Tintrest === undefined) {
        console.error("Missing balance fields:", user);

        showWithdrawalAlert(
            "Your account balance information is incomplete.",
            "error"
        );

        return;
    }

    totalBalance = parseAmount(user.Tamount);
    withdrawalBalance = parseAmount(user.Tintrest);

    const balanceLabel = getElement("labelTotalBalance");

    if (balanceLabel) {
        balanceLabel.textContent = "$" + formatAmount(totalBalance);
    }

    syncWithdrawMetrics();
}

// ==========================================
// REFRESH USER BALANCES
// ==========================================

async function refreshWithdrawalBalance() {
    const response = await fetch(`${API}/sales.json`, {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error("Unable to refresh account balance.");
    }

    const users = await response.json();

    const email = localStorage.getItem("userEmail");

    const updatedUser = users.find(user =>
        String(user.email || "").trim().toLowerCase() ===
        String(email || "").trim().toLowerCase()
    );

    if (!updatedUser) {
        throw new Error("Account could not be found.");
    }

    loadWithdrawalBalance(updatedUser);

    return updatedUser;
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

function getSelectedAsset() {
    return getElement("withdrawAsset")?.value || "USD";
}

function getMinimumAmount() {
    return withdrawalAssets[getSelectedAsset()]?.min || 10;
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

    netLabel.textContent = amount > 0
        ? `${formatAmount(amount, 8)} ${asset}`
        : `0 ${asset}`;
}

// ==========================================
// MAX WITHDRAWAL
// ==========================================

async function fillMaxBalance() {
    const amountInput = getElement("withdrawAmount");

    if (!amountInput) return;

    if (withdrawalBalance <= 0) {
        showWithdrawalAlert(
            "Your Withdrawal Balance (Tintrest) is empty. Please transfer funds from Total Balance (Tamount) first.",
            "warning",
            "Insufficient Withdrawal Balance"
        );

        return;
    }

    const asset = getSelectedAsset();

    if (asset === "BTC") {
        if (!btcPrice) await loadBTCPrice();

        if (!btcPrice) {
            showWithdrawalAlert("BTC price is unavailable.", "error");
            return;
        }

        amountInput.value = (withdrawalBalance / btcPrice).toFixed(8);

    } else {
        amountInput.value = withdrawalBalance.toFixed(2);
    }

    calculateNetReceivable();
}

// ==========================================
// SUBMIT WITHDRAWAL DETAILS
// ==========================================

async function handleFormSubmit(event) {
    event.preventDefault();

    if (withdrawalBusy) return;

    const email = localStorage.getItem("userEmail");
    const asset = getSelectedAsset();
    const amountInput = getElement("withdrawAmount");

    const amount = parseAmount(amountInput?.value);

    if (!email || !currentUser) {
        showWithdrawalAlert("Please log in again.", "error");
        return;
    }

    if (!withdrawalAssets[asset]) {
        showWithdrawalAlert("Select a supported asset.", "error");
        return;
    }

    if (amount <= 0) {
        showWithdrawalAlert("Enter a valid withdrawal amount.", "warning");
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
            showWithdrawalAlert("BTC price is unavailable.", "error");
            return;
        }
    }

    const amountUsd = asset === "BTC"
        ? amount * btcPrice
        : amount;

    withdrawalBusy = true;

    const form = getElement("withdrawalForm");
    const submitButton = form?.querySelector('button[type="submit"]');

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.dataset.originalText = submitButton.textContent;
        submitButton.textContent = "Checking Balance...";
    }

    try {
        // Always check the latest account balance.
        await refreshWithdrawalBalance();

        // Check Tintrest only.
        if (amountUsd > withdrawalBalance) {
            showWithdrawalAlert(
                `Insufficient withdrawal balance.

Total Balance: $${formatAmount(totalBalance)}

Withdrawal Balance: $${formatAmount(withdrawalBalance)}

You will be redirected to transfer funds from Tamount to Tintrest.`,
                "warning",
                "Insufficient Withdrawal Balance"
            );

            redirectToTotalBalance(amount, asset);
            return;
        }

        // Save withdrawal and proceed to bank/card selection.
        redirectToDestinations(amount, asset);
        return;

    } catch (error) {
        console.error("Withdrawal balance check error:", error);

        showWithdrawalAlert(
            error.message || "Unable to check your withdrawal balance.",
            "error"
        );

    } finally {
        withdrawalBusy = false;

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent =
                submitButton.dataset.originalText || "Continue";
        }
    }
}

// ==========================================
// HTML FUNCTIONS
// ==========================================

window.handleFormSubmit = handleFormSubmit;
window.syncWithdrawMetrics = syncWithdrawMetrics;
window.fillMaxBalance = fillMaxBalance;
window.calculateNetReceivable = calculateNetReceivable;

// ==========================================
// INITIALIZE
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
    setupWithdrawalAssets();

    try {
        const user = await window.authReady;

        if (!user) return;

        loadWithdrawalBalance(user);

        restorePendingWithdrawal();

        await loadBTCPrice();

        console.log("Withdrawal page initialized.");

    } catch (error) {
        console.error("Authentication error:", error);

        showWithdrawalAlert(
            "Unable to load your account.",
            "error"
        );
    }
});
