const API_URL = "https://safehaven-qguy.onrender.com";

const form = document.getElementById("forgotPasswordForm");
const emailInput = document.getElementById("email");
const resetButton = document.getElementById("resetButton");
const message = document.getElementById("message");

let currentStep = "email";
let challengeToken = "";
let resetToken = "";

function showMessage(text, success = false) {
    message.textContent = text;
    message.className = success ? "message success" : "message error";
}

function setLoading(loading, text) {
    resetButton.disabled = loading;
    resetButton.querySelector("span").textContent =
        loading ? "Please wait..." : text;
}

async function sendRequest(endpoint, data) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Something went wrong.");
    }

    return result;
}

function createInput(id, labelText, placeholder, type = "text") {
    const group = document.createElement("div");
    group.className = "form-group";

    const label = document.createElement("label");
    label.htmlFor = id;
    label.textContent = labelText;

    const wrapper = document.createElement("div");
    wrapper.className = "input-wrapper";

    const input = document.createElement("input");
    input.type = type;
    input.id = id;
    input.name = id;
    input.placeholder = placeholder;
    input.required = true;

    if (type === "password") {
        input.autocomplete = "new-password";
    }

    wrapper.appendChild(input);
    group.appendChild(label);
    group.appendChild(wrapper);

    return { group, input };
}

function updateButton(text) {
    resetButton.querySelector("span").textContent = text;
}

// STEP 1: CHECK EMAIL
async function checkEmail() {
    const email = emailInput.value.trim();

    if (!email) {
        showMessage("Enter your email address.");
        return;
    }

    setLoading(true, "Continue");
    message.textContent = "";

    try {
        const result = await sendRequest(
            "/api/forgot-password/check-email",
            { email }
        );

        challengeToken = result.challengeToken;

        const phoneField = createInput(
            "phone",
            "Phone number",
            "Enter your complete registered phone number",
            "tel"
        );

        form.insertBefore(phoneField.group, resetButton);

        emailInput.disabled = true;
        currentStep = "phone";

        showMessage(
            `Account found. Enter the phone number ending in ${result.maskedPhone}.`,
            true
        );

        updateButton("Verify Phone");

    } catch (error) {
        showMessage(error.message);
    }

    setLoading(false, currentStep === "phone" ? "Verify Phone" : "Continue");
}

// STEP 2: VERIFY PHONE
async function verifyPhone() {
    const phone = document.getElementById("phone").value.trim();

    if (!phone) {
        showMessage("Enter your complete phone number.");
        return;
    }

    setLoading(true, "Verify Phone");
    message.textContent = "";

    try {
        const result = await sendRequest(
            "/api/forgot-password/verify-phone",
            {
                challengeToken,
                phone
            }
        );

        resetToken = result.resetToken;

        document.getElementById("phone").disabled = true;

        const newPassword = createInput(
            "newPassword",
            "New password",
            "Enter your new password",
            "password"
        );

        const confirmPassword = createInput(
            "confirmPassword",
            "Confirm password",
            "Enter your new password again",
            "password"
        );

        form.insertBefore(newPassword.group, resetButton);
        form.insertBefore(confirmPassword.group, resetButton);

        currentStep = "reset";

        showMessage("Phone verified. Create your new password.", true);
        updateButton("Change Password");

    } catch (error) {
        showMessage(error.message);
    }

    setLoading(false, currentStep === "reset" ? "Change Password" : "Verify Phone");
}

// STEP 3: RESET PASSWORD
async function resetPassword() {
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!newPassword || !confirmPassword) {
        showMessage("Complete both password fields.");
        return;
    }

    if (newPassword.length < 5) {
        showMessage("Password must contain at least 5 characters.");
        return;
    }

    if (newPassword !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    setLoading(true, "Change Password");
    message.textContent = "";

    try {
        const result = await sendRequest(
            "/api/forgot-password/reset",
            {
                resetToken,
                newPassword,
                confirmPassword
            }
        );

        currentStep = "done";

        showMessage(result.message, true);
        updateButton("Go to Login");

    } catch (error) {
        showMessage(error.message);
        setLoading(false, "Change Password");
    }

    if (currentStep === "done") {
        resetButton.disabled = false;
    }
}

// FORM SUBMISSION
form.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (currentStep === "email") {
        await checkEmail();
    } else if (currentStep === "phone") {
        await verifyPhone();
    } else if (currentStep === "reset") {
        await resetPassword();
    } else if (currentStep === "done") {
        window.location.href = "index.html";
    }
});
