const express = require ("express");
const fs = require ("fs");
const path = require("path");
const cors = require("cors")


const app = express();

app.set('view engine','ejs')

app.use(cors({
    origin: ['http://localhost:5500', 'http://127.0.0.1:5500']
}))


app.use(express.json());
app.use('/public',express.static("public"));
app.use('/cliffo',express.static("cliffo"));

app.use(express.urlencoded({extended:true}))


app.get("/cliffo/computer",  (req, res)=> {
    const computerFile = path.join(__dirname, "computer.json")
    const datah = JSON.parse(fs.readFileSync(computerFile, "utf8"))
    res.json(datah)
})
app.get("/cliffo/computer/:id",  (req, res)=> {
    const computerFile = path.join(__dirname, "computer.json")
    const phone = JSON.parse(fs.readFileSync(computerFile,"utf8"))

    const phona = phone.find( ph => ph.id === Number(req.params.id))

    if(!phona){
        return res.status(404).json({message: 'Product Not Found'})
    }
    res.status(200).json(phona)
})
app.put("/cliffo/computer/:id",  (req, res)=> {
    const computerFile = path.join(__dirname, "computer.json")
    const newPhone = req.body;

    const phone = JSON.parse(fs.readFileSync(computerFile, "utf-8"));

    const index = phone.findIndex(ph => ph.id === Number(req.params.id))
    if(index === -1){
        return res.status(404).json({message: "not found"})
    }
    phone[index] = {...phone[index], ...newPhone}

    fs.writeFileSync(computerFile, JSON.stringify(phone,null,2))
    res.json({message:"SUCCESSFULL"})
})



app.get("/cliffo/accessories",  (req, res)=> {
    const accessoriesFile = path.join(__dirname, "accessories.json")
    const datah = JSON.parse(fs.readFileSync(accessoriesFile, "utf8"))
    res.json(datah)
})
app.get("/cliffo/accessories/:id",  (req, res)=> {
    const accessoriesFile = path.join(__dirname, "accessories.json")
    const phone = JSON.parse(fs.readFileSync(accessoriesFile,"utf8"))

    const phona = phone.find( ph => ph.id === Number(req.params.id))

    if(!phona){
        return res.status(404).json({message: 'Product Not Found'})
    }
    res.status(200).json(phona)
})
app.put("/cliffo/accessories/:id",  (req, res)=> {
    const accessoriesFile = path.join(__dirname, "accessories.json")
    const newPhone = req.body;

    const phone = JSON.parse(fs.readFileSync(accessoriesFile, "utf-8"));

    const index = phone.findIndex(ph => ph.id === Number(req.params.id))
    if(index === -1){
        return res.status(404).json({message: "not found"})
    }
    phone[index] = {...phone[index], ...newPhone}

    fs.writeFileSync(accessoriesFile, JSON.stringify(phone,null,2))
    res.json({message:"SUCCESSFULL"})
})



app.get("/cliffo/electronics",  (req, res)=> {
    const electronicsFile = path.join(__dirname, "electronics.json")
    const datah = JSON.parse(fs.readFileSync(electronicsFile, "utf8"))
    res.json(datah)
})
app.get("/cliffo/electronics/:id",  (req, res)=> {
    const electronicsFile = path.join(__dirname, "electronics.json")
    const phone = JSON.parse(fs.readFileSync(electronicsFile,"utf8"))

    const phona = phone.find( ph => ph.id === Number(req.params.id))

    if(!phona){
        return res.status(404).json({message: 'Product Not Found'})
    }
    res.status(200).json(phona)
})
app.put("/cliffo/electronics/:id",  (req, res)=> {
    const electronicsFile = path.join(__dirname, "electronics.json")
    const newPhone = req.body;

    const phone = JSON.parse(fs.readFileSync(electronicsFile, "utf-8"));

    const index = phone.findIndex(ph => ph.id === Number(req.params.id))
    if(index === -1){
        return res.status(404).json({message: "not found"})
    }
    phone[index] = {...phone[index], ...newPhone}

    fs.writeFileSync(electronicsFile, JSON.stringify(phone,null,2))
    res.json({message:"SUCCESSFULL"})
})



