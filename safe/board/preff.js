(() => {
  const API = "https://safehaven-qguy.onrender.com";
  const form = document.getElementById("verificationForm");
  const message = document.getElementById("verificationMessage");

  async function init() {
    if (window.authReady) await window.authReady;
    const user = window.currentUser;
    if (!user) return;
    document.getElementById("legalName").value = user.name || "";
    document.getElementById("country").value = user.country || "";
    document.getElementById("phone").value = user.phone || "";
    document.getElementById("address").value = user.address || "";
    if (user.verification?.status) {
      document.getElementById("verificationStatus").textContent = user.verification.status;
      if (user.verification.status === "Pending") {
        message.textContent = "Your verification request is awaiting review.";
      }
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const email = String(window.currentUser?.email || localStorage.getItem("userEmail") || "").trim().toLowerCase();
    if (!email) { message.textContent = "Please sign in again."; return; }
    const payload = {
      email,
      legalName: document.getElementById("legalName").value.trim(),
      dateOfBirth: document.getElementById("dateOfBirth").value,
      country: document.getElementById("country").value.trim(),
      phone: document.getElementById("phone").value.trim(),
      address: document.getElementById("address").value.trim(),
      documentType: document.getElementById("documentType").value,
      documentNumber: document.getElementById("documentNumber").value.trim()
    };
    const button = document.getElementById("verificationSubmit");
    button.disabled = true;
    message.textContent = "Submitting details...";
    try {
      const response = await fetch(`${API}/api/account/verification`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Submission failed.");
      document.getElementById("verificationStatus").textContent = "Pending";
      message.textContent = data.message || "Your details have been submitted for review.";
    } catch (error) { message.textContent = error.message; }
    finally { button.disabled = false; }
  });

  init();
})();