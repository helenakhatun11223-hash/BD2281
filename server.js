const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || "bd2281-demo-secret-change-me",
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 86400000 }
}));

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "123456";

const users = [];
const games = [];

const categories = [
  ["Slot Games", "🎰", [
    "Super Slot", "Lucky Fruits", "Golden 7", "Mega Spin",
    "Diamond Slot", "Royal Reels", "Ocean Treasure", "Fire Joker",
    "Magic Stars", "Golden Dragon", "Wild Safari", "Neon Fruits",
    "Lucky Bells", "Treasure Box", "Space Spin", "Gold Rush",
    "Mystic Reels", "Candy Spin", "King's Fortune", "Star Reels"
  ]],
  ["Crash Games", "🚀", [
    "Rocket Rise", "Sky Flight", "Space Journey", "Moon Mission",
    "Jet Adventure", "Cloud Runner", "Galaxy Flight", "Turbo Sky",
    "Rocket Dash", "Star Pilot"
  ]],
  ["Roulette", "🎡", [
    "Royal Wheel", "Lucky Wheel", "Golden Roulette", "Neon Wheel",
    "Classic Wheel", "Magic Roulette", "Star Wheel", "Diamond Wheel",
    "Rainbow Wheel", "Fortune Wheel"
  ]],
  ["Dice Games", "🎲", [
    "Lucky Dice", "Double Dice", "Magic Dice", "Royal Dice",
    "Turbo Dice", "Seven Dice", "Golden Dice", "Color Dice",
    "Star Dice", "Duel Dice"
  ]],
  ["Card Games", "🃏", [
    "Blackjack Demo", "Card Master", "Royal Cards", "Lucky Cards",
    "Memory Cards", "Ace Challenge", "King's Table", "Queen Cards",
    "Poker Puzzle", "Card Match"
  ]],
  ["Lucky Spin", "🌟", [
    "Lucky Spin 1", "Lucky Spin 2", "Super Wheel", "Prize Wheel",
    "Star Spin", "Rainbow Spin", "Mega Wheel", "Magic Spin",
    "Golden Spin", "Happy Spin"
  ]],
  ["Plinko", "🔴", [
    "Plinko Classic", "Diamond Drop", "Color Drop", "Lucky Drop",
    "Ball Drop", "Neon Plinko", "Golden Drop", "Star Plinko",
    "Magic Drop", "Mega Plinko"
  ]],
  ["Balloon Games", "🎈", [
    "Balloon Pop", "Color Balloon", "Sky Balloon", "Happy Balloon",
    "Magic Balloon"
  ]],
  ["Sports Mini Games", "🏏", [
    "Cricket Challenge", "Football Kick", "Basketball Shot",
    "Penalty Challenge", "Tennis Target"
  ]],
  ["Arcade Games", "🕹️", [
    "Space Shooter", "Treasure Hunt", "Bubble Pop", "Fruit Match",
    "Color Match", "Gem Puzzle", "Speed Tap", "Lucky Maze",
    "Star Catch", "Candy Match"
  ]]
];

let gameNumber = 1;
for (const category of categories) {
  for (const name of category[2]) {
    games.push({
      id: "game" + gameNumber,
      name,
      category: category[0],
      icon: category[1]
    });
    gameNumber++;
  }
}

