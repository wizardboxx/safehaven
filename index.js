const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const crypto = require("crypto");
const multer = require("multer");
const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
    origin: [
        "https://safehavensecured.netlify.app",
        "https://safehavenbroker.netlify.app",
        "https://safehavenstocks.netlify.app"
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.static("public"));
app.use(express.static(__dirname));
app.use('/', express.static(path.join(__dirname, 'safe')));

// JSON file paths
const cartFile = "./cart.json";
const SALES_FILE = "./sales.json";
const deliveryFile = "./delivery.json";

// Shared stock catalogue used by the Markets and Investment pages.
const STOCK_CATALOGUE = [
  { ticker: "AAPL", name: "Apple Inc.", sector: "Technology", exchange: "NASDAQ" },
  { ticker: "NVDA", name: "NVIDIA Corporation", sector: "Semiconductors", exchange: "NASDAQ" },
  { ticker: "MSFT", name: "Microsoft Corporation", sector: "Technology", exchange: "NASDAQ" },
  { ticker: "TSLA", name: "Tesla, Inc.", sector: "Automotive & EV", exchange: "NASDAQ" },
  { ticker: "JPM", name: "JPMorgan Chase & Co.", sector: "Financials", exchange: "NYSE" },
  { ticker: "NFLX", name: "Netflix Inc.", sector: "Communication Services", exchange: "NASDAQ" },
  { ticker: "SPOT", name: "Spotify Technology", sector: "Communication Services", exchange: "NYSE" },
  { ticker: "META", name: "Meta Platforms", sector: "Technology", exchange: "NASDAQ" },
  { ticker: "AMZN", name: "Amazon.com Inc.", sector: "Consumer Discretionary", exchange: "NASDAQ" },
  { ticker: "GOOGL", name: "Alphabet Inc.", sector: "Communication Services", exchange: "NASDAQ" },
  { ticker: "KO", name: "Coca-Cola Co.", sector: "Consumer Staples", exchange: "NYSE" },
  { ticker: "INTC", name: "Intel Corporation", sector: "Semiconductors", exchange: "NASDAQ" },
  { ticker: "MCD", name: "McDonald's Corp.", sector: "Consumer Discretionary", exchange: "NYSE" },
  { ticker: "GME", name: "GameStop Corp.", sector: "Consumer Discretionary", exchange: "NYSE" },
  { ticker: "AMD", name: "Advanced Micro Devices", sector: "Semiconductors", exchange: "NASDAQ" },
  { ticker: "ORCL", name: "Oracle Corporation", sector: "Technology", exchange: "NYSE" },
  { ticker: "AVGO", name: "Broadcom Inc.", sector: "Semiconductors", exchange: "NASDAQ" },
  { ticker: "CRM", name: "Salesforce Inc.", sector: "Technology", exchange: "NYSE" },
  { ticker: "COST", name: "Costco Wholesale", sector: "Consumer Staples", exchange: "NASDAQ" },
  { ticker: "WMT", name: "Walmart Inc.", sector: "Consumer Staples", exchange: "NYSE" },
  { ticker: "DIS", name: "Walt Disney Co.", sector: "Communication Services", exchange: "NYSE" },
  { ticker: "PFE", name: "Pfizer Inc.", sector: "Healthcare", exchange: "NYSE" },
  { ticker: "BAC", name: "Bank of America", sector: "Financials", exchange: "NYSE" },
  { ticker: "UBER", name: "Uber Technologies", sector: "Technology", exchange: "NYSE" }
];

const STOCK_BY_TICKER = new Map(STOCK_CATALOGUE.map(stock => [stock.ticker, stock]));
const STOCK_QUOTE_CACHE_MS = 60 * 1000;

let stockQuoteCache = null;
let stockQuoteRefreshPromise = null;
let salesWriteQueue = Promise.resolve();

function parseLedgerAmount(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : NaN;
  }

  const normalized = String(value ?? "").replace(/[$,\s]/g, "");

  if (!normalized || !/^-?\d+(\.\d+)?$/.test(normalized)) {
    return NaN;
  }

  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : NaN;
}

function formatLedgerAmount(value) {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;

  return Number.isInteger(rounded)
    ? rounded.toLocaleString("en-US", { maximumFractionDigits: 0 })
    : rounded.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
}

function publicUserRecord(user) {
  const safe = { ...user };
  delete safe.password;
  return safe;
}

async function readSalesRecords() {
  const file = path.join(__dirname, "sales.json");

  if (!fs.existsSync(file)) return [];

  const raw = await fs.promises.readFile(file, "utf8");

  if (!raw.trim()) return [];

  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new Error("sales.json must contain a JSON array.");
  }

  return parsed;
}

async function writeSalesRecordsAtomically(records) {
  const file = path.join(__dirname, "sales.json");
  const tempFile = `${file}.investment-tmp`;

  await fs.promises.writeFile(
    tempFile,
    JSON.stringify(records, null, 2),
    "utf8"
  );

  await fs.promises.rename(tempFile, file);
}

function withSalesWriteLock(work) {
  const operation = salesWriteQueue.then(work, work);
  salesWriteQueue = operation.catch(() => {});
  return operation;
}

// Yahoo Finance reference quotes.
// Prices may be delayed and are not guaranteed to be real-time.
async function loadYahooQuotes(forceRefresh = false) {
  if (
    !forceRefresh &&
    stockQuoteCache &&
    Date.now() - stockQuoteCache.fetchedAt < STOCK_QUOTE_CACHE_MS
  ) {
    return {
      ...stockQuoteCache.payload,
      cached: true,
      stale: false
    };
  }

  if (stockQuoteRefreshPromise) {
    return stockQuoteRefreshPromise;
  }

  stockQuoteRefreshPromise = (async () => {
    try {
      const quoteResults = await Promise.all(
        STOCK_CATALOGUE.map(async stock => {
          try {
            const url = new URL(
              `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(stock.ticker)}`
            );

            url.searchParams.set("range", "1d");
            url.searchParams.set("interval", "1d");

            const response = await fetch(url, {
              headers: {
                Accept: "application/json",
                "User-Agent": "Mozilla/5.0"
              },
              signal: AbortSignal.timeout(15000)
            });

            if (!response.ok) {
              throw new Error(
                `Yahoo Finance returned HTTP ${response.status}`
              );
            }

            const data = await response.json();

            if (data.chart?.error) {
              throw new Error(
                data.chart.error.description || "Yahoo quote error"
              );
            }

            const meta = data.chart?.result?.[0]?.meta;
            const price = Number(meta?.regularMarketPrice);

            const previousClose = Number(
              meta?.chartPreviousClose ?? meta?.previousClose
            );

            if (!Number.isFinite(price) || price <= 0) {
              throw new Error("No valid Yahoo reference price returned");
            }

            const changePct =
              Number.isFinite(previousClose) && previousClose > 0
                ? ((price - previousClose) / previousClose) * 100
                : 0;

            return {
              ticker: stock.ticker,
              name: stock.name,
              price,
              changePct,
              currency: meta.currency || "USD",
              providerTimestamp: Number(meta.regularMarketTime) > 0
                ? new Date(
                    Number(meta.regularMarketTime) * 1000
                  ).toISOString()
                : null,
              marketState: meta.marketState || "UNKNOWN"
            };

          } catch (error) {
            return {
              ticker: stock.ticker,
              unavailable: true,
              reason: error.message
            };
          }
        })
      );

      const quotes = quoteResults.filter(item => !item.unavailable);

      if (!quotes.length) {
        throw new Error(
          "Yahoo Finance returned no usable stock prices."
        );
      }

      const unavailableTickers = quoteResults
        .filter(item => item.unavailable)
        .map(item => item.ticker);

      const payload = {
        available: true,
        source: "Yahoo Finance (reference quotes)",
        stale: false,
        cached: false,
        lastUpdated: new Date().toISOString(),
        unavailableTickers,
        message: `${quotes.length} of ${STOCK_CATALOGUE.length} Yahoo reference quotes received. Prices may be delayed.`,
        prices: quotes
      };

      stockQuoteCache = {
        fetchedAt: Date.now(),
        payload
      };

      return payload;

    } catch (error) {
      console.error("Yahoo stock quote error:", error.message);

      if (stockQuoteCache) {
        return {
          ...stockQuoteCache.payload,
          available: true,
          stale: true,
          cached: true,
          message: `Showing previously cached Yahoo quotes. Refresh failed: ${error.message}`
        };
      }

      return {
        available: false,
        stale: false,
        source: "Yahoo Finance",
        prices: [],
        lastUpdated: null,
        message: error.message
      };

    } finally {
      stockQuoteRefreshPromise = null;
    }
  })();

  return stockQuoteRefreshPromise;
}

