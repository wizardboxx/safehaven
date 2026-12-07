// board/wallet.js
// board/wallet.js

// Maps properties directly from sales.json straight to your wallet's balance card IDs
function updateWalletUI(userData) {
  const gidiElem = document.getElementById("deliveryGidi");   // Mapped to Total Balance Card
  const stateElem = document.getElementById("deliveryState"); // Mapped to Staked Assets Card
  const profitElem = document.getElementById("deliveryProfit"); // Mapped to Total Rewards Card

  // Injects values safely to clear out old static hardcoded values
  if (gidiElem) gidiElem.innerText = "$" + (userData.Tamount || "0.00");
  if (stateElem) stateElem.innerText = "$" + (userData.Tinvest || "0.00");
  if (profitElem) profitElem.innerText = "$" + (userData.Tintrest || "0.00");
}

// --- INITIALIZATION LIFECYCLE CONTROLLER ---
document.addEventListener("DOMContentLoaded", async () => {
  // 1. Run global user checking function loaded via auth-check.js
  const verifiedProfile = await checkSessionAndLoadProfile();
  
  if (verifiedProfile) {
    console.log("Wallet UI dataset compilation complete for reference user profile.");
    
    // 2. Hydrate balance nodes safely
    updateWalletUI(verifiedProfile);
  }
});

