const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || "bd2281-secret-change-me",
  resave: false,
  saveUninitialized: false
}));

let users = [];

const games = [
  ["ace", "🂡", "Super Ace"],
  ["ludo", "🎲", "Ludo"],
  ["crash", "🚀", "Crash"],
  ["slot", "🎰", "Slot"],
  ["roulette", "🎡", "Roulette"],
  ["dice", "🎲", "Dice"],
  ["lucky", "🍀", "Lucky Spin"],
  ["blackjack", "🃏", "Blackjack"],
  ["plinko", "🔵", "Plinko"],
  ["balloon", "🎈", "Balloon Pop"]
];

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-this-password";

function auth(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  next();
}

function page(title, content) {
  return `<!DOCTYPE html>
  <html lang="bn">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${title}</title>
    <style>
      *{box-sizing:border-box}
      body{margin:0;background:#101329;color:white;font-family:Arial;text-align:center}
      header{background:#20264c;padding:18px;font-size:23px;font-weight:bold}
      .box{background:#20264c;margin:15px auto;padding:20px;border-radius:16px;max-width:500px}
      input,button{padding:13px;margin:7px;border:0;border-radius:9px;font-size:16px}
      input{width:85%;max-width:300px}
      button{background:#ffc83d;color:#171717;font-weight:bold;cursor:pointer}
      a{color:#ffd65a;text-decoration:none}
      .games{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;padding:12px}
      .game{background:#252d58;border-radius:15px;padding:20px;min-height:125px}
      .emoji{font-size:42px;animation:float 2s infinite alternate}
      @keyframes float{to{transform:translateY(-8px) rotate(5deg)}}
      .spin{font-size:65px;animation:spin 1.5s linear infinite}
      @keyframes spin{to{transform:rotate(360deg)}}
      .result{font-size:28px;color:#ffe16b;padding:15px}
      .muted{color:#bdc6e8;font-size:13px}
    </style>
  </head>
  <body>
    <header>🎮 BD2281 GAMES</header>
    ${content}
  </body>
  </html>`;
}

app.get("/", (req,res) => res.redirect("/login"));

app.get("/register", (req,res) => {
  res.send(page("Register", `
    <div class="box">
      <h2>নতুন অ্যাকাউন্ট</h2>
      <form method="POST">
        <input name="username" placeholder="Username" required>
        <input name="password" type="password" placeholder="Password" required>
        <button>Register</button>
      </form>
      <a href="/login">Login</a>
    </div>
  `));
});

app.post("/register", async (req,res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username) || password.length < 6) {
    return res.send("Username 3-20 অক্ষর এবং password কমপক্ষে 6 অক্ষরের হতে হবে।");
  }

  if (users.some(u => u.username === username)) {
    return res.send("Username already exists");
  }

  users.push({
    username,
    password: await bcrypt.hash(password, 10),
    points: 0,
    admin: false
  });

  res.redirect("/login");
});

app.get("/login", (req,res) => {
  res.send(page("Login", `
    <div class="box">
      <h2>🔐 Login</h2>
      <form method="POST">
        <input name="username" placeholder="Username" required>
        <input name="password" type="password" placeholder="Password" required>
        <button>Login</button>
      </form>
      <a href="/register">Create account</a>
    </div>
  `));
});

app.post("/login", async (req,res) => {
  const username = String(req.body.username || "");
  const password = String(req.body.password || "");

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    req.session.user = { username, admin:true };
    return req.session.save(() => res.redirect("/admin"));
  }

  const user = users.find(u => u.username === username);
  if (!user || !(await bcrypt.compare(password,user.password))) {
    return res.send("ভুল Username অথবা Password");
  }

  req.session.user = { username:user.username, admin:false };
  req.session.save(() => res.redirect("/home"));
});

app.get("/home", auth, (req,res) => {
  if (req.session.user.admin) return res.redirect("/admin");

  const user = users.find(u => u.username === req.session.user.username);
  if (!user) return res.redirect("/logout");

  res.send(page("Home", `
    <div class="box">
      <h2>স্বাগতম ${user.username}</h2>
      <h2>⭐ Points: ${user.points}</h2>
      <p class="muted">বিনামূল্যের ভার্চুয়াল গেম পয়েন্ট</p>
      <a href="/games">🎮 Play Games</a><br><br>
      <a href="/logout">Logout</a>
    </div>
  `));
});

