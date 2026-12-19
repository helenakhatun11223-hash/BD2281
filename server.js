const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_ID = process.env.ADMIN_ID || "BD2281";
const ADMIN_HASH = process.env.ADMIN_PASSWORD_HASH;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!ADMIN_HASH || !SESSION_SECRET || SESSION_SECRET.length < 32) {
  console.error("Set ADMIN_PASSWORD_HASH and SESSION_SECRET");
  process.exit(1);
}

const DB_FILE = path.join(__dirname, "data.json");
let db = { users: [], history: [] };

try {
  if (fs.existsSync(DB_FILE)) {
    db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  }
} catch (e) {
  console.error("Database read failed");
}

function save() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function id() {
  return crypto.randomBytes(12).toString("hex");
}

function safeUser(u) {
  return {
    id: u.id,
    username: u.username,
    coins: u.coins,
    createdAt: u.createdAt
  };
}

function addHistory(username, type, amount, note) {
  db.history.unshift({
    id: id(),
    username,
    type,
    amount,
    note,
    at: new Date().toISOString()
  });
  db.history = db.history.slice(0, 300);
  save();
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "20kb" }));

app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.use("/api/", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 150
}));

app.use(express.static(path.join(__dirname, "public")));

function needUser(req, res, next) {
  if (!req.session.user)
    return res.status(401).json({ error: "Login required" });
  next();
}

function needAdmin(req, res, next) {
  if (!req.session.admin)
    return res.status(401).json({ error: "Admin login required" });
  next();
}

// User Registration
app.post("/api/register", async (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!/^[a-z0-9_]{3,18}$/.test(username) || password.length < 8) {
    return res.status(400).json({ error: "Invalid username or password" });
  }

  if (db.users.some(u => u.username === username)) {
    return res.status(409).json({ error: "Username already exists" });
  }

  const u = {
    id: id(),
    username,
    passwordHash: await bcrypt.hash(password, 12),
    coins: 1000,
    createdAt: new Date().toISOString()
  };

  db.users.push(u);
  save();
  req.session.user = u.id;

  res.json({ user: safeUser(u) });
});

// User Login
app.post("/api/login", async (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  const u = db.users.find(x => x.username === username);

  if (!u || !(await bcrypt.compare(password, u.passwordHash))) {
    return res.status(401).json({ error: "Wrong username or password" });
  }

  req.session.user = u.id;
  req.session.admin = false;

  res.json({ user: safeUser(u) });
});

// Admin Login
app.post("/api/admin/login", async (req, res) => {
  const aid = String(req.body.id || "");
  const password = String(req.body.password || "");

  if (
    aid !== ADMIN_ID ||
    !(await bcrypt.compare(password, ADMIN_HASH))
  ) {
    return res.status(401).json({ error: "Invalid admin credentials" });
  }

  req.session.admin = true;
  req.session.user = null;

  res.json({ ok: true });
});

// Logout
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

// User Details
app.get("/api/me", needUser, (req, res) => {
  const u = db.users.find(x => x.id === req.session.user);

  if (!u) return res.status(401).json({ error: "Session expired" });

  res.json({ user: safeUser(u) });
});

// Admin Summary
app.get("/api/admin/summary", needAdmin, (req, res) => {
  res.json({
    users: db.users.map(safeUser),
    history: db.history.slice(0, 100)
  });
});

// Admin Virtual Coin Adjustment
app.post("/api/admin/coins", needAdmin, (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const amount = Number(req.body.amount);

  if (
    !Number.isInteger(amount) ||
    amount === 0 ||
    Math.abs(amount) > 1000000
  ) {
    return res.status(400).json({ error: "Invalid coin amount" });
  }

  const u = db.users.find(x => x.username === username);

  if (!u) return res.status(404).json({ error: "User not found" });

  if (u.coins + amount < 0) {
    return res.status(400).json({ error: "Balance cannot be negative" });
  }

  u.coins += amount;

  addHistory(
    username,
    "admin_adjustment",
    amount,
    "Admin virtual coin adjustment"
  );

  res.json({ user: safeUser(u) });
});

// User History
app.get("/api/history", needUser, (req, res) => {
  const u = db.users.find(x => x.id === req.session.user);

  res.json({
    history: db.history
      .filter(h => h.username === u?.username)
      .slice(0, 50)
  });
});

// Virtual Coin Games
app.post("/api/play", needUser, (req, res) => {
  const u = db.users.find(x => x.id === req.session.user);

  if (!u) return res.status(401).json({ error: "Session expired" });

  const game = String(req.body.game || "");
  const bet = Number(req.body.bet);

  if (!["slots", "dice", "wheel", "mines", "crash", "plinko"].includes(game)) {
    return res.status(400).json({ error: "Unknown game" });
  }

  if (!Number.isInteger(bet) || bet < 1 || bet > 10000) {
    return res.status(400).json({ error: "Invalid virtual coin bet" });
  }

  if (u.coins < bet) {
    return res.status(400).json({ error: "Not enough coins" });
  }

  u.coins -= bet;

  let payout = 0;
  let detail = "";

  const r = n => crypto.randomInt(0, n);

  if (game === "slots") {
    const s = ["🍒", "🍋", "🔔", "💎", "7️⃣"];
    const a = [s[r(5)], s[r(5)], s[r(5)]];
    detail = a.join(" ");

    if (a[0] === a[1] && a[1] === a[2]) payout = bet * 5;
    else if (
      a[0] === a[1] ||
      a[1] === a[2] ||
      a[0] === a[2]
    ) payout = bet * 2;
  }

  if (game === "dice") {
    const n = 1 + r(6);
    detail = "Dice: " + n;
    if (n >= 4) payout = Math.floor(bet * 1.8);
  }

  if (game === "wheel") {
    const mult = [0, 0, 1, 1, 2, 3, 5][r(7)];
    detail = "Wheel multiplier: " + mult + "x";
    payout = bet * mult;
  }

  if (game === "mines") {
    const safe = r(2) === 0;
    detail = safe ? "Safe tile!" : "Mine!";
    if (safe) payout = bet * 2;
  }

  if (game === "crash") {
    const mult = (1 + r(400) / 100).toFixed(2);
    detail = "Demo crash round: " + mult + "x";
    if (Number(mult) >= 2.5) payout = Math.floor(bet * 2);
  }

  if (game === "plinko") {
    const mult = [0, 0.5, 1, 1, 2, 3][r(6)];
    detail = "Plinko pocket: " + mult + "x";
    payout = Math.floor(bet * mult);
  }

  u.coins += payout;

  const result =
    payout > bet ? "Win" :
    payout === bet ? "Break even" : "Lost";

  addHistory(u.username, "game_" + game, payout - bet, detail);

  res.json({
    user: safeUser(u),
    game,
    bet,
    payout,
    net: payout - bet,
    result,
    detail
  });
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log("BD VIP virtual coin demo running on " + PORT);
});{
  "name": "bd-vip-gaming",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "bcryptjs": "^2.4.3",
    "express": "^4.21.2",
    "express-rate-limit": "^7.5.0",
    "express-session": "^1.18.1",
    "helmet": "^8.0.0"
  }
}