function page(title, body) {
  return `<!DOCTYPE html>
  <html lang="bn">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} | BD2281</title>
    <style>
      *{box-sizing:border-box}
      body{margin:0;background:#090d18;color:white;font-family:Arial,sans-serif}
      header{background:#111a2b;padding:17px;text-align:center;
        border-bottom:2px solid #d6a52b}
      header h1{color:#ffd45a;margin:0}
      .container{max-width:1100px;margin:auto;padding:15px}
      .panel{background:#141e30;border:1px solid #34445c;
        border-radius:14px;padding:18px;margin:14px 0}
      .gold{color:#ffd45a}
      .btn{display:inline-block;background:linear-gradient(90deg,#bd8420,#ffe17b);
        color:#17120a;border:0;border-radius:9px;padding:12px 18px;
        font-weight:bold;text-decoration:none;cursor:pointer;margin:4px}
      input,select{width:100%;padding:13px;margin:8px 0;
        border-radius:8px;border:1px solid #52627a;background:#0c1422;color:white}
      .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:12px}
      .game{background:linear-gradient(145deg,#202e47,#101827);
        border:1px solid #53617a;border-radius:13px;padding:17px 8px;
        text-align:center;text-decoration:none;color:white;transition:.2s}
      .game:hover{transform:translateY(-5px);border-color:#ffd45a}
      .game .icon{font-size:36px}
      .game strong{display:block;margin-top:8px}
      .stage{height:230px;background:radial-gradient(circle,#263e62,#101827 70%);
        border:2px solid #d7a735;border-radius:18px;display:flex;
        align-items:center;justify-content:center;flex-direction:column;
        overflow:hidden;margin:15px 0}
      .stage .symbol{font-size:65px;animation:float 1.5s infinite alternate}
      @keyframes float{from{transform:translateY(-8px) rotate(-5deg)}
        to{transform:translateY(8px) rotate(5deg)}}
      .spin{animation:spin 1.2s linear infinite}
      @keyframes spin{to{transform:rotate(360deg)}}
      .result{font-size:25px;font-weight:bold;text-align:center;padding:12px}
      .win{color:#55ff9b}.lose{color:#ff7474}
      .muted{color:#aab6c9;font-size:13px}
      .top{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
      footer{text-align:center;color:#8290a5;padding:25px}
    </style>
  </head>
  <body>
    <header><h1>👑 BD2281</h1><div class="muted">DEMO GAME ARENA</div></header>
    ${body}
    <footer>BD2281 • Free entertainment demo • No real money</footer>
  </body></html>`;
}

function currentUser(req) {
  return users.find(u => u.username === req.session.username);
}

function requireLogin(req, res, next) {
  if (!req.session.username) return res.redirect("/login");
  next();
}

app.get("/", (req, res) => {
  res.redirect(req.session.username ? "/games" : "/login");
});

app.get("/register", (req, res) => {
  res.send(page("Register", `
    <div class="container"><div class="panel">
      <h2 class="gold">নতুন অ্যাকাউন্ট তৈরি</h2>
      <form method="POST">
        <input name="username" placeholder="Username" required>
        <input name="password" type="password" placeholder="Password" required>
        <button class="btn">Register</button>
      </form>
      <a class="gold" href="/login">Login</a>
    </div></div>
  `));
});

app.post("/register", async (req, res) => {
  const username = (req.body.username || "").trim();
  const password = req.body.password || "";

  if (username.length < 3 || password.length < 4) {
    return res.send("Username কমপক্ষে ৩ অক্ষর এবং password ৪ অক্ষর দিন।");
  }

  if (username.toLowerCase() === ADMIN_USERNAME.toLowerCase() ||
      users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
    return res.send("এই username আগে থেকেই আছে।");
  }

  const hash = await bcrypt.hash(password, 10);
  users.push({ username, password: hash, score: 0 });
  req.session.username = username;
  res.redirect("/games");
});

app.get("/login", (req, res) => {
  res.send(page("Login", `
    <div class="container"><div class="panel">
      <h2 class="gold">BD2281 Login</h2>
      <form method="POST">
        <input name="username" placeholder="Username" required>
        <input name="password" type="password" placeholder="Password" required>
        <button class="btn">Login</button>
      </form>
      <a class="gold" href="/register">Create Account</a>
    </div></div>
  `));
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    req.session.username = ADMIN_USERNAME;
    req.session.admin = true;
    return res.redirect("/admin");
  }

  const user = users.find(u => u.username === username);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.send("Login ভুল হয়েছে। <a href='/login'>আবার চেষ্টা করুন</a>");
  }

  req.session.username = user.username;
  req.session.admin = false;
  res.redirect("/games");
});

app.get("/games", requireLogin, (req, res) => {
  if (req.session.admin) return res.redirect("/admin");

  const user = currentUser(req);
  if (!user) return res.redirect("/login");

  let body = `<div class="container">
    <div class="panel top">
      <div><h2 class="gold">স্বাগতম ${user.username}</h2>
      <div>🏆 আপনার স্কোর: <b class="gold">${user.score}</b></div></div>
      <div><a class="btn" href="/logout">Logout</a></div>
    </div>
    <div class="panel"><h2 class="gold">🎮 ১০০টি ডেমো গেম</h2>
    <p class="muted">গেম বেছে নিয়ে বিনামূল্যে খেলুন।</p></div>`;

  for (const category of categories) {
    body += `<div class="panel"><h2 class="gold">${category[1]} ${category[0]}</h2>
      <div class="grid">`;

    const group = games.filter(g => g.category === category[0]);
    for (const game of group) {
      body += `<a class="game" href="/game/${game.id}">
        <div class="icon">${game.icon}</div>
        <strong>${game.name}</strong>
        <div class="muted">PLAY NOW</div>
      </a>`;
    }
    body += `</div></div>`;
  }

  body += `</div>`;
  res.send(page("Games", body));
});

