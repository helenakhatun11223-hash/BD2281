const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-secret",
  resave: false,
  saveUninitialized: false
}));

const users = [];
const transactions = [];

const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

function page(title, content) {
  return `<!DOCTYPE html>
  <html><head>
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title>
  <style>
  body{font-family:Arial;background:#101827;color:white;padding:20px}
  main{max-width:420px;margin:30px auto;background:#1e293b;padding:22px;border-radius:14px}
  input,button{box-sizing:border-box;width:100%;padding:12px;margin:7px 0;border:0;border-radius:7px}
  button{background:#16a34a;color:white;font-weight:bold}
  a{color:#60a5fa}
  .game{background:#f59e0b;color:#111827;padding:14px;display:block;text-align:center;border-radius:9px;text-decoration:none;font-weight:bold}
  .symbols{font-size:42px;text-align:center;padding:18px}
  </style></head><body><main>${content}</main></body></html>`;
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

function auth(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  next();
}

app.get("/", (req, res) => {
  if (!req.session.user) return res.redirect("/login");
  res.redirect(req.session.user.admin ? "/admin" : "/home");
});

app.get("/register", (req, res) => {
  res.send(page("Register", `
    <h2>BD2281 - Register</h2>
    <form method="post" action="/register">
      <input name="username" placeholder="Username" required minlength="3">
      <input name="password" type="password" placeholder="Password" required minlength="6">
      <button>Register</button>
    </form>
    <a href="/login">Login</a>
  `));
});

app.post("/register", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username))
    return res.send("Username must be 3-20 letters, numbers or _");

  if (password.length < 6) return res.send("Password too short");

  if (users.some(u => u.username.toLowerCase() === username.toLowerCase()))
    return res.send("Username already exists");

  users.push({
    username,
    password: await bcrypt.hash(password, 10),
    coins: 100
  });

  res.redirect("/login");
});

app.get("/login", (req, res) => {
  res.send(page("Login", `
    <h2>BD2281 - Login</h2>
    <form method="post" action="/login">
      <input name="username" placeholder="Username" required>
      <input name="password" type="password" placeholder="Password" required>
      <button>Login</button>
    </form>
    <a href="/register">Create account</a>
  `));
});

app.post("/login", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (ADMIN_USERNAME && ADMIN_PASSWORD &&
      username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    req.session.user = { username, admin: true };
    return res.redirect("/admin");
  }

  const user = users.find(u =>
    u.username.toLowerCase() === username.toLowerCase()
  );

  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.send("Wrong username or password");

  req.session.user = { username: user.username, admin: false };
  res.redirect("/home");
});

app.get("/home", auth, (req, res) => {
  if (req.session.user.admin) return res.redirect("/admin");

  const me = users.find(u => u.username === req.session.user.username);
  if (!me) return res.redirect("/logout");

  const history = transactions.filter(t =>
    t.from === me.username || t.to === me.username
  ).slice(-15).reverse();

  res.send(page("BD2281 Home", `
    <h2>Welcome ${escapeHTML(me.username)}</h2>
    <h3>🪙 Coins: ${me.coins}</h3>
    <a class="game" href="/slot">🎰 SLOT GAME খেলুন</a>
    <h3>Send free virtual coins</h3>
    <form method="post" action="/send">
      <input name="to" placeholder="Receiver username" required>
      <input name="amount" type="number" min="1" max="1000" placeholder="Coins" required>
      <button>Send Coins</button>
    </form>
    <h3>Transaction history</h3>
    <ul>${history.map(t =>
      `<li>${escapeHTML(t.from)} → ${escapeHTML(t.to)} : ${t.amount} coins</li>`
    ).join("")}</ul>
    <a href="/logout">Logout</a>
  `));
});

app.post("/send", auth, (req, res) => {
  if (req.session.user.admin) return res.redirect("/admin");

  const from = users.find(u => u.username === req.session.user.username);
  const toName = String(req.body.to || "").trim();
  const amount = Number(req.body.amount);
  const to = users.find(u =>
    u.username.toLowerCase() === toName.toLowerCase()
  );

  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000)
    return res.send("Invalid coin amount");

  if (!to || !from || to === from)
    return res.send("Invalid receiver");

  if (from.coins < amount)
    return res.send("Not enough coins");

  from.coins -= amount;
  to.coins += amount;

  transactions.push({
    from: from.username,
    to: to.username,
    amount
  });

  res.redirect("/home");
});

app.get("/slot", auth, (req, res) => {
  if (req.session.user.admin) return res.redirect("/admin");

  const me = users.find(u => u.username === req.session.user.username);
  if (!me) return res.redirect("/logout");

  res.send(page("BD2281 Slot Game", `
    <h2>🎰 BD2281 SLOT GAME</h2>
    <h3>🪙 আপনার কয়েন: ${me.coins}</h3>
    <p>কোনো কয়েন খরচ হবে না। Spin চাপুন!</p>
    <form method="post" action="/slot/spin">
      <button>🎰 SPIN</button>
    </form>
    <p>তিনটি ছবি মিললে ২০ কয়েন, দুটি মিললে ৩ কয়েন পাবেন।</p>
    <a href="/home">ফিরে যান</a>
  `));
});

app.post("/slot/spin", auth, (req, res) => {
  if (req.session.user.admin) return res.redirect("/admin");

  const me = users.find(u => u.username === req.session.user.username);
  if (!me) return res.redirect("/logout");

  const symbols = ["🍒", "🍋", "⭐", "💎", "🍇"];
  const a = symbols[Math.floor(Math.random() * symbols.length)];
  const b = symbols[Math.floor(Math.random() * symbols.length)];
  const c = symbols[Math.floor(Math.random() * symbols.length)];

  let reward = 0;
  let message = "আবার চেষ্টা করুন!";

  if (a === b && b === c) {
    reward = 20;
    message = "অভিনন্দন! তিনটি ছবি মিলেছে!";
  } else if (a === b || b === c || a === c) {
    reward = 3;
    message = "দুটি ছবি মিলেছে!";
  }

  me.coins += reward;

  res.send(page("Slot Result", `
    <h2>🎰 আপনার ফলাফল</h2>
    <div class="symbols">${a} ${b} ${c}</div>
    <h3>${message}</h3>
    <h3>পুরস্কার: ${reward} কয়েন</h3>
    <h3>মোট কয়েন: ${me.coins}</h3>
    <a class="game" href="/slot">আবার খেলুন</a>
    <a href="/home">Home Page</a>
  `));
});

app.get("/admin", (req, res) => {
  if (!req.session.user || !req.session.user.admin)
    return res.status(403).send("Admin access only");

  res.send(page("Admin Panel", `
    <h2>BD2281 Admin Panel</h2>
    <h3>Total users: ${users.length}</h3>
    <ul>${users.map(u =>
      `<li>${escapeHTML(u.username)} — ${u.coins} coins</li>`
    ).join("")}</ul>
    <h3>Recent transfers</h3>
    <ul>${transactions.slice(-30).reverse().map(t =>
      `<li>${escapeHTML(t.from)} → ${escapeHTML(t.to)} : ${t.amount}</li>`
    ).join("")}</ul>
    <a href="/logout">Logout</a>
  `));
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("BD2281 running on port " + PORT));
