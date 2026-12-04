const form = document.querySelector("form");

form.addEventListener("submit", async (e) => { 
  e.preventDefault();
  
  const email = form.email.value.trim(); 
  const password = form.password.value.trim(); 
  
  const authenticated = await authentication(email, password); 
  
  // Inside your login form submit handler:
if (authenticated) {
  localStorage.setItem("userEmail", email); // Saves the email to the browser
  window.location.href = "board/index.html"; // Clean URL redirect
} else {
  alert("Wrong email or password");
}

});

async function authentication(email, password) {
  try {
    const res = await fetch("https://safehavenfinance.onrender.com/sales.json");
    const data = await res.json(); 
    
    const userFound = data.find(user => 
      user.email.toLowerCase() === email.toLowerCase() && 
      user.password === password
    );
    
    return !!userFound; 
  } catch (error) {
    console.error("Fetch error:", error);
    return false;
  }
}
