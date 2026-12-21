
// auth-check.js


const LOGIN_URL = "https://safehavensecured.netlify.app/login.html";
const INACTIVITY_LIMIT = 4 * 60 * 1000; // 4 minutes

let inactivityTimer;

// Redirect to login and clear the session.
function logoutUser(message = "") {
    localStorage.removeItem("userEmail");

    if (message) {
        alert(message);
    }

    window.location.replace(LOGIN_URL);
}

// Reset inactivity timer whenever the user interacts.
function resetInactivityTimer() {
    clearTimeout(inactivityTimer);

    inactivityTimer = setTimeout(() => {
        logoutUser("You have been logged out due to 4 minutes of inactivity. Please log in again.");
    }, INACTIVITY_LIMIT);
}

// Monitor user activity.
function startInactivityMonitor() {
    const activityEvents = [
        "mousemove",
        "mousedown",
        "click",
        "keydown",
        "scroll",
        "touchstart",
        "pointerdown"
    ];

    activityEvents.forEach(event => {
        document.addEventListener(event, resetInactivityTimer, {
            passive: true
        });
    });

    resetInactivityTimer();
}

// Verify the current user session.
async function checkSessionAndLoadProfile() {
    const savedEmail = localStorage.getItem("userEmail");

    if (!savedEmail || !savedEmail.includes("@")) {
        window.location.replace(LOGIN_URL);
        return null;
    }

    try {
        const res = await fetch(
            //"http://localhost:3000/sales.json",
            "https://safehaven-qguy.onrender.com/sales.json",
            {
                cache: "no-store"
            }
        );

        if (!res.ok) {
            throw new Error(`Could not load user data: ${res.status}`);
        }

        const allUsers = await res.json();

        const userData = allUsers.find(user =>
            String(user.email || "").toLowerCase() === savedEmail.toLowerCase()
        );

        if (!userData) {
            logoutUser("Your session is no longer valid. Please log in again.");
            return null;
        }

        console.log("Session verified:", userData.email);

        // Make authenticated profile available to other scripts.
        window.currentUser = userData;

        // Start the 4-minute inactivity monitor.
        startInactivityMonitor();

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

        logoutUser("Unable to verify your session. Please log in again.");

        return null;
    }
}

// If another tab logs out, log out this tab too.
window.addEventListener("storage", event => {
    if (event.key === "userEmail" && !event.newValue) {
        clearTimeout(inactivityTimer);
        window.location.replace(LOGIN_URL);
    }
});

// Prevent returning to protected pages using browser history.
window.addEventListener("pageshow", event => {
    if (!localStorage.getItem("userEmail")) {
        window.location.replace(LOGIN_URL);
    }
});

// Start authentication immediately.
window.authReady = checkSessionAndLoadProfile();