// Portfolio read endpoint used by the existing Investment frontend.
app.get("/api/user-dashboard", async (req, res) => {
  try {
    const email = String(req.query.email || "").trim().toLowerCase();

    if (!email || !email.includes("@")) {
      return res.status(400).json({
        error: "A valid account email is required."
      });
    }

    const sales = await readSalesRecords();

    const user = sales.find(
      record => String(record.email || "").trim().toLowerCase() === email
    );

    if (!user) {
      return res.status(404).json({ error: "Account not found." });
    }

    return res.json({ user: publicUserRecord(user) });

  } catch (error) {
    console.error("Investment dashboard read failed:", error);

    return res.status(500).json({
      error: "Unable to load investment account."
    });
  }
});

// One server-side quote feed keeps both frontend pages synchronized.
app.get("/api/stock-prices", async (req, res) => {
  const payload = await loadYahooQuotes(false);

  if (!payload.available) {
    return res.status(503).json({
      ...payload,
      error: "Yahoo reference quotes are temporarily unavailable. Please try again."
    });
  }

  return res.json(payload);
});


// All trade prices and ledger changes are calculated here.
// Client-supplied price and balance values are ignored.
app.post("/api/investments/trade", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const ticker = String(req.body.ticker || "").trim().toUpperCase();
    const side = String(req.body.side || "").trim().toLowerCase();

    const amountInput = req.body.amountUsd;
    const amountIsValidType =
      typeof amountInput === "number" ||
      typeof amountInput === "string";

    const amountText =
      typeof amountInput === "string"
        ? amountInput.trim()
        : String(amountInput);

    const amountUsd =
      amountIsValidType &&
      /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(amountText)
        ? Number(amountText)
        : NaN;

    if (!email || !email.includes("@")) {
      return res.status(400).json({
        error: "A valid account email is required."
      });
    }

    if (!STOCK_BY_TICKER.has(ticker)) {
      return res.status(400).json({
        error: "Unsupported stock ticker."
      });
    }

    if (side !== "buy" && side !== "sell") {
      return res.status(400).json({
        error: "Trade side must be buy or sell."
      });
    }

    if (
      !Number.isFinite(amountUsd) ||
      amountUsd <= 0 ||
      amountUsd > 1000000000
    ) {
      return res.status(400).json({
        error: "Enter a valid positive trade amount with no more than two decimal places."
      });
    }

    const quotes = await loadYahooQuotes(false);

    if (!quotes.available || quotes.stale) {
      return res.status(503).json({
        error: "A fresh Yahoo reference quote is required before trading. Please refresh prices and try again."
      });
    }

    const quote = quotes.prices.find(
      item => item.ticker === ticker
    );

    if (
      !quote ||
      !Number.isFinite(quote.price) ||
      quote.price <= 0
    ) {
      return res.status(503).json({
        error: `No Yahoo reference price is available for ${ticker}.`
      });
    }

    const price = quote.price;

    const result = await withSalesWriteLock(async () => {
      const sales = await readSalesRecords();

      const userIndex = sales.findIndex(
        record =>
          String(record.email || "").trim().toLowerCase() === email
      );

      if (userIndex < 0) {
        throw Object.assign(
          new Error("Account not found."),
          { statusCode: 404 }
        );
      }

      const user = sales[userIndex];

      const cash = parseLedgerAmount(user.Tamount);

      // Older accounts may have an empty Tinvest field.
      // Treat an empty Tinvest as zero.
      const investedLedger =
        user.Tinvest === undefined ||
        user.Tinvest === null ||
        String(user.Tinvest).trim() === ""
          ? 0
          : parseLedgerAmount(user.Tinvest);

      if (
        !Number.isFinite(cash) ||
        cash < 0 ||
        !Number.isFinite(investedLedger) ||
        investedLedger < 0
      ) {
        throw Object.assign(
          new Error(
            "The account balance fields are invalid. Please review the account ledger."
          ),
          { statusCode: 409 }
        );
      }

      const portfolio =
        user.investmentPortfolio &&
        typeof user.investmentPortfolio === "object"
          ? { ...user.investmentPortfolio }
          : {};

      const holdings = Array.isArray(portfolio.stocks)
        ? portfolio.stocks.map(item => ({ ...item }))
        : [];

      let holding = holdings.find(
        item => String(item.ticker || "").toUpperCase() === ticker
      );

      if (!holding) {
        holding = {
          ticker,
          name: STOCK_BY_TICKER.get(ticker).name,
          shares: 0,
          avgBuyPrice: 0,
          currentPrice: price,
          lastBuyDate: null
        };

        holdings.push(holding);
      }

      const oldShares = Number(holding.shares) || 0;
      const oldAverage = Number(holding.avgBuyPrice) || 0;

      if (
        !Number.isFinite(oldShares) ||
        oldShares < 0 ||
        !Number.isFinite(oldAverage) ||
        oldAverage < 0
      ) {
        throw Object.assign(
          new Error("Saved stock holding is invalid."),
          { statusCode: 409 }
        );
      }

      const requestedShares =
        Math.round((amountUsd / price) * 100000000) / 100000000;

      if (
        !Number.isFinite(requestedShares) ||
        requestedShares <= 0
      ) {
        throw Object.assign(
          new Error("Trade quantity is too small."),
          { statusCode: 400 }
        );
      }

      let transactionAmount = 0;
      let costBasis = 0;
      let newShares = oldShares;
      let newAverage = oldAverage;

      if (side === "buy") {
        if (amountUsd > cash + 0.000001) {
          throw Object.assign(
            new Error("Insufficient available Tamount balance."),
            { statusCode: 400 }
          );
        }

        transactionAmount = Math.round(amountUsd * 100) / 100;

        newShares =
          Math.round(
            (oldShares + requestedShares) * 100000000
          ) / 100000000;

        newAverage =
          ((oldShares * oldAverage) + transactionAmount) /
          newShares;

        // BUY:
        // Deduct the purchase amount from Tamount.
        // Add the same amount to Tinvest.
        user.Tamount = formatLedgerAmount(
          cash - transactionAmount
        );

        user.Tinvest = formatLedgerAmount(
          investedLedger + transactionAmount
        );

        holding.lastBuyDate = new Date()
          .toISOString()
          .slice(0, 10);

      } else {
        // SELL:
        // The user cannot sell more shares than they own.
        const maxPositionValue = oldShares * price;

        if (
          oldShares <= 0 ||
          requestedShares > oldShares + 0.00000001 ||
          amountUsd > maxPositionValue + 0.02
        ) {
          throw Object.assign(
            new Error(
              "Sale amount exceeds the shares currently held."
            ),
            { statusCode: 400 }
          );
        }

        newShares = Math.max(
          0,
          Math.round(
            (oldShares - requestedShares) * 100000000
          ) / 100000000
        );

        transactionAmount =
          Math.round(requestedShares * price * 100) / 100;

        costBasis = Math.min(
          investedLedger,
          Math.round(
            (requestedShares * oldAverage) * 100
          ) / 100
        );

        newAverage = newShares > 0 ? oldAverage : 0;

        // Return sale proceeds to Tamount.
        user.Tamount = formatLedgerAmount(
          cash + transactionAmount
        );

        // Deduct the sold shares' cost basis from Tinvest.
        user.Tinvest = formatLedgerAmount(
          Math.max(0, investedLedger - costBasis)
        );
      }

      holding.shares = newShares;
      holding.avgBuyPrice = Number(newAverage.toFixed(8));
      holding.currentPrice = price;
      holding.name = STOCK_BY_TICKER.get(ticker).name;

      portfolio.stocks = holdings;
      portfolio.currency = "USD";

      user.investmentPortfolio = portfolio;

      if (!Array.isArray(user.history)) {
        user.history = [];
      }

      const now = new Date();

      const date = now.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric"
      });

      const time = now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit"
      });

      const orderId =
        `STK-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      // Save each market transaction in the existing user's history.
      // This does not create a duplicate sales.json account.
      user.history.push({
        orderId,
        date,
        time,
        type: side === "buy" ? "Stock Purchase" : "Stock Sale",
        method: `Stock Market · ${ticker}`,
        amount: formatLedgerAmount(transactionAmount),
        status: "Completed",
        ticker,
        side: side.toUpperCase(),
        shares: Number(requestedShares.toFixed(8)),
        price: Number(price.toFixed(4)),
        ...(side === "sell"
          ? { costBasis: formatLedgerAmount(costBasis) }
          : {})
      });

      // Tintrest is intentionally not changed by stock trades.
      await writeSalesRecordsAtomically(sales);

      return {
        success: true,
        orderId,
        ticker,
        side,
        price,
        shares: requestedShares,
        transactionAmount,
        costBasis,
        user: publicUserRecord(user),
        investmentPortfolio: {
          ...portfolio,
          cashBalanceUsd: parseLedgerAmount(user.Tamount)
        }
      };
    });

    return res.json(result);

  } catch (error) {
    console.error("Investment trade failed:", error);

    return res.status(error.statusCode || 500).json({
      error: error.message || "Unable to process investment trade."
    });
  }
});


// ======================================================
// SALES ROUTE
// Your original CONDITION A admin balance update is kept.
// Existing user records and old history are preserved.
// ======================================================

app.post("/sales", async (req, res) => {
  try {
    let sales = [];

    if (fs.existsSync("sales.json")) {
      const fileData = await fs.promises.readFile(
        "sales.json",
        "utf8"
      );

      if (fileData.trim()) {
        sales = JSON.parse(fileData);
      }
    }

    const incomingUser = req.body;

    if (!incomingUser.email) {
      return res.status(400).json({
        error: "Email is required to save records."
      });
    }

    const incomingEmail = String(incomingUser.email)
      .trim()
      .toLowerCase();

    const existingUserIndex = sales.findIndex(
      user =>
        String(user.email || "").trim().toLowerCase() ===
        incomingEmail
    );

    if (existingUserIndex !== -1) {
      // Initialize history if missing.
      if (!Array.isArray(sales[existingUserIndex].history)) {
        sales[existingUserIndex].history = [];
      }

      // CONDITION A: If payload comes from your PRICE UPDATE DIV.
      // PRESERVED: Merge fields instead of adding a duplicate row.
      // Previous sales, history, password, phone and country remain.
      if (
        incomingUser.Tamount !== undefined ||
        incomingUser.Tinvest !== undefined ||
        incomingUser.Tintrest !== undefined
      ) {
        sales[existingUserIndex] = {
          ...sales[existingUserIndex],

          Tamount:
            incomingUser.Tamount !== undefined
              ? incomingUser.Tamount
              : sales[existingUserIndex].Tamount,

          Tinvest:
            incomingUser.Tinvest !== undefined
              ? incomingUser.Tinvest
              : sales[existingUserIndex].Tinvest,

          Tintrest:
            incomingUser.Tintrest !== undefined
              ? incomingUser.Tintrest
              : sales[existingUserIndex].Tintrest
        };

        console.log(
          `Updated existing user metrics for: ${incomingUser.email}`
        );
      }

      // CONDITION B: Append a history transaction without
      // deleting or replacing any previous transaction.
      if (incomingUser.newTxn) {
        sales[existingUserIndex].history.push({
          orderId:
            incomingUser.newTxn.orderId ||
            `TXN-${Math.floor(10000 + Math.random() * 90000)}`,

          date: incomingUser.newTxn.date,
          time: incomingUser.newTxn.time,
          type: incomingUser.newTxn.type,
          method: incomingUser.newTxn.method || "System Ledger",
          amount: incomingUser.newTxn.amount,
          status: incomingUser.newTxn.status
        });

        console.log(
          `Appended custom history log entry row for: ${incomingUser.email}`
        );
      }

    } else {
      // Add a new account only if this email does not already exist.
      if (!Array.isArray(incomingUser.history)) {
        incomingUser.history = [];
      }

      sales.push(incomingUser);

      console.log(
        `Created brand new user entry for: ${incomingUser.email}`
      );
    }

    await fs.promises.writeFile(
      "sales.json",
      JSON.stringify(sales, null, 2)
    );

    return res.json({
      success: true,
      message: "Sale recorded and values updated cleanly"
    });

  } catch (error) {
    console.error(
      "Server database write failure loop error:",
      error
    );

    return res.status(500).json({
      error: "Failed to write or update your sales record sheet."
    });
  }
});


// GET all sales records.
app.get("/sales", (req, res) => {
  try {
    const salesFile = path.join(__dirname, "sales.json");

    if (!fs.existsSync(salesFile)) {
      return res.json([]);
    }

    const rawData = fs.readFileSync(salesFile, "utf8");

    const datah = rawData.trim()
      ? JSON.parse(rawData)
      : [];

    return res.json(datah);

  } catch (error) {
    console.error("Sales read error:", error);

    return res.status(500).json({
      error: "Failed to load master sales records."
    });
  }
});

app.get("/cart/:orderId", (req, res) => {
  const cartFile = path.join(__dirname, "cart.json");

  if (!fs.existsSync(cartFile)) {
    return res.status(404).json({
      message: "Cart Empty"
    });
  }

  const cart = JSON.parse(
    fs.readFileSync(cartFile, "utf8")
  );

  const phona = cart.find(
    ph => ph.orderId === String(req.params.orderId)
  );

  if (!phona) {
    return res.status(404).json({
      message: "Product Not Found"
    });
  }

  return res.status(200).json(phona);
});

// Get all cart orders.
app.get("/api/cart", (req, res) => {
  let cart = [];

  if (fs.existsSync(cartFile)) {
    const data = fs.readFileSync(cartFile, "utf8");

    if (data.trim()) {
      cart = JSON.parse(data);
    }
  }

  return res.json(cart);
});

// Get all payment orders.
app.get("/api/pay/:orderId", (req, res) => {
  let cart = [];

  if (fs.existsSync(cartFile)) {
    const data = fs.readFileSync(cartFile, "utf8");

    if (data.trim()) {
      cart = JSON.parse(data);
    }
  }

  return res.json(cart);
});

// Crypto prices.
app.get("/api/crypto-prices", async (req, res) => {
  try {
    const url =
      "https://api.coingecko.com/api/v3/coins/markets" +
      "?vs_currency=usd" +
      "&ids=bitcoin,ethereum,solana,dogecoin,cardano,ripple,polkadot" +
      "&price_change_percentage=24h";

    console.log("Fetching crypto prices from CoinGecko...");

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "x-cg-demo-api-key": "CG-fa5FPttVQNHFmP71HqtFTfqc"
      }
    });

    const text = await response.text();

    console.log("CoinGecko Status:", response.status);

    if (!response.ok) {
      console.log("CoinGecko Response:", text);

      return res.status(response.status).json({
        error: `CoinGecko API error: ${response.status}`
      });
    }

    const data = JSON.parse(text);

    return res.json(data);

  } catch (error) {
    console.error("Crypto API Error:", error);

    return res.status(500).json({
      error: "Unable to fetch crypto prices"
    });
  }
});

// Payment checkout: move paid order from cart to sales.
app.post("/api/pay/:orderId", (req, res) => {
  try {
    const orderId = String(req.params.orderId);

    let cart = [];
    let sales = [];

    if (fs.existsSync(cartFile)) {
      const data = fs.readFileSync(cartFile, "utf8");

      if (data.trim()) {
        cart = JSON.parse(data);
      }
    }

    if (fs.existsSync(SALES_FILE)) {
      const data = fs.readFileSync(SALES_FILE, "utf8");

      if (data.trim()) {
        sales = JSON.parse(data);
      }
    }

    const index = cart.findIndex(
      item => String(item.orderId) === orderId
    );

    if (index === -1) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    const paidOrder = cart.splice(index, 1)[0];

    if (!Array.isArray(paidOrder.history)) {
      paidOrder.history = [];
    }

    sales.push(paidOrder);

    fs.writeFileSync(
      cartFile,
      JSON.stringify(cart, null, 2)
    );

    fs.writeFileSync(
      SALES_FILE,
      JSON.stringify(sales, null, 2)
    );

    return res.json({
      success: true,
      message: "Order paid and moved to sales cleanly"
    });

  } catch (error) {
    console.error(
      "Critical error processing checkout payment transaction:",
      error
    );

    return res.status(500).json({
      error: "Internal server processing failure."
    });
  }
});

// SUB-FORMS PROCESSORS.



app.get("/linkc.json", async (req, res) => {
    try {
        if (!fs.existsSync("linkc.json")) {
            return res.json([]);
        }

        const linkc = JSON.parse(
            await fs.promises.readFile("linkc.json", "utf8")
        );

        return res.json(linkc);

    } catch (error) {
        console.error("Read linkc.json error:", error);
        return res.status(500).json({
            message: "Unable to read linked records."
        });
    }
});

app.post("/linkc.json", async (req, res) => {
    try {
        let linkc = [];

        if (fs.existsSync("linkc.json")) {
            linkc = JSON.parse(
                await fs.promises.readFile("linkc.json", "utf8")
            );
        }

        linkc.push(req.body);

        await fs.promises.writeFile(
            "linkc.json",
            JSON.stringify(linkc, null, 2)
        );

        return res.send("Contact");

    } catch (error) {
        console.error("Save linkc.json error:", error);
        return res.status(500).json({
            message: "Unable to save record."
        });
    }
});


app.post("/update-card-visibility", async (req, res) => {
    try {
        const { orderId, userEmail } = req.body;

        const filePath = path.join(__dirname, "linkc.json");

        const cards = JSON.parse(
            await fs.promises.readFile(filePath, "utf8")
        );

        const card = cards.find(c =>
            String(c.orderId).trim() === String(orderId).trim() &&
            c.userEmail?.trim().toLowerCase() ===
            String(userEmail).trim().toLowerCase()
        );

        if (!card) {
            return res.status(404).json({ message: "Card not found" });
        }

        card.visibility = "offline";

        await fs.promises.writeFile(
            filePath,
            JSON.stringify(cards, null, 2)
        );

        return res.json({ success: true });

    } catch (error) {
        console.error("Remove card error:", error);
        return res.status(500).json({ message: error.message });
    }
});


app.get("/get-linked-cards", async (req, res) => {
    try {
        const userEmail = req.query.email;

        if (!userEmail || typeof userEmail !== "string") {
            return res.status(400).json({
                message: "User email is required."
            });
        }

        if (!fs.existsSync("linkc.json")) {
            return res.json([]);
        }

        const linkc = JSON.parse(
            await fs.promises.readFile("linkc.json", "utf8")
        );

        if (!Array.isArray(linkc)) {
            throw new Error("Invalid linkc.json format.");
        }

        const userCards = linkc
            .filter(card =>
                typeof card.userEmail === "string" &&
                card.userEmail.trim().toLowerCase() ===
                userEmail.trim().toLowerCase()
            )
            .map(card => ({
                orderId: card.orderId || "",
                name: card.name || "",
                phone: card.phone || "",
                dob: card.dob || "",
                time: card.time || "",
                cType: card.cType || "",
                visibility: card.visibility || ""
            }));

            console.log("CARDS BEING SENT:", userCards);
        return res.json(userCards);

    } catch (error) {
        console.error("Get linked cards error:", error);

        return res.status(500).json({
            message: "Unable to retrieve linked cards."
        });
    }
});



app.get("/linkb.json", async (req, res) => {
    try {
        if (!fs.existsSync("linkb.json")) {
            return res.json([]);
        }

        const linkb = JSON.parse(
            await fs.promises.readFile("linkb.json", "utf8")
        );

        return res.json(linkb);

    } catch (error) {
        console.error("Read linkb.json error:", error);
        return res.status(500).json({
            message: "Unable to read linked records."
        });
    }
});

app.post("/linkb.json", async (req, res) => {
    try {
        let linkb = [];

        if (fs.existsSync("linkb.json")) {
            linkc = JSON.parse(
                await fs.promises.readFile("linkb.json", "utf8")
            );
        }

        linkb.push(req.body);

        await fs.promises.writeFile(
            "linkb.json",
            JSON.stringify(linkb, null, 2)
        );

        return res.send("Contact");

    } catch (error) {
        console.error("Save linkb.json error:", error);
        return res.status(500).json({
            message: "Unable to save record."
        });
    }
});


app.post("/update-bank-visibility", async (req, res) => {
    try {
        const { orderId, userEmail } = req.body;

        const filePath = path.join(__dirname, "linkb.json");

        const banks = JSON.parse(
            await fs.promises.readFile(filePath, "utf8")
        );

        const bank = banks.find(c =>
            String(c.orderId).trim() === String(orderId).trim() &&
            c.userEmail?.trim().toLowerCase() ===
            String(userEmail).trim().toLowerCase()
        );

        if (!bank) {
            return res.status(404).json({ message: "Bank not found" });
        }

        bank.visibility = "offline";

        await fs.promises.writeFile(
            filePath,
            JSON.stringify(banks, null, 2)
        );

        return res.json({ success: true });

    } catch (error) {
        console.error("Remove bank error:", error);
        return res.status(500).json({ message: error.message });
    }
});


app.get("/get-linked-banks", async (req, res) => {
    try {
        const userEmail = req.query.email;

        if (!userEmail || typeof userEmail !== "string") {
            return res.status(400).json({
                message: "User email is required."
            });
        }

        if (!fs.existsSync("linkb.json")) {
            return res.json([]);
        }

        const linkb = JSON.parse(
            await fs.promises.readFile("linkb.json", "utf8")
        );

        if (!Array.isArray(linkb)) {
            throw new Error("Invalid linkb.json format.");
        }

        const userBanks = linkb
            .filter(bank =>
                typeof bank.userEmail === "string" &&
                bank.userEmail.trim().toLowerCase() ===
                userEmail.trim().toLowerCase()
            )
            .map(bank => ({
                orderId: bank.orderId || "",
                name: bank.name || "",
                bank: bank.bank || "",
                Rnumber: bank.Rnumber || "",
                Anumber: bank.Anumber || "",
                time: bank.time || "",
                type: bank.type || "",
                visibility: bank.visibility || ""
            }));

            console.log("BANKS BEING SENT:", userBanks);
        return res.json(userBanks);

    } catch (error) {
        console.error("Get linked banks error:", error);

        return res.status(500).json({
            message: "Unable to retrieve linked banks."
        });
    }
});




app.get("/api/withdrawal-destinations", async (req, res) => {
    try {
        const email = String(req.query.email || "")
            .trim()
            .toLowerCase();

        if (!email) {
            return res.status(400).json({
                error: "User email is required."
            });
        }

        const cardPath = path.join(__dirname, "linkc.json");
        const bankPath = path.join(__dirname, "linkb.json");

        const cards = fs.existsSync(cardPath)
            ? JSON.parse(await fs.promises.readFile(cardPath, "utf8"))
            : [];

        const banks = fs.existsSync(bankPath)
            ? JSON.parse(await fs.promises.readFile(bankPath, "utf8"))
            : [];

        if (!Array.isArray(cards) || !Array.isArray(banks)) {
            throw new Error("Invalid linked records format.");
        }

        const liveCards = cards
            .filter(card =>
                String(card.userEmail || "").trim().toLowerCase() === email &&
                String(card.visibility || "").toLowerCase() === "live"
            )
            .map(card => ({
                orderId: card.orderId || "",
                name: card.name || "",
                type: card.cType || "",
                number: String(card.phone || "").replace(/\D/g, "").slice(-4)
            }));

        const liveBanks = banks
            .filter(bank =>
                String(bank.userEmail || "").trim().toLowerCase() === email &&
                String(bank.visibility || "").toLowerCase() === "live"
            )
            .map(bank => ({
                orderId: bank.orderId || "",
                name: bank.name || "",
                bank: bank.bank || "",
                type: bank.type || "",
                accountLast4: String(bank.Anumber || "").slice(-4)
            }));

        return res.json({
            success: true,
            cards: liveCards,
            banks: liveBanks
        });

    } catch (error) {
        console.error("Withdrawal destinations error:", error);

        return res.status(500).json({
            error: "Unable to load withdrawal destinations."
        });
    }
});


app.get("/cart", async (req, res) => {
  if (!fs.existsSync("cart.json")) {
    return res.json([]);
  }

  const cart = JSON.parse(
    await fs.promises.readFile("cart.json", "utf8")
  );

  return res.json(cart);
});

app.post("/cart", async (req, res) => {
  let cart = [];

  if (fs.existsSync("cart.json")) {
    cart = JSON.parse(
      await fs.promises.readFile("cart.json", "utf8")
    );
  }

  cart.push(req.body);

  await fs.promises.writeFile(
    "cart.json",
    JSON.stringify(cart, null, 2)
  );

  return res.send("Contact");
});

app.post("/save", async (req, res) => {
  let tata = [];

  if (fs.existsSync("tata.json")) {
    tata = JSON.parse(
      await fs.promises.readFile("tata.json", "utf8")
    );
  }

  tata.push(req.body);

  await fs.promises.writeFile(
    "tata.json",
    JSON.stringify(tata, null, 2)
  );

  return res.send("Contact");
});

app.get("/tata", async (req, res) => {
  if (!fs.existsSync("tata.json")) {
    return res.json([]);
  }

  const tata = JSON.parse(
    await fs.promises.readFile("tata.json", "utf8")
  );

  return res.json(tata);
});


//wallet
// ======================================================
// STAKING SYSTEM
// Separate from the existing stock investment portfolio.
// ======================================================

const STAKING_PLANS = [
  { id: "ethereum", name: "Ethereum 2.0", ticker: "ETH", apy: 5.2, minAmount: 5000 },
  { id: "solana", name: "Solana", ticker: "SOL", apy: 7.8, minAmount: 5000 },
  { id: "cardano", name: "Cardano", ticker: "ADA", apy: 4.5, minAmount: 5000 },
  { id: "polkadot", name: "Polkadot", ticker: "DOT", apy: 12.5, minAmount: 5000 }
];

function calculateStakeReward(stake) {
  const principal = Number(stake.amount) || 0;
  const apy = Number(stake.apy) || 0;
  const start = new Date(stake.startDate).getTime();

  if (!Number.isFinite(start) || start <= 0) return 0;

  const elapsed = Math.max(0, Date.now() - start);
  const reward = principal * (apy / 100) * (elapsed / (365 * 24 * 60 * 60 * 1000));

  return Math.round(reward * 100) / 100;
}




// LOAD STAKING DATA
app.get("/api/staking", async (req, res) => {
  try {
    const email = String(req.query.email || "").trim().toLowerCase();

    if (!email) {
      return res.status(400).json({ error: "Email is required." });
    }

    const sales = await readSalesRecords();
    const user = sales.find(u =>
      String(u.email || "").trim().toLowerCase() === email
    );

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const stakes = user.staking?.stakes || [];
    const activeStakes = stakes
      .filter(s => s.status === "active")
      .map(s => ({
        ...s,
        accruedReward: calculateStakeReward(s)
      }));

    const totalStaked = activeStakes.reduce(
      (sum, s) => sum + Number(s.amount || 0), 0
    );

    const totalRewards = activeStakes.reduce(
      (sum, s) => sum + s.accruedReward, 0
    );

    return res.json({
      success: true,
      plans: STAKING_PLANS,
      stakes: activeStakes,
      totalStaked: Number(totalStaked.toFixed(2)),
      totalRewards: Number(totalRewards.toFixed(2))
    });

  } catch (error) {
    console.error("Staking load error:", error);
    return res.status(500).json({ error: "Unable to load staking data." });
  }
});

// CREATE STAKE
app.post("/api/staking/stake", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const planId = String(req.body.planId || "").trim().toLowerCase();
    const amountText = String(req.body.amountUsd ?? "").trim();
    const amount = /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(amountText)
      ? Number(amountText)
      : NaN;

    const plan = STAKING_PLANS.find(p => p.id === planId);

    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Valid email is required." });
    }

    if (!plan) {
      return res.status(400).json({ error: "Invalid staking plan." });
    }

    if (!Number.isFinite(amount) || amount < plan.minAmount) {
      return res.status(400).json({
        error: `Minimum staking amount is $${plan.minAmount.toFixed(2)}.`
      });
    }

    const result = await withSalesWriteLock(async () => {
      const sales = await readSalesRecords();

      const user = sales.find(u =>
        String(u.email || "").trim().toLowerCase() === email
      );

      if (!user) {
        throw Object.assign(new Error("User not found."), { statusCode: 404 });
      }

      const cash = parseLedgerAmount(user.Tamount);
      const invested = parseLedgerAmount(user.Tinvest);

      if (!Number.isFinite(cash) || cash < amount) {
        throw Object.assign(
          new Error("Insufficient available balance."),
          { statusCode: 400 }
        );
      }

      if (!user.staking || typeof user.staking !== "object") {
        user.staking = { stakes: [], history: [] };
      }

      if (!Array.isArray(user.staking.stakes)) {
        user.staking.stakes = [];
      }

      if (!Array.isArray(user.staking.history)) {
        user.staking.history = [];
      }

      const now = new Date();

      const stake = {
        stakeId: `STK-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        planId: plan.id,
        planName: plan.name,
        ticker: plan.ticker,
        amount: Number(amount.toFixed(2)),
        apy: plan.apy,
        startDate: now.toISOString(),
        status: "active"
      };

      user.Tamount = formatLedgerAmount(cash - amount);
      user.Tinvest = formatLedgerAmount(invested + amount);

      user.staking.stakes.push(stake);

      user.staking.history.push({
        stakeId: stake.stakeId,
        type: "Stake",
        plan: plan.name,
        amount: formatLedgerAmount(amount),
        date: now.toISOString(),
        status: "Completed"
      });

      await writeSalesRecordsAtomically(sales);

      return {
        success: true,
        message: "Staking position created successfully.",
        stake,
        availableBalance: Number((cash - amount).toFixed(2))
      };
    });

    return res.json(result);

  } catch (error) {
    console.error("Stake creation error:", error);
    return res.status(error.statusCode || 500).json({
      error: error.message || "Unable to create stake."
    });
  }
});