app.get("/game/:id", requireLogin, (req, res) => {
  const game = games.find(g => g.id === req.params.id);
  const user = currentUser(req);
  if (!game || !user) return res.redirect("/games");

  const body = `<div class="container">
    <a class="btn" href="/games">← সব গেম</a>
    <div class="panel">
      <div class="top">
        <h2 class="gold">${game.icon} ${game.name}</h2>
        <div>🏆 স্কোর: <b class="gold">${user.score}</b></div>
      </div>
      <div class="stage" id="stage">
        <div class="symbol" id="symbol">${game.icon}</div>
        <h2 id="stageText">${game.name}</h2>
      </div>
      <p class="muted">চ্যালেঞ্জ লেভেল নির্বাচন করুন। এটি বাজি নয়, শুধু গেমের কঠিনতার মাত্রা।</p>
      <form method="POST" action="/game/${game.id}/round">
        <label>চ্যালেঞ্জ লেভেল (১–১০০০)</label>
        <input type="number" name="level" min="1" max="1000" value="100" required>
        <button class="btn" type="submit">▶ খেলা শুরু করুন</button>
      </form>
      <p class="muted">জিতলে ১০ স্কোর যোগ হবে। হারলে স্কোর কাটা হবে না।</p>
    </div>
  </div>`;

  res.send(page(game.name, body));
});

app.post("/game/:id/round", requireLogin, (req, res) => {
  const game = games.find(g => g.id === req.params.id);
  const user = currentUser(req);
  const level = Number(req.body.level);

  if (!game || !user) return res.redirect("/games");
  if (!Number.isInteger(level) || level < 1 || level > 1000) {
    return res.send("লেভেল ১ থেকে ১০০০-এর মধ্যে দিন।");
  }

  const won = Math.random() < 0.5;
  if (won) user.score += 10;

  const result = won
    ? `<div class="result win">🎉 অভিনন্দন! আপনি জিতেছেন!</div>
       <p class="result">+১০ স্কোর</p>`
    : `<div class="result lose">😔 এই রাউন্ডে জিততে পারেননি!</div>
       <p class="result">কোনো স্কোর কাটা হয়নি।</p>`;

  const body = `<div class="container"><div class="panel">
    <h2 class="gold">${game.icon} ${game.name}</h2>
    <div class="stage">
      <div class="symbol">${won ? "🏆" : "🎮"}</div>
      <h2>${won ? "YOU WIN" : "TRY AGAIN"}</h2>
    </div>
    ${result}
    <p class="result">আপনার মোট স্কোর: <span class="gold">${user.score}</span></p>
    <p class="muted">চ্যালেঞ্জ লেভেল: ${level}</p>
    <a class="btn" href="/game/${game.id}">আবার খেলুন</a>
    <a class="btn" href="/games">সব গেম</a>
  </div></div>`;

  res.send(page("Game Result", body));
});

app.get("/admin", (req, res) => {
  if (!req.session.admin) return res.redirect("/login");

  const rows = users.map(u =>
    `<tr><td>${u.username}</td><td>${u.score}</td></tr>`
  ).join("");

  res.send(page("Admin", `
    <div class="container"><div class="panel">
      <h2 class="gold">👑 BD2281 Admin Panel</h2>
      <p>মোট ইউজার: ${users.length}</p>
      <h3 class="gold">ফ্রি স্কোর যোগ করুন</h3>
      <form method="POST" action="/admin/add-score">
        <input name="username" placeholder="User username" required>
        <input name="points" type="number" min="1" max="100000" placeholder="স্কোর" required>
        <button class="btn">স্কোর যোগ করুন</button>
      </form>
      <h3 class="gold">ইউজার তালিকা</h3>
      <table width="100%" cellpadding="10">
        <tr><th>Username</th><th>Score</th></tr>${rows}
      </table>
      <a class="btn" href="/logout">Logout</a>
    </div></div>
  `));
});

app.post("/admin/add-score", (req, res) => {
  if (!req.session.admin) return res.redirect("/login");

  const user = users.find(u => u.username === req.body.username);
  const points = Number(req.body.points);

  if (!user || !Number.isInteger(points) || points < 1 || points > 100000) {
    return res.send("ইউজার বা স্কোর সঠিক নয়। <a href='/admin'>ফিরে যান</a>");
  }

  user.score += points;
  res.redirect("/admin");
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/login"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("BD2281 running on port " + PORT);
});
