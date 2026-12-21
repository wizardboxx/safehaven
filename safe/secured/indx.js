const form = document.querySelector("form");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = form.elements.email.value.trim();
    const password = form.elements.password.value.trim();

    try {
        const authenticated = await authentication(email, password);

        if (authenticated) {
            localStorage.setItem("userEmail", email);
            window.location.href = "/board";
        } else {
            alert("Wrong email or password");
        }
    } catch (error) {
        console.error("Login error:", error);
        alert("Unable to log in. Please try again.");
    }
});

async function authentication(email, password) {
    const res = await fetch(
        //"http://localhost:3000/sales.json"
        "https://safehaven-qguy.onrender.com/sales.json"
    );

    if (!res.ok) {
        throw new Error("Unable to reach the authentication server.");
    }

    const data = await res.json();

    return data.some(user =>
        user.email?.toLowerCase() === email.toLowerCase() &&
        user.password === password
    );
}