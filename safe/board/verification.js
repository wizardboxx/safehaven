
(() => {
  const API = "https://safehaven-qguy.onrender.com";

  const form = document.getElementById("verificationForm");
  const message = document.getElementById("verificationMessage");
  const submitButton = document.getElementById("verificationSubmit");

  const steps = Array.from(
    document.querySelectorAll(".verification-step")
  );

  const progress = Array.from(
    document.querySelectorAll(".progress-item")
  );

  let currentStep = 0;
  let submitting = false;

  // Display a message.
  function showMessage(text, type = "") {
    message.textContent = text;
    message.className = "form-message";

    if (type) {
      message.classList.add(type);
    }
  }

  // Switch between the three steps.
  function showStep(index) {
    if (index < 0 || index >= steps.length) return;

    currentStep = index;

    steps.forEach((step, i) => {
      step.classList.toggle("active", i === index);
    });

    progress.forEach((item, i) => {
      item.classList.toggle("active", i === index);
      item.classList.toggle("completed", i < index);
    });

    showMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // Validate current step.
  function validateStep(index) {
    const fields = steps[index].querySelectorAll(
      "input[required], select[required], textarea[required]"
    );

    for (const field of fields) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }

    return true;
  }

  // NEXT BUTTONS.
  document.querySelectorAll("[data-next]").forEach(button => {

    button.addEventListener("click", () => {

      if (!validateStep(currentStep)) return;

      if (currentStep < steps.length - 1) {
        showStep(currentStep + 1);
      }

    });

  });

  // BACK BUTTONS.
  document.querySelectorAll("[data-back]").forEach(button => {

    button.addEventListener("click", () => {

      if (currentStep > 0) {
        showStep(currentStep - 1);
      }

    });

  });

  // Validate uploaded ID images.
  function validateImages() {

    const front = document.getElementById("idFront");
    const back = document.getElementById("idBack");

    const maxSize = 5 * 1024 * 1024;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    const files = [front, back];

    for (const input of files) {

      const file = input.files[0];

      if (!file) {
        showMessage("Please upload both sides of your identity document.", "error");
        input.reportValidity();
        return false;
      }

      if (!allowedTypes.includes(file.type)) {
        showMessage("Only JPG, PNG and WEBP images are accepted.", "error");
        input.value = "";
        input.focus();
        return false;
      }

      if (file.size > maxSize) {
        showMessage("Each image must be 5MB or smaller.", "error");
        input.value = "";
        input.focus();
        return false;
      }

    }

    return true;
  }

  // Load existing user information.
  async function init() {

    try {

      if (window.authReady) {
        await window.authReady;
      }

      const user = window.currentUser;

      if (!user) {
        showMessage("Please sign in again.", "error");
        return;
      }

      document.getElementById("legalName").value =
        user.name || "";

      document.getElementById("country").value =
        user.country || "";

      document.getElementById("phone").value =
        user.phone || "";

      document.getElementById("address").value =
        user.address || "";

      // Existing verification status.
      if (user.verification?.status) {

        const status = user.verification.status;

        document.getElementById("verificationStatus").textContent =
          status;

        if (status === "Pending") {
          showMessage(
            "Your verification request is awaiting review."
          );
        }

      }

      showStep(0);

    } catch (error) {

      console.error("Verification initialization error:", error);

      showMessage(
        "Unable to load your account information.",
        "error"
      );

    }

  }

  // FINAL FORM SUBMISSION.
  form.addEventListener("submit", async event => {

    event.preventDefault();

    if (submitting) return;

    // Submission is only allowed on step 3.
    if (currentStep !== 2) return;

    // Check all steps before submitting.
    for (let i = 0; i < steps.length - 1; i++) {

      const fields = steps[i].querySelectorAll(
        "input[required], select[required], textarea[required]"
      );

      for (const field of fields) {

        if (!field.checkValidity()) {

          showStep(i);
          field.reportValidity();

          return;
        }

      }

    }

    if (!validateStep(2)) return;

    if (!validateImages()) return;

    const email = String(
      window.currentUser?.email ||
      localStorage.getItem("userEmail") ||
      ""
    ).trim().toLowerCase();

    if (!email || !email.includes("@")) {

      showMessage("Your session has expired. Please sign in again.", "error");

      return;
    }

    const payload = new FormData(form);

    // Attach account email.
    payload.set("email", email);

    submitting = true;

    submitButton.disabled = true;

    showMessage("Submitting your verification...");

    try {

      const response = await fetch(
        `${API}/api/account/verification`,
        {
          method: "POST",
          body: payload
        }
      );

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error("The server returned an invalid response.");
      }

      if (!response.ok) {
        throw new Error(
          data.error || "Verification submission failed."
        );
      }

      // Update verification status.
      document.getElementById("verificationStatus").textContent =
        "Pending";

      showMessage(
        data.message ||
        "Your verification has been submitted successfully.",
        "success"
      );
      

      // Prevent duplicate submissions.
      form.querySelectorAll("input, select, button").forEach(element => {
        element.disabled = true;
      });

      console.log("Verification submitted successfully.");
      setTimeout(() => {
  window.location.href = "review.html";
}, 1500);
      //window.location.href = "review.html";

    } catch (error) {

      console.error("Verification submission error:", error);

      showMessage(
        error.message || "Unable to submit verification. Please try again.",
        "error"
      );

      submitButton.disabled = false;

      submitting = false;

    }

  });

  // Start the page.
  init();

})();