app.get("/cliffo/buildingmat",  (req, res)=> {
    const buildingmatFile = path.join(__dirname, "buildingmat.json")
    const datah = JSON.parse(fs.readFileSync(buildingmatFile, "utf8"))
    res.json(datah)
})
app.get("/cliffo/buildingmat/:id",  (req, res)=> {
    const buildingmatFile = path.join(__dirname, "buildingmat.json")
    const phone = JSON.parse(fs.readFileSync(buildingmatFile,"utf8"))

    const phona = phone.find( ph => ph.id === Number(req.params.id))

    if(!phona){
        return res.status(404).json({message: 'Product Not Found'})
    }
    res.status(200).json(phona)
})
app.put("/cliffo/buildingmat/:id",  (req, res)=> {
    const buildingmatFile = path.join(__dirname, "buildingmat.json")
    const newPhone = req.body;

    const phone = JSON.parse(fs.readFileSync(buildingmatFile, "utf-8"));

    const index = phone.findIndex(ph => ph.id === Number(req.params.id))
    if(index === -1){
        return res.status(404).json({message: "not found"})
    }
    phone[index] = {...phone[index], ...newPhone}

    fs.writeFileSync(buildingmatFile, JSON.stringify(phone,null,2))
    res.json({message:"SUCCESSFULL"})
})



app.get("/cliffo/chandelier",  (req, res)=> {
    const chandelierFile = path.join(__dirname, "chandelier.json")
    const datah = JSON.parse(fs.readFileSync(chandelierFile, "utf8"))
    res.json(datah)
})
app.get("/cliffo/chandelier/:id",  (req, res)=> {
    const chandelierFile = path.join(__dirname, "chandelier.json")
    const phone = JSON.parse(fs.readFileSync(chandelierFile,"utf8"))

    const phona = phone.find( ph => ph.id === Number(req.params.id))

    if(!phona){
        return res.status(404).json({message: 'Product Not Found'})
    }
    res.status(200).json(phona)
})
app.put("/cliffo/chandelier/:id",  (req, res)=> {
    const chandelierFile = path.join(__dirname, "chandelier.json")
    const newPhone = req.body;

    const phone = JSON.parse(fs.readFileSync(chandelierFile, "utf-8"));

    const index = phone.findIndex(ph => ph.id === Number(req.params.id))
    if(index === -1){
        return res.status(404).json({message: "not found"})
    }
    phone[index] = {...phone[index], ...newPhone}

    fs.writeFileSync(chandelierFile, JSON.stringify(phone,null,2))
    res.json({message:"SUCCESSFULL"})
})



app.get("/cliffo/electrical",  (req, res)=> {
    const electricalFile = path.join(__dirname, "electrical.json")
    const datah = JSON.parse(fs.readFileSync(electricalFile, "utf8"))
    res.json(datah)
})
app.get("/cliffo/electrical/:id",  (req, res)=> {
    const electricalFile = path.join(__dirname, "electrical.json")
    const phone = JSON.parse(fs.readFileSync(electricalFile,"utf8"))

    const phona = phone.find( ph => ph.id === Number(req.params.id))

    if(!phona){
        return res.status(404).json({message: 'Product Not Found'})
    }
    res.status(200).json(phona)
})
app.put("/cliffo/electrical/:id",  (req, res)=> {
    const electricalFile = path.join(__dirname, "electrical.json")
    const newPhone = req.body;

    const phone = JSON.parse(fs.readFileSync(electricalFile, "utf-8"));

    const index = phone.findIndex(ph => ph.id === Number(req.params.id))
    if(index === -1){
        return res.status(404).json({message: "not found"})
    }
    phone[index] = {...phone[index], ...newPhone}

    fs.writeFileSync(electricalFile, JSON.stringify(phone,null,2))
    res.json({message:"SUCCESSFULL"})
})



app.get("/cliffo/appliance",  (req, res)=> {
    const applianceFile = path.join(__dirname, "appliance.json")
    const datah = JSON.parse(fs.readFileSync(applianceFile, "utf8"))
    res.json(datah)
})
app.get("/cliffo/appliance/:id",  (req, res)=> {
    const applianceFile = path.join(__dirname, "appliance.json")
    const phone = JSON.parse(fs.readFileSync(applianceFile,"utf8"))

    const phona = phone.find( ph => ph.id === Number(req.params.id))

    if(!phona){
        return res.status(404).json({message: 'Product Not Found'})
    }
    res.status(200).json(phona)
})

