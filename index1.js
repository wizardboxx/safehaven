const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const multer = require("multer");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static("public")); // HTML/CSS/JS
app.use(express.static(__dirname)); // fetch JSONs directly
app.use("/cliffo", express.static("cliffo"));

// Multer setup for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "cliffo/assets/images");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "_" + file.originalname);
  }
});
const upload = multer({ storage });

// JSON paths
const CART_FILE = "./cart.json";
const SALES_FILE = "./sales.json";
const CUSTOMERS_FILE = "./customers.json";

// ------------------ ROUTES ------------------ //

// ---- PAYMENT SUCCESS → SALES + CUSTOMERS ----
app.post("/payment-success", (req, res) => {
  const { name, email, phone, address, amount } = req.body;

  // ---- COMPUTE FEES ----
  const deliveryFee = 2000; // example fixed delivery
  const vat = amount * 0.075; // 7.5% VAT
  const total = Number(amount) + deliveryFee + vat;

  // ---- SALES ----
  let sales = fs.existsSync(SALES_FILE) ? JSON.parse(fs.readFileSync(SALES_FILE, "utf8")) : [];
  const order = {
    orderId: "ORD-" + Date.now(),
    name,
    email,
    phone,
    address,
    amount: Number(amount),
    deliveryFee,
    vat,
    total,
    date: new Date().toLocaleDateString()
  };
  sales.unshift(order); // newest on top
  fs.writeFileSync(SALES_FILE, JSON.stringify(sales, null, 2));

  // ---- CUSTOMERS ----
  let customers = fs.existsSync(CUSTOMERS_FILE) ? JSON.parse(fs.readFileSync(CUSTOMERS_FILE, "utf8")) : [];
  const nextId = customers.length === 0
    ? "#00101"
    : `#${String(parseInt(customers[0]?.clientId.replace("#", "") || "0") + 1).padStart(5, "0")}`;
  const customer = { clientId: nextId, name, email, phone, address };
  customers.unshift(customer); // newest on top
  fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify(customers, null, 2));

  // ---- REDIRECT FRONTEND ----
  res.redirect("/success.html"); // your checkout-success page
});

// ---- GET ALL CUSTOMERS ----
app.get("/customers", async (req, res) => {
  if (!fs.existsSync(CUSTOMERS_FILE)) return res.json([]);
  const customers = JSON.parse(await fs.promises.readFile(CUSTOMERS_FILE, "utf8"));
  res.json(customers);
});

// ---- CART ----
app.get("/api/cart", (req, res) => {
  let cart = [];
  if (fs.existsSync(CART_FILE)) {
    const data = fs.readFileSync(CART_FILE, "utf8");
    if (data) cart = JSON.parse(data);
  }
  res.json(cart.reverse());
});

app.post("/cart", async (req, res) => {
  let cart = [];
  if (fs.existsSync(CART_FILE)) {
    cart = JSON.parse(await fs.promises.readFile(CART_FILE, "utf8"));
  }
  cart.push(req.body);
  await fs.promises.writeFile(CART_FILE, JSON.stringify(cart, null, 2));
  res.json({ success: true });
});

// ---- MARK AS PAID ----
app.post("/api/pay/:id", (req, res) => {
  const id = String(req.params.id);
  let cart = fs.existsSync(CART_FILE) ? JSON.parse(fs.readFileSync(CART_FILE, "utf8")) : [];
  let sales = fs.existsSync(SALES_FILE) ? JSON.parse(fs.readFileSync(SALES_FILE, "utf8")) : [];

  const index = cart.findIndex(item => String(item.time) === id);
  if (index === -1) return res.status(404).json({ message: "Order not found" });

  const paidOrder = cart.splice(index, 1)[0];
  sales.push(paidOrder);

  fs.writeFileSync(CART_FILE, JSON.stringify(cart, null, 2));
  fs.writeFileSync(SALES_FILE, JSON.stringify(sales, null, 2));

  res.json({ success: true, message: "Order paid and moved to sales" });
});

// ---- GET SALES ----
app.get("/sales", (req, res) => {
  res.sendFile(path.join(__dirname, "sales.json"));
});

// ---- STATIC JSON ROUTES (computer, electronics, etc.) ----
const categories = ["computer","accessories","electronics","buildingmat","chandelier","electrical","appliance","phone"];
categories.forEach(cat => {
  app.get(`/cliffo/${cat}`, (req, res) => {
    const file = path.join(__dirname, `${cat}.json`);
    const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
    res.json(data);
  });

  app.get(`/cliffo/${cat}/:id`, (req, res) => {
    const file = path.join(__dirname, `${cat}.json`);
    const items = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
    const item = items.find(i => i.id === Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Product Not Found" });
    res.json(item);
  });

  app.put(`/cliffo/${cat}/:id`, upload.single("image"), (req, res) => {
    const file = path.join(__dirname, `${cat}.json`);
    const items = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
    const index = items.findIndex(i => i.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ message: "Not found" });

    const oldProduct = items[index];
    const allowedFields = ["pName","pModel","pBrand","about","prize","rView","desc","desc2"];
    const updates = {};
    allowedFields.forEach(f => {
      if (req.body[f] && req.body[f] !== "") updates[f] = f === "prize" ? Number(req.body[f]) : req.body[f];
    });

    if (req.file) {
      if (oldProduct.imageUrl) {
        const oldPath = path.join(__dirname, oldProduct.imageUrl);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      updates.imageUrl = `assets/images/${req.file.filename}`;
    }

    items[index] = { ...oldProduct, ...updates };
    fs.writeFileSync(file, JSON.stringify(items, null, 2));
    res.json({ message: "UPDATED SUCCESSFULLY" });
  });
});

// ---- DELIVERY ----
const DELIVERY_FILE = "./delivery.json";
app.get("/delivery", async (req, res) => {
  if (!fs.existsSync(DELIVERY_FILE)) return res.json([]);
  const delivery = JSON.parse(await fs.promises.readFile(DELIVERY_FILE, "utf8"));
  res.json(delivery);
});

app.put("/delivery", (req, res) => {
  let delivery = fs.existsSync(DELIVERY_FILE) ? JSON.parse(fs.readFileSync(DELIVERY_FILE, "utf8")) : [];
  delivery[0] = { ...delivery[0], ...req.body };
  fs.writeFileSync(DELIVERY_FILE, JSON.stringify(delivery, null, 2));
  res.json({ message: "UPDATED SUCCESSFULLY" });
});

// ---- BG ----
const BG_FILE = "./bg.json";
app.get("/bg", (req, res) => {
  const data = fs.existsSync(BG_FILE) ? JSON.parse(fs.readFileSync(BG_FILE, "utf8")) : { image: "good.svg" };
  res.json(data);
});
app.post("/admin/set-bg", (req, res) => {
  fs.writeFileSync(BG_FILE, JSON.stringify({ image: req.body.image }));
  res.send("ok");
});

// ---- SERVER ----
app.listen(3000, () => console.log("Server running on port 3000"));
