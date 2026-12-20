// GLOBAL PREMIUM ALERT SYSTEM

(function () {

    const icons = {
        success: "✓",
        error: "✕",
        warning: "!",
        info: "i"
    };

    function showAlert(message, type = "info", title = "") {

        let overlay = document.querySelector(".global-alert-overlay");

        if (!overlay) {

            overlay = document.createElement("div");
            overlay.className = "global-alert-overlay";

            overlay.innerHTML = `
                <div class="global-alert-box">

                    <button class="global-alert-close">&times;</button>

                    <div class="global-alert-icon"></div>

                    <div class="global-alert-title"></div>

                    <div class="global-alert-message"></div>

                    <button class="global-alert-button">
                        Continue
                    </button>

                </div>
            `;

            document.body.appendChild(overlay);
        }

        const icon = overlay.querySelector(".global-alert-icon");
        const heading = overlay.querySelector(".global-alert-title");
        const text = overlay.querySelector(".global-alert-message");

        const titles = {
            success: "Successful",
            error: "Something went wrong",
            warning: "Attention",
            info: "Information"
        };

        icon.className = `global-alert-icon ${type}`;
        icon.textContent = icons[type] || icons.info;

        heading.textContent = title || titles[type] || titles.info;
        text.textContent = String(message);

        function closeAlert() {
            overlay.classList.remove("active");
        }

        overlay.querySelector(".global-alert-button").onclick = closeAlert;
        overlay.querySelector(".global-alert-close").onclick = closeAlert;

        overlay.onclick = function (e) {
            if (e.target === overlay) closeAlert();
        };

        overlay.classList.add("active");
    }


    //
    window.showConfirm = function (message) {
    showAlert(message, "warning", "Please Confirm");

    const overlay = document.querySelector(".global-alert-overlay");
    const confirmButton = overlay.querySelector(".global-alert-button");

    let actions = overlay.querySelector(".global-alert-actions");

    if (!actions) {
        actions = document.createElement("div");
        actions.className = "global-alert-actions";
        actions.style.display = "flex";
        actions.style.justifyContent = "center";
        actions.style.gap = "10px";
        actions.style.marginTop = "20px";

        confirmButton.parentNode.insertBefore(actions, confirmButton);
        actions.appendChild(confirmButton);

        const cancelButton = document.createElement("button");
        cancelButton.className = "global-alert-button";
        cancelButton.textContent = "Cancel";
        cancelButton.style.background = "#444";

        actions.insertBefore(cancelButton, confirmButton);
    }

    const cancelButton = actions.querySelector("button:first-child");

    confirmButton.textContent = "Remove Card";

    return new Promise(resolve => {
        function finish(answer) {
            overlay.classList.remove("active");
            resolve(answer);
        }

        confirmButton.onclick = () => finish(true);
        cancelButton.onclick = () => finish(false);
        overlay.querySelector(".global-alert-close").onclick = () => finish(false);

        overlay.onclick = e => {
            if (e.target === overlay) finish(false);
        };
    });
};

    // Make the function available throughout the project
    window.showAlert = showAlert;

    // Replace normal JavaScript alert()
    window.alert = function (message) {
        showAlert(message, "info");
    };

})();