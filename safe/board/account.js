
function initAccountPage(accountKey, user) {
  if (!user || !user.email) return;

  // Match each account to its field in the logged-in profile.
  const balanceField = {
    wallet: "Tintrest",
    savings: "Tamount",
    investment: "Tinvest"
  };

  const field = balanceField[accountKey];

  if (!field) {
    console.error("Unknown account type:", accountKey);
    return;
  }

  if (user[field] === undefined || user[field] === null || user[field] === "") {
    console.error("Balance field not found in user profile:", field);
    return;
  }

  const userEmail = user.email.toLowerCase();
  const txKey = `safehaven_${userEmail}_${accountKey}_txs`;

  // Read and validate the balance from the logged-in profile.
  let balance = Number(
    String(user[field]).replace(/,/g, "").replace(/[$₦]/g, "").trim()
  );

  if (!Number.isFinite(balance)) {
    console.error("Invalid balance value:", field, user[field]);
    return;
  }

  // Load transaction history.
  let transactions = [];

  try {
    transactions = JSON.parse(localStorage.getItem(txKey) || "[]");

    if (!Array.isArray(transactions)) {
      transactions = [];
    }
  } catch (error) {
    console.error("Could not load transactions:", error);
    transactions = [];
  }

  let currentAction = "deposit";

  const balanceEl = document.getElementById("account-balance");
  const txListEl = document.getElementById("tx-list");
  const modal = document.getElementById("action-modal");
  const modalTitle = document.getElementById("modal-title");
  const amountInput = document.getElementById("amount-input");
  const methodInput = document.getElementById("method-input");
  const errorMsg = document.getElementById("error-msg");
  const submitBtn = document.getElementById("modal-submit-btn");
  const actionForm = document.getElementById("action-form");

  if (
    !balanceEl || !txListEl || !modal || !modalTitle ||
    !amountInput || !methodInput || !errorMsg ||
    !submitBtn || !actionForm
  ) {
    console.error("Account page HTML is missing required elements.");
    return;
  }

  function formatMoney(num) {
    return Number(num).toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }

  function render() {
    balanceEl.textContent = "$" + formatMoney(balance);

    if (transactions.length === 0) {
      txListEl.innerHTML =
        `<p class="muted" style="text-align:center; padding:12px 0;">No transactions yet.</p>`;
      return;
    }

    txListEl.innerHTML = transactions.map(tx => `
      <div class="tx-item">
        <div>
          <div style="font-weight:500;">
            ${tx.type === "deposit" ? "Funded" : "Withdrawal"} (${tx.method})
          </div>
          <div class="muted">${tx.date}</div>
        </div>
        <div class="tx-amount ${tx.type}">
          ${tx.type === "deposit" ? "+" : "-"}$${formatMoney(tx.amount)}
        </div>
      </div>
    `).join("");
  }

  window.openActionModal = function(type) {
    if (type !== "deposit" && type !== "withdraw") return;

    currentAction = type;
    errorMsg.textContent = "";
    amountInput.value = "";

    modalTitle.textContent =
      type === "deposit" ? "Fund Account" : "Withdraw Funds";

    submitBtn.textContent =
      type === "deposit" ? "Confirm Deposit" : "Confirm Withdrawal";

    modal.classList.remove("hidden");
    amountInput.focus();
  };

  window.closeActionModal = function() {
    modal.classList.add("hidden");
  };

  actionForm.addEventListener("submit", function(e) {
    e.preventDefault();

    const amount = Number(amountInput.value);
    const method = methodInput.value;

    if (!Number.isFinite(amount) || amount <= 0) {
      errorMsg.textContent = "Please enter a valid amount greater than 0.";
      return;
    }

    if (currentAction === "withdraw" && amount > balance) {
      errorMsg.textContent = "Insufficient balance for this withdrawal.";
      return;
    }

    if (currentAction === "deposit") {
      balance += amount;
    } else {
      balance -= amount;
    }

    // Update the current profile object.
    user[field] = balance;

    transactions.unshift({
      type: currentAction,
      amount: amount,
      method: method,
      date: new Date().toLocaleString()
    });

    localStorage.setItem(txKey, JSON.stringify(transactions));

    render();
    window.closeActionModal();
  });

  render();
}


// Wait for auth-check.js to verify the logged-in session.
document.addEventListener("DOMContentLoaded", async function() {
  const user = await window.authReady;

  if (!user) return;

  const accountKey = document.body.dataset.account;

  initAccountPage(accountKey, user);
});
