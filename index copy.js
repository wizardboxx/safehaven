const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const multer = require("multer");
const PORT = process.env.PORT || 3000;

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static("public")); // keeps your HTML/CSS/JS accessible
app.use(express.static(__dirname)); // this allows fetching sales.json directly
app.use('/', express.static(path.join(__dirname, 'cliffo')));

// JSON file paths
const cartFile = "./cart.json";
const SALES_FILE = "./sales.json";
const deliveryFile = "./delivery.json";

// --- FIXED SMART SALES OVERWRITE POST ENGINE ---
app.post("/sales", async (req, res) => {
  try {
    let sales = [];

    // 1. Read existing sales.json file safely
    if (fs.existsSync("sales.json")) {
      const fileData = await fs.promises.readFile("sales.json", "utf8");
      if (fileData.trim()) {
        sales = JSON.parse(fileData);
      }
    }

    const incomingUser = req.body;

    if (!incomingUser.email) {
      return res.status(400).json({ error: "Email is required to save records." });
    }

    // 2. Check if this user email already exists in the file array
    const existingUserIndex = sales.findIndex(
      (user) => user.email.toLowerCase() === incomingUser.email.toLowerCase()
    );

    if (existingUserIndex !== -1) {
      // 3. OVERWRITE EXISTING USER: Merge fields instead of adding a duplicate row
      sales[existingUserIndex] = {
        ...sales[existingUserIndex], // Keep old data (password, phone, country, etc.)
        Tamount: incomingUser.Tamount !== undefined ? incomingUser.Tamount : sales[existingUserIndex].Tamount,
        Tinvest: incomingUser.Tinvest !== undefined ? incomingUser.Tinvest : sales[existingUserIndex].Tinvest,
        Tintrest: incomingUser.Tintrest !== undefined ? incomingUser.Tintrest : sales[existingUserIndex].Tintrest
      };
      console.log(`Updated existing user metrics for: ${incomingUser.email}`);
    } else {
      // 4. ADD NEW USER: If email is not in the system yet, add it cleanly
      sales.push(incomingUser);
      console.log(`Created brand new user entry for: ${incomingUser.email}`);
    }

    // 5. Save the updated list clean back into sales.json
    await fs.promises.writeFile("sales.json", JSON.stringify(sales, null, 2));

    res.json({ success: true, message: "Sale recorded and values updated cleanly" });
  } catch (error) {
    console.error("Server database write failure loop error:", error);
    res.status(500).json({ error: "Failed to write or update your sales record sheet." });
  }
});

// --- FIXED: ONE CLEAN UNIFIED GET ROUTE FOR SALES ---
app.get("/sales", (req, res) => {
    try {
        const salesFile = path.join(__dirname, "sales.json");
        if (!fs.existsSync(salesFile)) return res.json([]);
        
        const rawData = fs.readFileSync(salesFile, "utf8");
        const datah = rawData.trim() ? JSON.parse(rawData) : [];
        res.json(datah);
    } catch (error) {
        res.status(500).json({ error: "Failed to load master sales records." });
    }
});

app.get("/cart/:orderId", (req, res)=> {
    const cartFile = path.join(__dirname, "cart.json")
    if (!fs.existsSync(cartFile)) return res.status(404).json({message: 'Cart Empty'});
    
    const cart = JSON.parse(fs.readFileSync(cartFile,"utf8"))
    const phona = cart.find( ph => ph.orderId === String(req.params.orderId))

    if(!phona){
        return res.status(404).json({message: 'Product Not Found'})
    }
    res.status(200).json(phona)
})

// Get all cart orders
app.get("/api/cart", (req, res) => {
    let cart = [];
    if (fs.existsSync(cartFile)) {
        const data = fs.readFileSync(cartFile, "utf8");
        if (data.trim()) cart = JSON.parse(data);
    }
    res.json(cart); 
});

// Get all payment orders
app.get("/api/pay/:orderId", (req, res) => {
    let cart = [];
    if (fs.existsSync(cartFile)) {
        const data = fs.readFileSync(cartFile, "utf8");
        if (data.trim()) cart = JSON.parse(data);
    }
    res.json(cart); 
});

// Mark order as paid → move to sales.json safely
app.post("/api/pay/:orderId", (req, res) => {
    const orderId = String(req.params.orderId);
    let cart = [];
    let sales = [];

    if (fs.existsSync(cartFile)) {
        const data = fs.readFileSync(cartFile, "utf8");
        if (data.trim()) cart = JSON.parse(data);
    }

    if (fs.existsSync(SALES_FILE)) {
        const data = fs.readFileSync(SALES_FILE, "utf8");
        if (data.trim()) sales = JSON.parse(data);
    }

    const index = cart.findIndex(item => String(item.orderId) === orderId);
    if (index === -1) return res.status(404).json({ message: "Order not found" });

    const paidOrder = cart.splice(index, 1)[0];
    sales.push(paidOrder);

    fs.writeFileSync(cartFile, JSON.stringify(cart, null, 2));
    fs.writeFileSync(SALES_FILE, JSON.stringify(sales, null, 2));

    res.json({ success: true, message: "Order paid and moved to sales" });
});

// --- SUB-FORMS PROCESSORS ---

app.get("/linkc", async (req, res) => {
    if(!fs.existsSync("linkc.json")) return res.json([]);
    const linkc = JSON.parse(await fs.promises.readFile("linkc.json", "utf8"));
    res.json(linkc);
});
app.post("/linkc", async (req, res)=>{
    let linkc = [];
    if (fs.existsSync("linkc.json")){
        linkc = JSON.parse(await fs.promises.readFile("linkc.json", "utf8"));
    }
    linkc.push(req.body);
    await fs.promises.writeFile("linkc.json", JSON.stringify(linkc,null,2));
    res.send("Contact");
});

app.get("/linkb", async (req, res) => {
    if(!fs.existsSync("linkb.json")) return res.json([]);
    const linkb = JSON.parse(await fs.promises.readFile("linkb.json", "utf8"));
    res.json(linkb);
});
app.post("/linkb", async (req, res)=>{
    let linkb = [];
    if (fs.existsSync("linkb.json")){
        linkb = JSON.parse(await fs.promises.readFile("linkb.json", "utf8"));
    }
    linkb.push(req.body);
    await fs.promises.writeFile("linkb.json", JSON.stringify(linkb,null,2));
    res.send("Contact");
});

app.get("/cart", async (req, res) => {
    if(!fs.existsSync("cart.json")) return res.json([]);
    const cart = JSON.parse(await fs.promises.readFile("cart.json", "utf8"));
    res.json(cart);
});
app.post("/cart", async (req, res)=>{
    let cart = [];
    if (fs.existsSync("cart.json")){
        cart = JSON.parse(await fs.promises.readFile("cart.json", "utf8"));
    }
    cart.push(req.body);
    await fs.promises.writeFile("cart.json", JSON.stringify(cart,null,2));
    res.send("Contact");
});

app.post("/save", async (req, res)=>{
    let tata = [];
    if (fs.existsSync("tata.json")){
        tata = JSON.parse(await fs.promises.readFile("tata.json", "utf8"));
    }
    tata.push(req.body);
    await fs.promises.writeFile("tata.json", JSON.stringify(tata,null,2));
    res.send("Contact");
});

app.get("/tata", async (req, res) => {
    if(!fs.existsSync("tata.json")) return res.json([]);
    const tata = JSON.parse(await fs.promises.readFile("tata.json", "utf8"));
    res.json(tata);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