// UNSTAKE
app.post("/api/staking/unstake", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const stakeId = String(req.body.stakeId || "").trim();

    if (!email || !email.includes("@") || !stakeId) {
      return res.status(400).json({
        error: "Email and stake ID are required."
      });
    }

    const result = await withSalesWriteLock(async () => {
      const sales = await readSalesRecords();

      const user = sales.find(u =>
        String(u.email || "").trim().toLowerCase() === email
      );

      if (!user) {
        throw Object.assign(new Error("User not found."), { statusCode: 404 });
      }

      const stakes = user.staking?.stakes;

      if (!Array.isArray(stakes)) {
        throw Object.assign(new Error("No staking records found."), {
          statusCode: 404
        });
      }

      const stake = stakes.find(s => s.stakeId === stakeId);

      if (!stake || stake.status !== "active") {
        throw Object.assign(new Error("Active stake not found."), {
          statusCode: 404
        });
      }

      const cash = parseLedgerAmount(user.Tamount);
      const invested = parseLedgerAmount(user.Tinvest);
      const existingRewards = parseLedgerAmount(user.Tintrest);

      const principal = Number(stake.amount);
      const reward = calculateStakeReward(stake);

      if (
        !Number.isFinite(cash) ||
        !Number.isFinite(invested) ||
        !Number.isFinite(existingRewards) ||
        !Number.isFinite(principal) ||
        principal < 0
      ) {
        throw Object.assign(new Error("Invalid account balance."), {
          statusCode: 409
        });
      }

      const payout = Number((principal + reward).toFixed(2));
      const now = new Date();

      user.Tamount = formatLedgerAmount(cash + payout);
      user.Tinvest = formatLedgerAmount(Math.max(0, invested - principal));
      user.Tintrest = formatLedgerAmount(existingRewards + reward);

      stake.status = "completed";
      stake.endDate = now.toISOString();
      stake.rewardPaid = reward;
      stake.totalReturned = payout;

      if (!Array.isArray(user.staking.history)) {
        user.staking.history = [];
      }

      user.staking.history.push({
        stakeId,
        type: "Unstake",
        plan: stake.planName,
        principal: formatLedgerAmount(principal),
        reward: formatLedgerAmount(reward),
        amount: formatLedgerAmount(payout),
        date: now.toISOString(),
        status: "Completed"
      });

      await writeSalesRecordsAtomically(sales);

      return {
        success: true,
        message: "Staking position closed successfully.",
        principal,
        reward,
        totalReturned: payout,
        availableBalance: Number((cash + payout).toFixed(2))
      };
    });

    return res.json(result);

  } catch (error) {
    console.error("Unstake error:", error);
    return res.status(error.statusCode || 500).json({
      error: error.message || "Unable to unstake."
    });
  }
});



