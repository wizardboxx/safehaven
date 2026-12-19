
// auth-check.js

async function checkSessionAndLoadProfile() {
    const savedEmail = localStorage.getItem("userEmail");

    if (!savedEmail || !savedEmail.includes("@")) {
        alert("Session expired. Please log in again.");
        window.location.href = "index.html";
        return null;
    }

    try {
        // Use the current website's server, not localhost.
        //const res = await fetch("http://localhost:3000/sales.json", {
        const res = await fetch("https://safehaven-qguy.onrender.com/sales.json", {
            cache: "no-store"
        });

        if (!res.ok) {
            throw new Error(`Could not load user data: ${res.status}`);
        }

        const allUsers = await res.json();

        const userData = allUsers.find(user =>
            String(user.email || "").toLowerCase() === savedEmail.toLowerCase()
        );

        if (!userData) {
            localStorage.removeItem("userEmail");
            alert("Session expired. Please log in again.");
            window.location.href = "index.html";
            return null;
        }

        console.log("Session verified:", userData.email);

        // Make the authenticated profile available to other scripts.
        window.currentUser = userData;

        const setText = (id, value) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value ?? "";
        };

        const setValue = (id, value) => {
            const element = document.getElementById(id);
            if (element) element.value = value ?? "";
        };

        setText("welcome", `Welcome, ${userData.name}`);
        setText("welcome-name", userData.name);
        setText("come", userData.name);
        setText("Tamount", userData.Tamount);
        setText("Tintrest", userData.Tintrest);
        setText("Tinvest", userData.Tinvest);
        setText("ucome", userData.username);
        setText("imail", userData.email);
        setText("user-order", userData.orderId);

        setValue("user-address", userData.address);
        setValue("phinput", userData.phone);
        setValue("pmail", userData.email);
        setValue("ucome", userData.username);
        setValue("ustate", userData.country);

        // Generate profile initials.
        if (userData.name) {
            const parts = userData.name.trim().split(/\s+/);
            const initials = (
                parts.length > 1
                    ? parts[0][0] + parts[parts.length - 1][0]
                    : parts[0].substring(0, 2)
            ).toUpperCase();

            setText("sidebar-avatar", initials);
            setText("main-profile-avatar", initials);
        }

        return userData;

    } catch (error) {
        console.error("Session verification error:", error);
        alert("Unable to verify your session. Please try again.");
        return null;
    }
}

// Start authentication immediately and expose its result.
window.authReady = checkSessionAndLoadProfile();

function logoutUser() {
    localStorage.removeItem("userEmail");
    window.location.href = "index.html";
}
