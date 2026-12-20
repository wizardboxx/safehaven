(() => {
  const API = "https://safehaven-qguy.onrender.com";
  const form = document.getElementById("passwordForm");
  const message = document.getElementById("passwordMessage");

  if (window.authReady) {
    window.authReady.then(user => {
      if (!user) return;
    });
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const email = String(window.currentUser?.email || localStorage.getItem("userEmail") || "").trim().toLowerCase();
    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!email) { message.textContent = "Please sign in again."; return; }
    if (newPassword.length < 5) { message.textContent = "New password must be at least 5 characters."; return; }
    if (newPassword !== confirmPassword) { message.textContent = "The new passwords do not match."; return; }
    if (newPassword === currentPassword) { message.textContent = "Choose a password different from your current one."; return; }

    const button = document.getElementById("passwordSubmit");
    button.disabled = true;
    message.textContent = "Updating password...";
    try {
      const response = await fetch(`${API}/api/account/change-password`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, currentPassword, newPassword })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Password update failed.");
      form.reset();
      message.textContent = data.message || "Password updated successfully.";
    } catch (error) { message.textContent = error.message; }
    finally { button.disabled = false; }
  });
})();