// ======================================================

app.post("/api/account/upgrade", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const plan = String(req.body.plan || "").trim();

    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Valid account email is required." });
    }

    if (!["Premium", "Professional"].includes(plan)) {
      return res.status(400).json({ error: "Invalid account plan." });
    }

    await withSalesWriteLock(async () => {
      const sales = await readSalesRecords();
      const user = sales.find(u =>
        String(u.email || "").trim().toLowerCase() === email
      );

      if (!user) {
        throw Object.assign(new Error("Account not found."), { statusCode: 404 });
      }

      user.upgradeRequest = {
        plan,
        status: "Pending",
        requestedAt: new Date().toISOString()
      };

      await writeSalesRecordsAtomically(sales);
    });

    return res.json({ success: true, message: "Upgrade request submitted. Your account remains on its current level until reviewed." });
  } catch (error) {
    console.error("Upgrade request error:", error);
    return res.status(error.statusCode || 500).json({ error: error.message || "Unable to submit upgrade request." });
  }
});


app.post("/api/account/verification", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const legalName = String(req.body.legalName || "").trim();
    const dateOfBirth = String(req.body.dateOfBirth || "").trim();
    const country = String(req.body.country || "").trim();
    const phone = String(req.body.phone || "").trim();
    const address = String(req.body.address || "").trim();
    const documentType = String(req.body.documentType || "").trim();
    const documentNumber = String(req.body.documentNumber || "").trim();

    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Valid account email is required." });
    }

    if (!legalName || !dateOfBirth || !country || !phone || !address || !documentType || !documentNumber) {
      return res.status(400).json({ error: "Please complete all verification fields." });
    }

    await withSalesWriteLock(async () => {
      const sales = await readSalesRecords();
      const user = sales.find(u =>
        String(u.email || "").trim().toLowerCase() === email
      );

      if (!user) {
        throw Object.assign(new Error("Account not found."), { statusCode: 404 });
      }

      user.verification = {
        legalName,
        dateOfBirth,
        country,
        phone,
        address,
        documentType,
        documentNumber,
        status: "Pending",
        submittedAt: new Date().toISOString()
      };

      await writeSalesRecordsAtomically(sales);
    });

    return res.json({ success: true, message: "Verification details submitted. Your status is Pending review." });
  } catch (error) {
    console.error("Verification submission error:", error);
    return res.status(error.statusCode || 500).json({ error: error.message || "Unable to submit verification details." });
  }
});


