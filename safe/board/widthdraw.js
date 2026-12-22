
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

function redirectToTotalBalance(amount, asset, address) {
    sessionStorage.setItem("pendingWithdrawal", JSON.stringify({
        amount,
        asset,
        address,
        returnTo: "withdrwal.html"
    }));

    window.location.href = "total-balance.html";
}

// ==========================================
// LOAD USER BALANCES FROM AUTHENTICATED PROFILE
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

    // Total balance.
    totalBalance = parseAmount(user.Tamount);

    // Available withdrawal balance.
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
    try {
        const response = await fetch(`${API}/sales.json`, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("Unable to refresh account balance.");
        }

        const users = await response.json();

        const email = localStorage.getItem("userEmail");

        const updatedUser = users.find(user =>
            String(user.email || "").toLowerCase() ===
            String(email || "").toLowerCase()
        );

        if (!updatedUser) {
            throw new Error("Account could not be found.");
        }

        loadWithdrawalBalance(updatedUser);

    } catch (error) {
        console.error("Balance refresh error:", error);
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
            "Your Withdrawal Balance (Tintrest) is empty. Please transfer funds from your Total Balance (Tamount) to Tintrest before withdrawing.",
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
// SUBMIT WITHDRAWAL
// ==========================================

async function handleFormSubmit(event) {
    event.preventDefault();

    if (withdrawalBusy) return;

    const email = localStorage.getItem("userEmail");
    const asset = getSelectedAsset();

    const addressInput = getElement("destinationAddress");
    const amountInput = getElement("withdrawAmount");

    const address = addressInput?.value.trim() || "";
    const amount = parseAmount(amountInput?.value);

    if (!email || !currentUser) {
        showWithdrawalAlert("Please log in again.", "error");
        return;
    }

    if (!withdrawalAssets[asset]) {
        showWithdrawalAlert("Select a supported asset.", "error");
        return;
    }

    if (!address || address.length < 3) {
        showWithdrawalAlert("Enter a valid destination address.", "warning");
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

    // Refresh the profile before checking the withdrawal.
    await refreshWithdrawalBalance();

    // ONLY Tintrest can fund a withdrawal.
    if (amountUsd > withdrawalBalance) {
    showWithdrawalAlert(
        `Insufficient withdrawal balance.

Portfolio Balance: $${formatAmount(totalBalance)}

Withdrawal Balance: $${formatAmount(withdrawalBalance)}

You will be redirected to Total Balance to transfer funds from Tamount to Tintrest.`,
        "warning",
        "Insufficient Withdrawal Balance"
    );

    redirectToTotalBalance(amount, asset, address);
    return;
}

    const form = getElement("withdrawalForm");
    const submitButton = form?.querySelector('button[type="submit"]');

    withdrawalBusy = true;

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.dataset.originalText = submitButton.textContent;
        submitButton.textContent = "Processing...";
    }

    try {
        const response = await fetch(`${API}/api/withdrawals`, {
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
                result.error ||
                result.message ||
                "Withdrawal request failed."
            );
        }

        showWithdrawalAlert(
            `Your withdrawal request has been submitted. Reference: ${result.orderId || "Submitted"}`,
            "success",
            "Withdrawal Submitted"
        );

        amountInput.value = "";
        addressInput.value = "";

        await refreshWithdrawalBalance();
        calculateNetReceivable();

    } catch (error) {
        console.error("Withdrawal error:", error);

        showWithdrawalAlert(
            error.message || "Unable to submit withdrawal.",
            "error"
        );

    } finally {
        withdrawalBusy = false;

        if (submitButton) {
            submitButton.disabled = false;
            submitButton.textContent = submitButton.dataset.originalText;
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
        await loadBTCPrice();

        console.log("Withdrawal page initialized.");
    } catch (error) {
        console.error("Authentication error:", error);
        showWithdrawalAlert("Unable to load your account.", "error");
    }
});
