// board/auth-check.js

async function checkSessionAndLoadProfile() {
  // 1. Grab email from browser storage
  const savedEmail = localStorage.getItem("userEmail");

  // 2. Kick out user if not logged in
  if (!savedEmail || !savedEmail.includes('@')) {
    alert("Access Denied: Invalid Session Framework Parameters");
    window.location.href = "../index.html"; 
    return null;
  }

  // 3. Fetch data matching the saved email
  try {
    const res = await fetch("https://broker-nylv.onrender.com/sales.json");
    const allUsers = await res.json();
    const userData = allUsers.find(user => user.email.toLowerCase() === savedEmail.toLowerCase());

    if (userData) {
      console.log("Session Verified for:", userData.email);
      
      // Inject standard elements safely if they exist on the current page
      const welcomeNode = document.getElementById("welcome-name");
      const welcome = document.getElementById("welcome");
      const comeNode = document.getElementById("come");
      const phoneNode = document.getElementById("Tamount");
      const honeNode = document.getElementById("Tintrest");
      const oneNode = document.getElementById("Tinvest");
      const imail = document.getElementById("imail");
      const addressNode = document.getElementById("user-address");
      const orderNode = document.getElementById("user-order");
      const phinputNode = document.getElementById("phinput");
      const pmail = document.getElementById("pmail");
      const ucome = document.getElementById("ucome");
      const ustate = document.getElementById("ustate");

      if (welcome) welcome.textContent = `Welcome, ${userData.name}`;
      if (welcomeNode) welcomeNode.textContent = ` ${userData.name}`;
      if (comeNode) comeNode.textContent = ` ${userData.name}`;
      if (phoneNode) phoneNode.textContent = userData.Tamount;
      if (honeNode) honeNode.textContent = userData.Tintrest;
      if (oneNode) oneNode.textContent = userData.Tinvest;
      if (ucome) ucome.textContent = userData.username;
      if (imail) imail.textContent = userData.email;
      if (addressNode) addressNode.value = userData.address;
      if (orderNode) orderNode.textContent = userData.orderId;
      if (phinputNode) phinputNode.value = userData.phone;
      if (pmail) pmail.value = userData.email;
      if (ucome) ucome.value = userData.username;
      if (ustate) ustate.value = userData.country;

      return userData; // Returns the full user profile data object for other pages to use
    } else {
      alert("Session expired. Please log in again.");
      window.location.href = "../index.html";
    }
  } catch (error) {
    console.error("Session verification error:", error);
  }
  return null;
}

// Global logout function available on all sub-pages
function logoutUser() {
  localStorage.removeItem("userEmail");
  window.location.href = "../index.html";
}