app.post("/api/account/change-password", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");

    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Valid account email is required." });
    }

    if (!currentPassword || newPassword.length < 5) {
      return res.status(400).json({ error: "Enter your current password and a new password of at least 5 characters." });
    }

    await withSalesWriteLock(async () => {
      const sales = await readSalesRecords();
      const user = sales.find(u =>
        String(u.email || "").trim().toLowerCase() === email
      );

      if (!user) {
        throw Object.assign(new Error("Account not found."), { statusCode: 404 });
      }

      if (String(user.password ?? "") !== currentPassword) {
        throw Object.assign(new Error("Your current password is incorrect."), { statusCode: 400 });
      }

      user.password = newPassword;
      await writeSalesRecordsAtomically(sales);
    });

    return res.json({ success: true, message: "Your password has been updated." });
  } catch (error) {
    console.error("Password change error:", error);
    return res.status(error.statusCode || 500).json({ error: error.message || "Unable to update password." });
  }
});




const recoveryChallenges = new Map();
const recoveryRateLimits = new Map();

const RECOVERY_TOKEN_TTL = 10 * 60 * 1000;
const RECOVERY_WINDOW = 15 * 60 * 1000;
const RECOVERY_MAX_ATTEMPTS = 5;

function normalizeRecoveryPhone(value) {
  return String(value || "").replace(/\D/g, "");
}

