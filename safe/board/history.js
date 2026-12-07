// board/history.js

// Maps multidimensional data keys out of sales.json onto your custom CSS layout
function updateHistoryUI(userData) {
  // 1. Target Summary Stat Cards Elements
  const amountElem = document.getElementById("Tamount");
  const investElem = document.getElementById("Tinvest");
  const interestElem = document.getElementById("Tintrest");
  
  // 2. Target Table Dynamic Input Container Node
  const tableBody = document.getElementById("history-table-body");

  // 3. Hydrate Cards with correct styling mappings 
  if (amountElem) amountElem.innerText = "$" + (userData.Tamount !== undefined ? userData.Tamount : "0.00");
  if (investElem) investElem.innerText = "$" + (userData.Tinvest !== undefined ? userData.Tinvest : "0.00");
  if (interestElem) interestElem.innerText = "$" + (userData.Tintrest !== undefined ? userData.Tintrest : "0.00");

  // 4. MULTI-ROW ITERATOR LOOP FRAMEWORK
  if (tableBody) {
    // Check if the history array exists and contains elements
    if (Array.isArray(userData.history) && userData.history.length > 0) {
      let rowsMarkup = "";

      // Loops backward (slice().reverse()) so your newest entries show at the top of the table
      userData.history.slice().reverse().forEach(txn => {
        const isWithdrawal = txn.type.toLowerCase() === "withdrawal";
        const typeClass = isWithdrawal ? "type-withdrawal" : "type-deposit";
        const amtSign = isWithdrawal ? "-" : "+";
        const statusClass = txn.status.toLowerCase(); // completed, pending, or failed

        rowsMarkup += `
          <tr>
              <td>#${txn.orderId || "TXN-00000"}</td>
              <td>${txn.date || "N/A"} ${txn.time || ""}</td>
              <td><span class="${typeClass}">${txn.type}</span></td>
              <td>${txn.method || "System Ledger"}</td>
              <td class="amount ${isWithdrawal ? 'negative' : 'positive'}">${amtSign}$${txn.amount || "0.00"}</td>
              <td><span class="status ${statusClass}">${txn.status}</span></td>
          </tr>
        `;
      });

      tableBody.innerHTML = rowsMarkup;
    } else {
      // Fallback row layout if history arrays contain zero matching rows
      tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 30px; color:gray;">No recent transaction history entries recorded.</td></tr>`;
    }
  }
}

// --- SYSTEM INITIALIZATION FRAMEWORK SEQUENCE ---
document.addEventListener("DOMContentLoaded", async function initializeHistory() {
  try {
    // Invoke your global verification checking module from auth-check.js
    const verifiedProfile = await checkSessionAndLoadProfile();
    
    if (verifiedProfile) {
      console.log("Transaction registry view rendering triggered for tracking ID:", verifiedProfile.email);
      
      // Injects parameters right into current page document view segment
      updateHistoryUI(verifiedProfile);
    } else {
      throw new Error("Data pipeline network failure: Authentication profile returned empty.");
    }
  } catch (error) {
    console.error("Error executing layout connection script:", error);
  }
});
