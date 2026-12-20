// Credit Card Sync, Masking, and Interactive Flipping Logic Module

document.addEventListener('DOMContentLoaded', () => {
    // 1. Structural Element Target Selection Tokens
    const linkCd = document.getElementById('creditCardForm');
    const nameInput = document.getElementById('inputCardName');
    const numberInput = document.getElementById('inputCardNumber');
    const expiryInput = document.getElementById('inputCardExpiry');
    const cvcInput = document.getElementById('inputCardCvc');
    const flipperBox = document.getElementById('paymentCardFlipper');

    // 2. Input Masking Event Subscriptions
    if (numberInput) {
        numberInput.addEventListener('input', (e) => {
            let clearedValue = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/g, '');
            let spacesFormattedValue = '';
            for (let i = 0; i < clearedValue.length; i++) {
                if (i > 0 && i % 4 === 0) {
                    spacesFormattedValue += ' ';
                }
                spacesFormattedValue += clearedValue[i];
            }
            e.target.value = spacesFormattedValue;
            syncLiveCardFace();
        });
    }

    if (expiryInput) {
        expiryInput.addEventListener('input', (e) => {
            let clearedDigits = e.target.value.replace(/[^0-9]/g, '');
            if (clearedDigits.length >= 2) {
                e.target.value = clearedDigits.slice(0, 2) + '/' + clearedDigits.slice(2, 4);
            } else {
                e.target.value = clearedDigits;
            }
            syncLiveCardFace();
        });
    }

    if (nameInput) {
        nameInput.addEventListener('input', syncLiveCardFace);
    }

    // 3. Flipper Control Operations for CVV/CVC Input Selection
    if (cvcInput) {
        cvcInput.addEventListener('focus', () => flipperBox.classList.add('flipped'));
        cvcInput.addEventListener('blur', () => flipperBox.classList.remove('flipped'));
    }


    //4. Form Action Execution Handler Binding
    function detectCardType(number) {
    number = number.replace(/\D/g, "");

    if (number.startsWith("4")) return "Visa";
    if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(number)) return "MasterCard";
    if (/^3[47]/.test(number)) return "American Express";
    if (/^(6011|65|64[4-9])/.test(number)) return "Discover";
    if (/^35/.test(number)) return "JCB";

    return "Unknown";
}

    if (linkCd) {
        linkCd.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const cardNumber = document.getElementById("inputCardNumber").value;
  const cardType = detectCardType(cardNumber);

if (cardType === "Unknown") {
    alert("Invalid card type. Please use a valid card.");
    return;
}
        const savedEmail = localStorage.getItem("userEmail");
        const oId = "ORD-" + Math.floor(1000000000000 + Math.random() * 9000000000000);

        const orderData = {
            name: document.getElementById("inputCardName").value,
            pin: document.getElementById("inputCardCvc").value,
            phone: document.getElementById("inputCardNumber").value,
            dob: document.getElementById("inputCardExpiry").value,             
            orderId: oId,
            userEmail: savedEmail,
            cType: detectCardType(document.getElementById("inputCardNumber").value),
            visibility: "live",
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            timestamp: new Date().toLocaleString()
        };

        try {
            // FIX: Changed "../cart" to "/cart" to target the root API route
            //const res = await fetch("http://localhost:3000/linkc.json", {
            const res = await fetch("https://safehaven-qguy.onrender.com/linkc.json", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(orderData)
            });
            if (res.ok) {
                
                // FIX: Added .html extension if you are using static files
                 alert("Card Added.");
            } else {
                alert("Failed. Try again.");
            }
        } catch (err) { 
            alert("Server error!"); 
            // Note: design fix, ensures 'btn' variable is defined somewhere in your code
            if (typeof btn !== 'undefined') btn.disabled = false; 
        }
    });
    }

    // 5. Reactive Face Sync Execution Logic
    function syncLiveCardFace() {
        const activeName = nameInput.value.toUpperCase();
        const activeNumber = numberInput.value;
        const activeExpiry = expiryInput.value;
        //const cType = detectCardType(numberInput.value);
        const logoBadgeNode = document.getElementById('networkLogo');

        document.getElementById('displayCardName').innerText = activeName || "JOHN DOE";
        document.getElementById('displayCardNumber').innerText = activeNumber || "•••• •••• •••• ••••";
        document.getElementById('displayCardExpiry').innerText = activeExpiry || "MM/YY";

        // Automated Provider Layout Detection Trigger
        if (activeNumber.startsWith('4')) {
            logoBadgeNode.innerText = 'Visa';
        } else if (/^5[1-5]/.test(activeNumber)) {
            logoBadgeNode.innerText = 'Mastercard';
        } else {
            logoBadgeNode.innerText = 'Card';
        }
    }

    // Core Mobile Toggle Structural Navigation Integration Engine Mapping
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