app.put("/cliffo/appliance/:id",  (req, res)=> {
    const applianceFile = path.join(__dirname, "appliance.json")
    const newPhone = req.body;

    const phone = JSON.parse(fs.readFileSync(applianceFile, "utf-8"));

    const index = phone.findIndex(ph => ph.id === Number(req.params.id))
    if(index === -1){
        return res.status(404).json({message: "not found"})
    }
    phone[index] = {...phone[index], ...newPhone}

    fs.writeFileSync(applianceFile, JSON.stringify(phone,null,2))
    res.json({message:"SUCCESSFULL"})
})



app.get("/cliffo/phone",  (req, res)=> {
    const phoneFile = path.join(__dirname, "phone.json")
    const datah = JSON.parse(fs.readFileSync(phoneFile, "utf8"))
    res.json(datah)
})

app.get("/cliffo/phone/:id",  (req, res)=> {
    const phoneFile = path.join(__dirname, "phone.json")
    const phone = JSON.parse(fs.readFileSync(phoneFile,"utf8"))

    const phona = phone.find( ph => ph.id === Number(req.params.id))

    if(!phona){
        return res.status(404).json({message: 'Product Not Found'})
    }
    res.status(200).json(phona)
})

app.put("/cliffo/phone/:id", (req, res) => {
    const phoneFile = path.join(__dirname, "phone.json");
    const newPhone = req.body;

    const phone = JSON.parse(fs.readFileSync(phoneFile, "utf-8"));

    const index = phone.findIndex(ph => ph.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ message: "Not found" });

    // Allowed fields to update
    const allowedFields = ["pName", "pBrand", "about", "prize", "pModel", "rView", "desc", "desc2"];
    const updates = {};

    allowedFields.forEach(field => {
        if (newPhone[field] !== undefined && newPhone[field] !== "") {
            updates[field] = field === "prize" ? Number(newPhone[field]) : newPhone[field];
        }
    });

    // Merge only non-empty fields
    phone[index] = { ...phone[index], ...updates };

    fs.writeFileSync(phoneFile, JSON.stringify(phone, null, 2));
    return res.json({ message: "SUCCESSFULL" });
});

   



app.get("/rata", async (req, res) => {
    if(!fs.existsSync("rata.json")) return res.json([]);
    const rata = JSON.parse(await
        fs.promises.readFile("rata.json", "utf8"))
        res.json(rata);
})

app.get("/tata", async (req, res) => {
    if(!fs.existsSync("tata.json")) return res.json([]);
    const tata = JSON.parse(await
        fs.promises.readFile("tata.json", "utf8"));
        res.json(tata);
});
app.get("/cart", async (req, res) => {
    if(!fs.existsSync("cart.json")) return res.json([]);
    const cart = JSON.parse(await
        fs.promises.readFile("cart.json", "utf8"));
        res.json(cart);
});
app.post("/cart", async (req, res)=>{
    let cart = [];

    if (fs.existsSync("cart.json")){
        cart = JSON.parse(await
    fs.promises.readFile("cart.json", "utf8"));
    }
    cart.push(req.body);
    await fs.promises.writeFile("cart.json",
    JSON.stringify(cart,null,2));
        res.send("Contact");
});
app.post("/save", async (req, res)=>{
    let tata = [];

    if (fs.existsSync("tata.json")){
        tata = JSON.parse(await
  fs.promises.readFile("tata.json", "utf8"));
    }
    tata.push(req.body);
    await fs.promises.writeFile("tata.json",
JSON.stringify(tata,null,2));
        res.send("Contact");
});

app.get("/tata", async (req, res) => {
    if(!fs.existsSync("tata.json")) return res.json([]);
    const tata = JSON.parse(await
        fs.promises.readFile("tata.json", "utf8"));
        res.json(tata);
});

app.get("/bg", (req, res) => {
    const bgFile = path.join(__dirname, "bg.json")
    if(!fs.existsSync(bgFile)) {
        return res.json({ image: "good.svg"})
    }
    const data = JSON.parse(fs.readFileSync(bgFile));
    res.json(data);
});

app.post("/admin/set-bg", (req, res) => {
    const bgFile = path.join(__dirname, "bg.json")
    fs.writeFileSync(bgFile, JSON.stringify({ image: req.body.image }));
    res.send("ok");
});




app.listen(3000, () => console.log("Server is running on port 3000"));
