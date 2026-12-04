// Bank Clearing Validation and Interface Operations Module

document.addEventListener('DOMContentLoaded', () => {
    const bankFormNode = document.getElementById('bankAccountForm');
    const routingInputNode = document.getElementById('inputRoutingNumber');
    const accountInputNode = document.getElementById('inputAccountNumber');

    // 1. Force Numeric Strict Enforcement Filters on Routing Parameters
    if (routingInputNode) {
        routingInputNode.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
        });
    }

    // 2. Force Numeric Strict Enforcement Filters on Account Fields
    if (accountInputNode) {
        accountInputNode.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
        });
    }

    // 3. Bind Verification Form Action Triggers
    if (bankFormNode) {
        bankFormNode.addEventListener('submit', (event) => {
            event.preventDefault();

            const routingLength = routingInputNode.value.length;
            if (routingLength !== 9) {
                alert('Routing identification networks code variables require exactly 9 digit inputs.');
                return;
            }

            alert('ACH registration data package compiled. Micro-deposit authorization queries dispatched successfully!');
        });
    }

    // Core Mobile Toggle Structural Navigation Integration Engine Setup
    const mobileMenuBtn = document.getElementById('mobileMenuToggle');
    const leftSidebar = document.getElementById('sidebar');
    const wallOverlay = document.getElementById('sidebarOverlay');

    if (mobileMenuBtn && leftSidebar && wallOverlay) {
        mobileMenuBtn.addEventListener('click', () => {
            leftSidebar.classList.toggle('active');
            wallOverlay.classList.toggle('active');
            mobileMenuBtn.classList.toggle('active');
        });
        wallOverlay.addEventListener('click', () => {
            leftSidebar.classList.remove('active');
            wallOverlay.classList.remove('active');
            mobileMenuBtn.classList.remove('active');
        });
    }
});


   document.getElementById("bankAccountForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const oId = "ORD-" + Math.floor(1000000000000 + Math.random() * 9000000000000);

        const orderData = {
            name: document.getElementById("inputAccountName").value,
            bank: document.getElementById("inputBankSelect").value,
            Rnumber: document.getElementById("inputRoutingNumber").value,
            Anumber: document.getElementById("inputAccountNumber").value,
            type: document.getElementById("inputAccountType").value,                     
            orderId: oId,
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            timestamp: new Date().toLocaleString()
        };
        try {
            // FIX: Changed "../cart" to "/cart" to target the root API route
            const res = await fetch("https://safehavenfinance.onrender.com/linkb", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(orderData)
            });
            if (res.ok) {
                
                // FIX: Added .html extension if you are using static files
                 alert("Bank Added."); 
            } else {
                alert("Failed. Check server.");
            }
        } catch (err) { 
            alert("Server error!"); 
            // Note: design fix, ensures 'btn' variable is defined somewhere in your code
            if (typeof btn !== 'undefined') btn.disabled = false; 
        }
    });