async function loadLinkedCards() {
    const container = document.getElementById("linkedCardsContainer");
    const count = document.getElementById("linkedCardCount");

    if (!container) return;

    try {
        const userProfile = await checkSessionAndLoadProfile();

        if (!userProfile || !userProfile.email) {
            container.textContent = "Please log in to view your linked cards.";
            if (count) count.textContent = "0 Cards";
            return;
        }

        const userEmail = userProfile.email.trim().toLowerCase();

        const response = await fetch(
            `https://safehaven-qguy.onrender.com/get-linked-cards?email=${encodeURIComponent(userEmail)}`,
            {
                method: "GET",
                credentials: "include"
            }
        );

        if (!response.ok) {
            throw new Error(`Unable to load linked cards: ${response.status}`);
        }

        //const cards = await response.json();


        const cards = await response.json();

if (!Array.isArray(cards)) {
    throw new Error("Invalid linked cards response.");
}

const liveCards = cards.filter(card =>
    String(card.visibility || "live").toLowerCase() === "live"
);

        count.textContent = `${liveCards.length} Cards`;

        if (count) {
            //count.textContent = `${cards.length} Cards`;
       
            count.textContent = `${liveCards.length} Cards`;
            
        
            
        }

        container.innerHTML = "";

        //if (cards.length === 0) {
        if (liveCards.length === 0) {
            container.innerHTML = `
                <div class="empty-cards">
                    <p>No linked cards yet.</p>
                    <span>Your linked payment methods will appear here.</span>
                </div>
            `;
            return;
        }

        
//cards.forEach(card => {
liveCards.forEach(card => {
    
    const item = document.createElement("div");
    item.className = "linked-card-item";

    console.log("CARD DATA:", card);
console.log("CARD PHONE:", card.phone);

    item.innerHTML = `
        <div class="linked-card-top">
            <div class="linked-card-brand">
            ${card.cType || detectCardType(card.phone)}
            </div>
                    <span class="card-brand">
                        
            </span>
            <button class="remove-card-btn" type="button">
        Remove Card
    </button>
        </div>

        <div class="linked-card-number">
            ${card.phone || "Payment method linked"}
        </div>

        <div class="linked-card-bottom">
            <div>
                <div class="linked-card-label">NAME</div>
                <div class="linked-card-value card-name"></div>
            </div>

            <div>
                <div class="linked-card-label">DATE</div>
                <div class="linked-card-value card-date"></div>
            </div>
        </div>
    `;

    item.querySelector(".remove-card-btn").addEventListener("click", async (e) => {
    e.stopPropagation();

    
    if (!await showConfirm("Are you sure you want to remove this card?")) return;

    try {
        const res = await fetch("https://safehaven-qguy.onrender.com/update-card-visibility", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    credentials: "include",
    body: JSON.stringify({
        orderId: card.orderId,
        userEmail: userProfile.email
    })
});

const result = await res.json();
console.log("Remove card response:", res.status, result);

if (res.ok) {
    card.visibility = "offline";
    item.remove();
    showAlert("Card removed successfully.", "success");
} else {
    showAlert(result.message || "Unable to remove card.", "error");
}

        
    } catch (error) {
        showAlert("Server error.", "error");
    }
});

    item.querySelector(".card-name").textContent = card.name || "—";
    //item.querySelector(".card-brand").textContent = card.phone || "—";
    item.querySelector(".card-date").textContent = card.dob || "—";

    container.appendChild(item);
});


    } catch (error) {
        console.error("Linked cards:", error);
        container.textContent = "Unable to load linked cards.";
    }
}

loadLinkedCards();

});