function maskRecoveryPhone(value) {
  const digits = normalizeRecoveryPhone(value);

  if (!digits) return "";

  return "*".repeat(Math.max(4, digits.length - 3)) + digits.slice(-3);
}

function checkRecoveryRateLimit(req, email) {
  const key = `${req.ip || "unknown"}:${email}`;
  const now = Date.now();

  let entry = recoveryRateLimits.get(key);

  if (!entry || now - entry.startedAt > RECOVERY_WINDOW) {
    entry = { startedAt: now, count: 0 };
  }

  entry.count++;

  recoveryRateLimits.set(key, entry);

  return entry.count <= RECOVERY_MAX_ATTEMPTS;
}


// STEP 1: CHECK EMAIL
app.post("/api/forgot-password/check-email", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        error: "Enter a valid email address."
      });
    }

    if (!checkRecoveryRateLimit(req, email)) {
      return res.status(429).json({
        error: "Too many attempts. Please try again later."
      });
    }

    const sales = await readSalesRecords();

    const user = sales.find(record =>
      String(record.email || "").trim().toLowerCase() === email
    );

    if (!user) {
      return res.status(404).json({
        error: "Account not found. Register to continue."
      });
    }

    if (normalizeRecoveryPhone(user.phone).length < 4) {
      return res.status(400).json({
        error: "A valid phone number is not available for this account. Contact support."
      });
    }

    const challengeToken = crypto.randomBytes(32).toString("hex");

    recoveryChallenges.set(challengeToken, {
      email,
      expiresAt: Date.now() + RECOVERY_TOKEN_TTL,
      attempts: 0
    });

    return res.json({
      success: true,
      challengeToken,
      maskedPhone: maskRecoveryPhone(user.phone),
      message: "Enter the full phone number linked to your account."
    });

  } catch (error) {
    console.error("Forgot password email check failed:", error);

    return res.status(500).json({
      error: "Unable to check this account right now. Please try again."
    });
  }
});


