document.addEventListener("DOMContentLoaded", () => {

    const API = "https://safehaven-qguy.onrender.com";

    const form = document.getElementById("bankAccountForm");
    const container = document.getElementById("linkedBanksContainer");
    const count = document.getElementById("linkedBankCount");
    const message = document.getElementById("bankMessage");

    // Mobile menu
    const mobileMenuBtn = document.getElementById("mobileMenuToggle");
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");

    if (mobileMenuBtn && sidebar && overlay) {
        mobileMenuBtn.addEventListener("click", () => {
            sidebar.classList.toggle("active");
            overlay.classList.toggle("active");
            mobileMenuBtn.classList.toggle("active");
        });

        overlay.addEventListener("click", () => {
            sidebar.classList.remove("active");
            overlay.classList.remove("active");
            mobileMenuBtn.classList.remove("active");
        });
    }

    // Submit bank form
    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();

            message.textContent =
                "Bank account submission requires a secure bank-linking service.";
        });
    }

    // Load linked banks
    async function loadLinkedBanks() {

        if (!container) return;

        try {

            const userProfile = await checkSessionAndLoadProfile();

            if (!userProfile || !userProfile.email) {
                container.textContent = "Please log in to view your linked banks.";

                if (count) count.textContent = "0 Banks";
                return;
            }

            const userEmail = userProfile.email.trim().toLowerCase();

            const response = await fetch(
                `${API}/get-linked-banks?email=${encodeURIComponent(userEmail)}`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );

            if (!response.ok) {
                throw new Error("Unable to load linked banks.");
            }

            const banks = await response.json();

            if (!Array.isArray(banks)) {
                throw new Error("Invalid linked banks response.");
            }

            const liveBanks = banks.filter(bank =>
                String(bank.visibility || "live").toLowerCase() === "live"
            );

            if (count) {
                count.textContent = `${liveBanks.length} Banks`;
            }

            container.innerHTML = "";

            if (liveBanks.length === 0) {
                container.innerHTML = `
                    <div class="empty-banks">
                        <p>No linked bank accounts yet.</p>
                        <span>Your linked banks will appear here.</span>
                    </div>
                `;
                return;
            }

            liveBanks.forEach(bank => {

                const item = document.createElement("div");
                item.className = "linked-bank-item";

                const maskedNumber = bank.maskedAnumber || "Account ending unavailable";

                item.innerHTML = `
                    <div class="linked-bank-top">
                        <div class="linked-bank-name"></div>
                        <button class="remove-bank-btn" type="button">
                            Remove Bank
                        </button>
                    </div>

                    <div class="linked-bank-number"></div>

                    <div class="linked-bank-bottom">
                        <div>
                            <div class="linked-bank-label">ACCOUNT HOLDER</div>
                            <div class="linked-bank-value bank-holder"></div>
                        </div>

                        <div>
                            <div class="linked-bank-label">ACCOUNT TYPE</div>
                            <div class="linked-bank-value bank-type"></div>
                        </div>
                    </div>
                `;

                item.querySelector(".linked-bank-name").textContent =
                    bank.bank || "Bank";

                item.querySelector(".linked-bank-number").textContent =
                    bank.Anumber || "_";

                item.querySelector(".bank-holder").textContent =
                    bank.name || "—";

                item.querySelector(".bank-type").textContent =
                    bank.type || "—";

                item.querySelector(".remove-bank-btn").addEventListener(
                    "click",
                    async (e) => {

                        e.stopPropagation();

                        if (!await showConfirm(
                            "Are you sure you want to remove this bank account?"
                        )) return;

                        try {

                            const res = await fetch(
                                `${API}/update-bank-visibility`,
                                {
                                    method: "POST",
                                    headers: {
                                        "Content-Type": "application/json"
                                    },
                                    credentials: "include",
                                    body: JSON.stringify({
                                        orderId: bank.orderId,
                                        userEmail: userProfile.email
                                    })
                                }
                            );

                            const result = await res.json();

                            if (res.ok) {
                                bank.visibility = "offline";
                                item.remove();

                                if (count) {
                                    const remaining =
                                        container.querySelectorAll(
                                            ".linked-bank-item"
                                        ).length;

                                    count.textContent = `${remaining} Banks`;
                                }

                                showAlert(
                                    "Bank account removed successfully.",
                                    "success"
                                );

                                if (
                                    container.querySelectorAll(
                                        ".linked-bank-item"
                                    ).length === 0
                                ) {
                                    container.innerHTML = `
                                        <div class="empty-banks">
                                            <p>No linked bank accounts yet.</p>
                                            <span>Your linked banks will appear here.</span>
                                        </div>
                                    `;
                                }

                            } else {
                                showAlert(
                                    result.message || "Unable to remove bank.",
                                    "error"
                                );
                            }

                        } catch (error) {
                            console.error(error);
                            showAlert("Server error.", "error");
                        }
                    }
                );

                container.appendChild(item);
            });

        } catch (error) {
            console.error("Linked banks:", error);
            container.textContent = "Unable to load linked bank accounts.";
        }
    }

    loadLinkedBanks();

});
