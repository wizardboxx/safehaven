document.addEventListener("DOMContentLoaded", () => {
    // Simulated database tracking expert configurations matching standard schema
    const tradersData = [
        { id: 1, name: "Alpha Orionis", strategy: "BTC Trend Follower", roi: "+142.3%", copiers: 1240, risk: "low", riskScore: 3, initials: "AO" },
        { id: 2, name: "Elena Rostova", strategy: "Altcoin Momentum Scalper", roi: "+289.1%", copiers: 843, risk: "high", riskScore: 8, initials: "ER" },
        { id: 3, name: "Apex Capital", strategy: "Macro Futures Volatility", roi: "+94.5%", copiers: 3102, risk: "med", riskScore: 5, initials: "AC" },
        { id: 4, name: "Quantum Bot V4", strategy: "High-Frequency Arbitrage", roi: "+61.8%", copiers: 4190, risk: "low", riskScore: 2, initials: "QB" },
        { id: 5, name: "Zephyr Trade", strategy: "Layer 1 Ecosystems Growth", roi: "+183.4%", copiers: 650, risk: "med", riskScore: 6, initials: "ZT" }
    ];

    const tradersGrid = document.getElementById("tradersGrid");
    const searchInput = document.getElementById("traderSearch");
    const riskFilter = document.getElementById("riskFilter");

    // Dynamic Template Grid Generation Pipeline
    function renderTraders(dataset) {
        tradersGrid.innerHTML = "";
        if (dataset.length === 0) {
            tradersGrid.innerHTML = `<p style='color: var(--text-muted); grid-column: 1/-1; text-align:center; padding: 40px;'>No traders match your filtering configurations.</p>`;
            return;
        }

        dataset.forEach(trader => {
            const card = document.createElement("div");
            card.className = "trader-card";
            card.innerHTML = `
                <div>
                    <div class="trader-profile-header">
                        <div class="trader-avatar-circle">${trader.initials}</div>
                        
                            <span class="trader-name-string">${trader.name}</span>
                            <span class="trader-strategy-tag">${trader.strategy}</span>
                        </div>
                        <span class="risk-level-badge risk-${trader.risk}">Risk ${trader.riskScore}</span>
                    </div>
                    <div class="performance-metrics-matrix">
                        <div class="metric-data-block">
                            <span class="metric-lbl">Return (YoY)</span>
                            <span class="metric-val positive-growth">${trader.roi}</span>
                        </div>
                        <div class="metric-data-block">
                            <span class="metric-lbl">Copiers</span>
                            <span class="metric-val" style="color: #ffffff;">${trader.copiers}</span>
                        </div>
                    </div>
                </div>
                <button class="action-trigger-btn" data-id="${trader.id}">Copy Portfolio</button>
            `;
            tradersGrid.appendChild(card);
        });

        attachActionListeners();
    }

    // Input monitoring filter updates Engine
    function filterData() {
        const query = searchInput.value.toLowerCase();
        const selectedRisk = riskFilter.value;

        const filtered = tradersData.filter(trader => {
            const matchesSearch = trader.name.toLowerCase().includes(query) || trader.strategy.toLowerCase().includes(query);
            const matchesRisk = selectedRisk === "all" || trader.risk === selectedRisk;
            return matchesSearch && matchesRisk;
        });

        renderTraders(filtered);
    }

    function attachActionListeners() {
        document.querySelectorAll(".action-trigger-btn").forEach(btn => {
            btn.addEventListener("click", (e) => {
                const button = e.target;
                if (!button.classList.contains("copying")) {
                    button.classList.add("copying");
                    button.textContent = "Copying Portfolio";
                    button.style.border = "1px solid var(--accent-copper)";
                } else {
                    button.classList.remove("copying");
                    button.textContent = "Copy Portfolio";
                    button.style.border = "none";
                }
            });
        });
    }

    searchInput.addEventListener("input", filterData);
    riskFilter.addEventListener("change", filterData);

    // Bootstrap Grid Rendering on Initiation phase
    renderTraders(tradersData);
});


document.addEventListener("DOMContentLoaded", () => {
    const mobileMenuToggle = document.getElementById("mobileMenuToggle");
    const sidebar = document.getElementById("sidebar");
    const sidebarOverlay = document.getElementById("sidebarOverlay");

    // Function to toggle sidebar visibility states
    function toggleMobileMenu() {
        mobileMenuToggle.classList.toggle("active");
        sidebar.classList.toggle("active");
        sidebarOverlay.classList.toggle("active");
    }

    // Toggle menu open/close on click execution rules
    if (mobileMenuToggle && sidebar && sidebarOverlay) {
        mobileMenuToggle.addEventListener("click", toggleMobileMenu);
        sidebarOverlay.addEventListener("click", toggleMobileMenu);
    }
});
