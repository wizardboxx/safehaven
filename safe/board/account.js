function initAccountPage(accountKey, defaultBalance) {
  const storageKey = `safehaven_${accountKey}_balance`;
  const txKey = `safehaven_${accountKey}_txs`;

  let balance = parseFloat(localStorage.getItem(storageKey));
  if (isNaN(balance)) {
    balance = defaultBalance;
    localStorage.setItem(storageKey, balance);
  }

  let transactions = JSON.parse(localStorage.getItem(txKey) || "[]");
  let currentAction = "deposit"; // "deposit" or "withdraw"

  const balanceEl = document.getElementById("account-balance");
  const txListEl = document.getElementById("tx-list");
  const modal = document.getElementById("action-modal");
  const modalTitle = document.getElementById("modal-title");
  const amountInput = document.getElementById("amount-input");
  const methodInput = document.getElementById("method-input");
  const errorMsg = document.getElementById("error-msg");
  const submitBtn = document.getElementById("modal-submit-btn");

  function formatMoney(num) {
    return Number(num).toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }

  function render() {
    balanceEl.textContent = formatMoney(balance);

    if (transactions.length === 0) {
      txListEl.innerHTML = `<p class="muted" style="text-align:center; padding:12px 0;">No transactions yet.</p>`;
      return;
    }

    txListEl.innerHTML = transactions.map(tx => `
      <div class="tx-item">
        <div>
          <div style="font-weight:500;">${tx.type === "deposit" ? "Funded" : "Withdrawal"} (${tx.method})</div>
          <div class="muted">${tx.date}</div>
        </div>
        <div class="tx-amount ${tx.type}">
          ${tx.type === "deposit" ? "+" : "-"}${formatMoney(tx.amount)}
        </div>
      </div>
    `).join("");
  }

  window.openActionModal = function (type) {
    currentAction = type;
    errorMsg.textContent = "";
    amountInput.value = "";
    modalTitle.textContent = type === "deposit" ? "Fund Account" : "Withdraw Funds";
    submitBtn.textContent = type === "deposit" ? "Confirm Deposit" : "Confirm Withdrawal";
    modal.classList.remove("hidden");
    amountInput.focus();
  };

  window.closeActionModal = function () {
    modal.classList.add("hidden");
  };

  document.getElementById("action-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const amount = parseFloat(amountInput.value);
    const method = methodInput.value;

    if (isNaN(amount) || amount <= 0) {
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

    transactions.unshift({
      type: currentAction,
      amount: amount,
      method: method,
      date: new Date().toLocaleString()
    });

    localStorage.setItem(storageKey, balance);
    localStorage.setItem(txKey, JSON.stringify(transactions));

    render();
    closeActionModal();
  });

  render();
}