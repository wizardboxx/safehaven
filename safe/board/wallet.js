
const API_BASE = "https://safehaven-qguy.onrender.com";

let currentWalletUser = null;

// ==========================================
// FORMAT USD FOR STAKING
// ==========================================

function formatStakeUSD(value) {
  const amount = Number(String(value ?? 0).replace(/[$,\s]/g, "")) || 0;

  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// ==========================================
// UPDATE WALLET BALANCES
// ==========================================

function updateWalletUI(user) {
  if (!user) return;

  document.getElementById("Tamount").textContent =
    "$" + (user.Tamount ?? 0);

  document.getElementById("Tinvest").textContent =
    "$" + (user.Tinvest ?? 0);

  document.getElementById("Tintrest").textContent =
    "$" + (user.Tintrest ?? 0);
}

// ==========================================
// LOAD STAKING DATA
// ==========================================

async function loadStakingData() {
  if (!currentWalletUser?.email) return;

  const container = document.getElementById("stakingApp");
  if (!container) return;

  container.innerHTML = "<p>Loading staking opportunities...</p>";

  try {
    const response = await fetch(
      `${API_BASE}/api/staking?email=${encodeURIComponent(currentWalletUser.email)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load staking.");
    }

    renderStaking(data);

  } catch (error) {
    console.error("Staking load error:", error);

    container.innerHTML = `
      <p>Unable to load staking opportunities. Please refresh and try again.</p>
    `;
  }
}

// ==========================================
// RENDER STAKING
// ==========================================

function renderStaking(data) {
  const container = document.getElementById("stakingApp");
  if (!container) return;

  const plansHTML = data.plans.map(plan => `
    <div class="staking-plan">
      <h3>${plan.name}</h3>
      <p>${plan.ticker}</p>
      <h2>${plan.apy}% APY</h2>
      <p>Minimum: ${formatStakeUSD(plan.minAmount)}</p>

      <input
        type="number"
        min="${plan.minAmount}"
        step="0.01"
        placeholder="Amount in USD"
        id="stake-amount-${plan.id}"
      >

      <button
        type="button"
        data-stake-plan="${plan.id}"
      >
        Stake Now
      </button>
    </div>
  `).join("");

  const activeHTML = data.stakes.length
    ? data.stakes.map(stake => `
        <div class="active-stake">
          <h3>${stake.planName}</h3>
          <p>Principal: ${formatStakeUSD(stake.amount)}</p>
          <p>APY: ${stake.apy}%</p>
          <p>Accrued rewards: ${formatStakeUSD(stake.accruedReward)}</p>
          <p>Started: ${new Date(stake.startDate).toLocaleDateString()}</p>

          <button
            type="button"
            data-unstake-id="${stake.stakeId}"
          >
            Unstake
          </button>
        </div>
      `).join("")
    : "<p>You don't have any active staking positions yet.</p>";

  container.innerHTML = `
    <section class="staking-section">
      <h2>Staking Opportunities</h2>
      <p>Choose a plan and put your available balance to work.</p>

      <div class="staking-summary">
        <div>
          <span>Total Staked</span>
          <h3>${formatStakeUSD(data.totalStaked)}</h3>
        </div>

        <div>
          <span>Accrued Rewards</span>
          <h3>${formatStakeUSD(data.totalRewards)}</h3>
        </div>
      </div>

      <h3>Available Plans</h3>
      <div class="staking-plans">
        ${plansHTML}
      </div>

      <h3>Your Active Stakes</h3>
      <div class="active-stakes">
        ${activeHTML}
      </div>
    </section>
  `;
}

// ==========================================
// CREATE STAKE
// ==========================================

async function createStake(planId) {
  const input = document.getElementById(`stake-amount-${planId}`);
  const amountUsd = Number(input?.value);

  if (!Number.isFinite(amountUsd) || amountUsd < 5000) {
    alert("Minimum staking amount is $5,000.");
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/api/staking/stake`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: currentWalletUser.email,
        planId,
        amountUsd
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to create stake.");
    }

    alert(data.message);

    currentWalletUser.Tamount = data.availableBalance;

    updateWalletUI(currentWalletUser);

    await loadStakingData();

  } catch (error) {
    console.error("Stake error:", error);
    alert(error.message);
  }
}

// ==========================================
// CLOSE STAKE
// ==========================================

async function closeStake(stakeId) {
  if (!confirm("Are you sure you want to unstake this position?")) {
    return;
  }

  try {
    const response = await fetch(`${API_BASE}/api/staking/unstake`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: currentWalletUser.email,
        stakeId
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to unstake.");
    }

    alert(
      `Unstake successful!\nPrincipal: ${formatStakeUSD(data.principal)}\nRewards: ${formatStakeUSD(data.reward)}\nTotal returned: ${formatStakeUSD(data.totalReturned)}`
    );

    currentWalletUser.Tamount = data.availableBalance;

    updateWalletUI(currentWalletUser);

    await loadStakingData();

  } catch (error) {
    console.error("Unstake error:", error);
    alert(error.message);
  }
}

// ==========================================
// STAKE / UNSTAKE BUTTON EVENTS
// ==========================================

document.addEventListener("click", event => {
  const stakeButton = event.target.closest("[data-stake-plan]");
  const unstakeButton = event.target.closest("[data-unstake-id]");

  if (stakeButton) {
    createStake(stakeButton.dataset.stakePlan);
  }

  if (unstakeButton) {
    closeStake(unstakeButton.dataset.unstakeId);
  }
});

// ==========================================
// INITIALIZE WALLET
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const verifiedProfile = await checkSessionAndLoadProfile();

    if (verifiedProfile) {
      currentWalletUser = verifiedProfile;

      updateWalletUI(verifiedProfile);

      await loadStakingData();

      console.log("Wallet and staking data loaded successfully.");
    }
  } catch (error) {
    console.error("Wallet loading error:", error);
  }
});