// STEP 2: VERIFY PHONE NUMBER
app.post("/api/forgot-password/verify-phone", async (req, res) => {
  try {
    const challengeToken = String(req.body.challengeToken || "");
    const submittedPhone = normalizeRecoveryPhone(req.body.phone);

    const challenge = recoveryChallenges.get(challengeToken);

    if (!challenge || challenge.expiresAt < Date.now()) {
      recoveryChallenges.delete(challengeToken);

      return res.status(400).json({
        error: "Verification expired. Start password recovery again."
      });
    }

    if (!submittedPhone) {
      return res.status(400).json({
        error: "Enter your full phone number."
      });
    }

    challenge.attempts++;

    const sales = await readSalesRecords();

    const user = sales.find(record =>
      String(record.email || "").trim().toLowerCase() === challenge.email
    );

    const savedPhone = normalizeRecoveryPhone(user?.phone);

    if (!user || !savedPhone || submittedPhone !== savedPhone) {
      if (challenge.attempts >= RECOVERY_MAX_ATTEMPTS) {
        recoveryChallenges.delete(challengeToken);
      }

      return res.status(400).json({
        error: "Invalid verification. Try again later."
      });
    }

    recoveryChallenges.delete(challengeToken);

    const resetToken = crypto.randomBytes(32).toString("hex");

    recoveryChallenges.set(resetToken, {
      email: challenge.email,
      verified: true,
      expiresAt: Date.now() + RECOVERY_TOKEN_TTL
    });

    return res.json({
      success: true,
      resetToken,
      message: "Phone number verified. You can now create a new password."
    });

  } catch (error) {
    console.error("Forgot password phone verification failed:", error);

    return res.status(500).json({
      error: "Unable to verify your phone number. Please try again."
    });
  }
});


// STEP 3: RESET PASSWORD
app.post("/api/forgot-password/reset", async (req, res) => {
  try {
    const resetToken = String(req.body.resetToken || "");
    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    const recovery = recoveryChallenges.get(resetToken);

    if (!recovery || !recovery.verified || recovery.expiresAt < Date.now()) {
      recoveryChallenges.delete(resetToken);

      return res.status(400).json({
        error: "Password reset session expired. Start again."
      });
    }

    if (newPassword.length < 5) {
      return res.status(400).json({
        error: "Password must contain at least 5 characters."
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        error: "Passwords do not match."
      });
    }

    await withSalesWriteLock(async () => {
      const sales = await readSalesRecords();

      const user = sales.find(record =>
        String(record.email || "").trim().toLowerCase() === recovery.email
      );

      if (!user) {
        throw Object.assign(new Error("Account not found."), {
          statusCode: 404
        });
      }

      // Change only the password. Preserve all other profile data.
      user.password = newPassword;

      await writeSalesRecordsAtomically(sales);
    });

    recoveryChallenges.delete(resetToken);

    return res.json({
      success: true,
      message: "Your password has been changed successfully. You can now log in."
    });

  } catch (error) {
    console.error("Forgot password reset failed:", error);

    return res.status(error.statusCode || 500).json({
      error: error.message || "Unable to change your password."
    });
  }
});


//---


// ======================================================
// WITHDRAWALS
// Withdrawals are deducted from Tintrest only.
// ======================================================