app.get("/games", auth, (req,res) => {
  if (req.session.user.admin) return res.redirect("/admin");

  const cards = games.map(g => `
    <a href="/game/${g[0]}">
      <div class="game">
        <div class="emoji">${g[1]}</div>
        <h3>${g[2]}</h3>
        <span>Play Now</span>
      </div>
    </a>
  `).join("");

  res.send(page("Games", `
    <div class="box">
      <h2>🕹️ Choose Your Game</h2>
      <a href="/home">Home</a>
    </div>
    <div class="games">${cards}</div>
  `));
});

app.get("/game/:name", auth, (req,res) => {
  if (req.session.user.admin) return res.redirect("/admin");

  const game = games.find(g => g[0] === req.params.name);
  if (!game) return res.send("Game not found");

  const user = users.find(u => u.username === req.session.user.username);
  if (!user) return res.redirect("/logout");

  res.send(page(game[2], `
    <div class="box">
      <h2>${game[1]} ${game[2]}</h2>
      <h3>⭐ Points: ${user.points}</h3>
      <div class="spin" id="animation">${game[1]}</div>
      <div class="result" id="result">Ready to play?</div>
      <p class="muted">ফ্রি খেলো এবং পয়েন্ট অর্জন করো</p>
      <button onclick="play()">PLAY</button>
      <br><br>
      <a href="/games">Back to Games</a>
    </div>
    <script>
      let busy = false;
      async function play(){
        if(busy) return;
        busy = true;
        const result = document.getElementById("result");
        const animation = document.getElementById("animation");
        result.textContent = "Playing...";
        animation.style.animationDuration = ".3s";

        await new Promise(resolve => setTimeout(resolve,1200));

        try {
          const response = await fetch("/game/${game[0]}/play", {
            method:"POST"
          });
          const data = await response.json();
          result.textContent = data.message;
          animation.style.animationDuration = "1.5s";
          if(data.points !== undefined) {
            document.querySelector("h3").textContent = "⭐ Points: " + data.points;
          }
        } catch(e) {
          result.textContent = "আবার চেষ্টা করো";
        }
        busy = false;
      }
    </script>
  `));
});

app.post("/game/:name/play", auth, (req,res) => {
  if (req.session.user.admin) return res.status(403).json({message:"Not allowed"});

  const game = games.find(g => g[0] === req.params.name);
  const user = users.find(u => u.username === req.session.user.username);

  if (!game || !user) return res.status(404).json({message:"Game not found"});

  // Free-play score: no wager and no points are risked.
  const won = Math.random() < 0.5;
  const earned = won ? 5 : 1;
  user.points += earned;

  res.json({
    message: won ? "🎉 অভিনন্দন! ৫ পয়েন্ট পেয়েছ!" : "👏 খেলেছ! ১ পয়েন্ট পেয়েছ!",
    points:user.points
  });
});

app.get("/admin", auth, (req,res) => {
  if (!req.session.user.admin) return res.redirect("/home");

  res.send(page("Admin Panel", `
    <div class="box">
      <h2>👑 BD2281 Admin</h2>
      <h3>Total Users: ${users.length}</h3>
      ${users.map(u => `
        <div class="box">
          <h3>${u.username}</h3>
          <p>Points: ${u.points}</p>
          <form method="POST" action="/admin/add-points">
            <input type="hidden" name="username" value="${u.username}">
            <input type="number" name="amount" min="1" max="1000000" placeholder="Points" required>
            <button>Add Points</button>
          </form>
        </div>
      `).join("")}
      <a href="/logout">Logout</a>
    </div>
  `));
});

app.post("/admin/add-points", auth, (req,res) => {
  if (!req.session.user.admin) return res.status(403).send("Admin only");

  const username = String(req.body.username || "");
  const amount = Number(req.body.amount);

  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000000) {
    return res.send("Invalid amount");
  }

  const user = users.find(u => u.username === username);
  if (!user) return res.send("User not found");

  user.points += amount;
  res.redirect("/admin");
});

app.get("/logout", (req,res) => {
  req.session.destroy(() => res.redirect("/login"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("BD2281 running on " + PORT));
