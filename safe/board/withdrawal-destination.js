
"use strict";

const API = "https://safehaven-qguy.onrender.com";

let selectedDestination = null;
let currentUser = null;
let pendingWithdrawal = null;
let submitting = false;

const container = document.getElementById("destinationContainer");
const loading = document.getElementById("loading");
const emptyOptions = document.getElementById("emptyOptions");
const completeButton = document.getElementById("completeWithdrawal");

function showDestinationAlert(message, type = "info", title = "Withdrawal") {
    if (typeof window.showAlert === "function") {
        window.showAlert(message, type, title);
    } else {
        alert(message);
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function selectDestination(type, orderId, element) {
    selectedDestination = { type, orderId };

    document.querySelectorAll(".destination-card").forEach(card => {
        card.classList.remove("selected");
    });

    element.classList.add("selected");
    completeButton.disabled = false;
}

function createDestinationCard(type, item) {
    const card = document.createElement("div");
    card.className = "destination-card";

    let details = "";

    if (type === "bank") {
        details = `
            <h3>${escapeHTML(item.bank)}</h3>
            <p>Account Holder: ${escapeHTML(item.name)}</p>
            <p>Account: •••• ${escapeHTML(item.accountLast4)}</p>
            <p>Account Type: ${escapeHTML(item.type)}</p>
        `;
    } else {
        details = `
            <h3>${escapeHTML(item.type)} Card</h3>
            <p>Cardholder: ${escapeHTML(item.name)}</p>
            <p>Card: •••• ${escapeHTML(item.number)}</p>
        `;
    }

    card.innerHTML = details;

    card.addEventListener("click", () => {
        selectDestination(type, item.orderId, card);
    });

    return card;
}

async function loadDestinations() {
    const email = String(currentUser.email || "").trim().toLowerCase();

    if (!email) {
        throw new Error("Unable to identify your logged-in account.");
    }

    const response = await fetch(
        `${API}/api/withdrawal-destinations?email=${encodeURIComponent(email)}`,
        { cache: "no-store" }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to load destinations.");
    }

    const banks = Array.isArray(data.banks) ? data.banks : [];
    const cards = Array.isArray(data.cards) ? data.cards : [];

    loading.hidden = true;
    container.innerHTML = "";

    if (banks.length === 0 && cards.length === 0) {
        emptyOptions.hidden = false;
        completeButton.hidden = true;
        return;
    }

    if (banks.length > 0) {
        const heading = document.createElement("h3");
        heading.className = "section-title";
        heading.textContent = "Bank Accounts";
        container.appendChild(heading);

        banks.forEach(bank => {
            container.appendChild(createDestinationCard("bank", bank));
        });
    }

    if (cards.length > 0) {
        const heading = document.createElement("h3");
        heading.className = "section-title";
        heading.textContent = "Cards";
        container.appendChild(heading);

        cards.forEach(card => {
            container.appendChild(createDestinationCard("card", card));
        });
    }
}

async function completeWithdrawal() {
    if (submitting) return;

    if (!selectedDestination) {
        showDestinationAlert("Please select a bank account or card.", "warning");
        return;
    }

    if (!pendingWithdrawal || !currentUser) {
        showDestinationAlert("Withdrawal details are missing. Please start again.", "error");
        return;
    }

    submitting = true;
    completeButton.disabled = true;
    completeButton.textContent = "Processing Withdrawal...";

    try {
        const response = await fetch(`${API}/api/withdrawals`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: currentUser.email,
                asset: pendingWithdrawal.asset,
                amount: pendingWithdrawal.amount,
                destinationType: selectedDestination.type,
                destinationOrderId: selectedDestination.orderId
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Withdrawal request failed."
            );
        }

        sessionStorage.removeItem("pendingWithdrawal");

        showDestinationAlert(
            `Your withdrawal was submitted successfully. Reference: ${result.orderId}`,
            "success",
            "Withdrawal Submitted"
        );

        setTimeout(() => {
            window.location.href = "withdrwal.html";
        }, 1500);

    } catch (error) {
        console.error("Complete withdrawal error:", error);

        showDestinationAlert(
            error.message || "Unable to complete withdrawal.",
            "error"
        );

    } finally {
        submitting = false;
        completeButton.disabled = !selectedDestination;
        completeButton.textContent = "Complete Withdrawal";
    }
}

completeButton.addEventListener("click", completeWithdrawal);

document.addEventListener("DOMContentLoaded", async () => {
    try {
        const user = await window.authReady;

        if (!user) return;

        currentUser = user;

        const saved = sessionStorage.getItem("pendingWithdrawal");

        if (!saved) {
            throw new Error("No pending withdrawal was found. Please start again.");
        }

        pendingWithdrawal = JSON.parse(saved);

        const amount = Number(pendingWithdrawal.amount);
        const asset = pendingWithdrawal.asset;

        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            !["USD", "USDT", "BTC"].includes(asset)
        ) {
            throw new Error("Invalid withdrawal details.");
        }

        document.getElementById("withdrawalSummary").textContent =
            `Withdrawal Amount: ${amount} ${asset}`;

        await loadDestinations();

    } catch (error) {
        console.error("Destination page error:", error);
        loading.textContent = error.message;

        showDestinationAlert(error.message, "error");
    }
});