app.post("/api/withdrawals", async (req, res) => {
    try {
        const email = String(req.body.email || "").trim().toLowerCase();
        const asset = String(req.body.asset || "").trim().toUpperCase();

        const destinationType = String(
            req.body.destinationType || ""
        ).trim().toLowerCase();

        const destinationOrderId = String(
            req.body.destinationOrderId || ""
        ).trim();

        const amountText = String(req.body.amount ?? "").trim();

        const amount = /^(?:0|[1-9]\d*)(?:\.\d{1,8})?$/.test(amountText)
            ? Number(amountText)
            : NaN;

        const minimums = {
            USD: 10,
            USDT: 10,
            BTC: 0.0001
        };

        if (!email || !email.includes("@")) {
            return res.status(400).json({
                error: "Valid account email is required."
            });
        }

        if (!minimums[asset]) {
            return res.status(400).json({
                error: "Unsupported withdrawal asset."
            });
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                error: "Enter a valid withdrawal amount."
            });
        }

        if (amount < minimums[asset]) {
            return res.status(400).json({
                error: `Minimum withdrawal is ${minimums[asset]} ${asset}.`
            });
        }

        if (!["bank", "card"].includes(destinationType)) {
            return res.status(400).json({
                error: "Select a valid withdrawal destination."
            });
        }

        if (!destinationOrderId) {
            return res.status(400).json({
                error: "Select a bank account or card."
            });
        }

        let amountUsd = amount;

        if (asset === "BTC") {
            const response = await fetch(
                "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd"
            );

            if (!response.ok) {
                return res.status(503).json({
                    error: "Unable to retrieve the BTC exchange rate. Try again."
                });
            }

            const data = await response.json();
            const btcPrice = Number(data.bitcoin?.usd);

            if (!Number.isFinite(btcPrice) || btcPrice <= 0) {
                return res.status(503).json({
                    error: "BTC exchange rate is unavailable."
                });
            }

            amountUsd = amount * btcPrice;
        }

        const result = await withSalesWriteLock(async () => {

            // ======================================
            // VERIFY SELECTED BANK OR CARD
            // ======================================

            const fileName = destinationType === "bank"
                ? "linkb.json"
                : "linkc.json";

            const filePath = path.join(__dirname, fileName);

            if (!fs.existsSync(filePath)) {
                throw Object.assign(
                    new Error("Withdrawal destination not found."),
                    { statusCode: 404 }
                );
            }

            const records = JSON.parse(
                await fs.promises.readFile(filePath, "utf8")
            );

            if (!Array.isArray(records)) {
                throw Object.assign(
                    new Error("Invalid destination records."),
                    { statusCode: 500 }
                );
            }

            const destination = records.find(record =>
                String(record.orderId || "").trim() === destinationOrderId &&
                String(record.userEmail || "").trim().toLowerCase() === email &&
                String(record.visibility || "").toLowerCase() === "live"
            );

            if (!destination) {
                throw Object.assign(
                    new Error("This bank account or card is unavailable. Please select another destination."),
                    { statusCode: 404 }
                );
            }

            // Create a safe destination description for history.
            let address;

            if (destinationType === "bank") {
                const accountNumber = String(destination.Anumber || "");
                const last4 = accountNumber.slice(-4);

                if (!last4) {
                    throw Object.assign(
                        new Error("Invalid bank account details."),
                        { statusCode: 400 }
                    );
                }

                address = `${destination.bank || "Bank"} account ending ${last4}`;
            } else {
                const cardNumber = String(destination.phone || "")
                    .replace(/\D/g, "");

                const last4 = cardNumber.slice(-4);

                if (!last4) {
                    throw Object.assign(
                        new Error("Invalid card details."),
                        { statusCode: 400 }
                    );
                }

                address = `${destination.cType || "Card"} ending ${last4}`;
            }

            // ======================================
            // CHECK USER AND DEDUCT TINTREST
            // ======================================

            const sales = await readSalesRecords();

            const user = sales.find(record =>
                String(record.email || "").trim().toLowerCase() === email
            );

            if (!user) {
                throw Object.assign(
                    new Error("Account not found."),
                    { statusCode: 404 }
                );
            }

            const availableBalance = parseLedgerAmount(
                user.Tintrest ?? 0
            );

            if (!Number.isFinite(availableBalance) || availableBalance < 0) {
                throw Object.assign(
                    new Error("Your withdrawal balance is invalid."),
                    { statusCode: 409 }
                );
            }

            if (amountUsd > availableBalance) {
                throw Object.assign(
                    new Error("Insufficient Tintrest balance. Transfer funds from Tamount first."),
                    { statusCode: 400 }
                );
            }

            user.Tintrest = formatLedgerAmount(
                availableBalance - amountUsd
            );

            if (!Array.isArray(user.history)) {
                user.history = [];
            }

            const now = new Date();

            const orderId = `WTH-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;

            user.history.push({
                orderId,
                date: now.toLocaleDateString("en-US"),
                time: now.toLocaleTimeString("en-US"),
                type: "Withdrawal",
                method: asset,
                amount: `${amount} ${asset}`,
                status: "Pending",
                address,
                destinationType,
                destinationOrderId
            });

            await writeSalesRecordsAtomically(sales);

            return {
                success: true,
                orderId,
                message: "Withdrawal request submitted.",
                remainingBalance: user.Tintrest
            };
        });

        return res.json(result);

    } catch (error) {
        console.error("Withdrawal error:", error);

        return res.status(error.statusCode || 500).json({
            error: error.message || "Unable to process withdrawal."
        });
    }
});

//--/

app.post("/api/transfer-to-withdrawal", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const amount = Number(req.body.amount);

    if (!email || !email.includes("@")) {
      return res.status(400).json({
        error: "Invalid email."
      });
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        error: "Invalid transfer amount."
      });
    }

    const result = await withSalesWriteLock(async () => {
      const sales = await readSalesRecords();

      const user = sales.find(record =>
        String(record.email || "").trim().toLowerCase() === email
      );

      if (!user) {
        throw Object.assign(new Error("Account not found."), {
          statusCode: 404
        });
      }

      const totalBalance = parseLedgerAmount(user.Tamount ?? 0);
      const withdrawalBalance = parseLedgerAmount(user.Tintrest ?? 0);

      if (
        !Number.isFinite(totalBalance) ||
        !Number.isFinite(withdrawalBalance) ||
        totalBalance < 0 ||
        withdrawalBalance < 0
      ) {
        throw Object.assign(new Error("Invalid account balance."), {
          statusCode: 409
        });
      }

      if (amount > totalBalance) {
        throw Object.assign(new Error("Insufficient Tamount balance."), {
          statusCode: 400
        });
      }

      user.Tamount = formatLedgerAmount(totalBalance - amount);

      user.Tintrest = formatLedgerAmount(
        withdrawalBalance + amount
      );

      await writeSalesRecordsAtomically(sales);

      return {
        success: true,
        Tamount: user.Tamount,
        Tintrest: user.Tintrest,
        message: "Transfer successful."
      };
    });

    return res.json(result);

  } catch (error) {
    console.error("Transfer to withdrawal error:", error);

    return res.status(error.statusCode || 500).json({
      error: error.message || "Transfer failed."
    });
  }
});


// Start server.
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});