(() => {
  const API = "https://safehaven-qguy.onrender.com";
  const message = document.getElementById("upgradeMessage");
  const status = document.getElementById("upgradeStatus");

  function getEmail() {
    return String(window.currentUser?.email || localStorage.getItem("userEmail") || "").trim().toLowerCase();
  }

  async function loadUpgradeInfo() {
    if (window.authReady) await window.authReady;
    const user = window.currentUser;
    if (!user) return;
    document.getElementById("currentPlan").textContent = user.accountLevel || "Standard";
    if (user.upgradeRequest?.status === "Pending") {
      status.textContent = `Pending: ${user.upgradeRequest.plan}`;
    } else if (user.upgradeRequest?.status) {
      status.textContent = user.upgradeRequest.status;
    }
  }

  document.querySelectorAll("[data-plan]").forEach(button => {
    button.addEventListener("click", async () => {
      const email = getEmail();
      if (!email) { message.textContent = "Please sign in again."; return; }
      button.disabled = true;
      message.textContent = "Submitting your request...";
      try {
        const response = await fetch(`${API}/api/account/upgrade`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, plan: button.dataset.plan })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Request failed.");
        status.textContent = `Pending: ${button.dataset.plan}`;
        message.textContent = data.message || "Upgrade request submitted.";
      } catch (error) {
        message.textContent = error.message;
      } finally { button.disabled = false; }
    });
  });

  loadUpgradeInfo();
})();