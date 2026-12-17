

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || "bd2281-secret",
  resave: false,
  saveUninitialized: false
}));

let users = [];

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "change-this-password";

function auth(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  next();
}

function page(title, content) {
  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${title}</title>
    <style>
      body{background:#101018;color:white;font-family:Arial;text-align:center;padding:20px}
      .box{background:#222232;padding:22px;border-radius:18px;max-width:420px;margin:20px auto}
      input{padding:13px;margin:8px;border-radius:8px;border:0;max-width:90%}
      button{background:#e6b82e;color:#111;border:0;padding:13px 25px;border-radius:10px;font-weight:bold;font-size:17px;margin:10px}
      a{color:#e6b82e}
      .screen{font-size:48px;min-height:100px;margin:30px 0}
      .spin{animation:spin .2s linear infinite}
      @keyframes spin{to{transform:rotate(360deg)}}
      .shake{animation:shake .12s infinite}
      @keyframes shake{0%{transform:rotate(-12deg)}50%{transform:rotate(12deg)}100%{transform:rotate(-12deg)}}
      .rocket{display:inline-block;font-size:60px;animation:fly .6s ease-in-out infinite alternate}
      @keyframes fly{from{transform:translateY(20px)}to{transform:translateY(-35px)}}
      .card{display:inline-block;background:white;color:#111;padding:25px 35px;border-radius:12px;animation:flip .8s}
      @keyframes flip{from{transform:rotateY(0)}to{transform:rotateY(360deg)}}
      button:disabled{opacity:.5}
    </style>
  </head>
  <body>${content}</body>
  </html>`;
}

app.get("/", (req,res) => {
  if (!req.session.user) return res.redirect("/login");
  res.redirect(req.session.user.admin ? "/admin" : "/home");
});

app.get("/register", (req,res) => {
  res.send(page("Register", `
    <div class="box">
      <h2>BD2281 Registration</h2>
      <form method="POST">
        <input name="username" placeholder="Username" required><br>
        <input name="password" type="password" placeholder="Password" required><br>
        <button>Register</button>
      </form>
      <a href="/login">Login</a>
    </div>
  `));
});

app.post("/register", async (req,res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (!username || password.length < 4) return res.send("Invalid username or password");
  if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
    return res.send("Username already exists");
  }

  const hash = await bcrypt.hash(password, 10);
  users.push({ username, password:hash, coins:100, admin:false });
  res.redirect("/login");
});

app.get("/login", (req,res) => {
  res.send(page("Login", `
    <div class="box">
      <h2>BD2281 Login</h2>
      <form method="POST">
        <input name="username" placeholder="Username" required><br>
        <input name="password" type="password" placeholder="Password" required><br>
        <button>Login</button>
      </form>
      <a href="/register">Create Account</a>
    </div>
  `));
});

app.post("/login", async (req,res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    req.session.user = {username, admin:true};
    return req.session.save(() => res.redirect("/admin"));
  }

  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.send("Wrong username or password");
  }

  req.session.user = {username:user.username, admin:false};
  req.session.save(() => res.redirect("/home"));
});

app.get("/home", auth, (req,res) => {
  if (req.session.user.admin) return res.redirect("/admin");
  const user = users.find(u => u.username === req.session.user.username);
  res.send(page("BD2281 Home", `
    <div class="box">
      <h2>Welcome ${user.username}</h2>
      <h3>🪙 Coins: ${user.coins}</h3>
      <a href="/games">Play Games</a><br><br>
      <a href="/logout">Logout</a>
    </div>
  `));
});

app.get("/games", auth, (req,res) => {
  if (req.session.user.admin) return res.redirect("/admin");
  const games = [
    ["slot","🎰","Slot Game"],
    ["crash","🚀","Crash Game"],
    ["dice","🎲","Dice Game"],
    ["card","🃏","Card Game"],
    ["lucky","🍀","Lucky Number"],
    ["puzzle","🧩","Puzzle Game"]
  ];
  res.send(page("Games", `
    <h2>🎮 BD2281 Games</h2>
    <div class="box">
      ${games.map(g => `<p><a href="/game/${g[0]}">${g[1]} ${g[2]}</a></p>`).join("")}
      <a href="/home">Home</a>
    </div>
  `));
});

app.get("/game/:name", auth, (req,res) => {
  const name = req.params.name;
  const allowed = ["slot","crash","dice","card","lucky","puzzle"];
  if (!allowed.includes(name) || req.session.user.admin) return res.redirect("/games");

  const user = users.find(u => u.username === req.session.user.username);
  const titles = {
    slot:"🎰 Slot Game", crash:"🚀 Crash Game",
    dice:"🎲 Dice Game", card:"🃏 Card Game",
    lucky:"🍀 Lucky Number", puzzle:"🧩 Puzzle Game"
  };

  res.send(page(titles[name], `
    <h2>${titles[name]}</h2>
    <div class="box">
      <p>🪙 Coins: <b id="coins">${user.coins}</b></p>
      <div id="screen" class="screen">${
        name==="slot"?"🍒 🍋 🍇":
        name==="crash"?"🚀":
        name==="dice"?"🎲":
        name==="card"?"🂠":
        name==="lucky"?"🍀":"2 + 3 = ?"
      }</div>
      ${name==="puzzle"?'<input id="answer" type="number" placeholder="Answer">':""}
      <button id="play" onclick="playGame()">PLAY</button>
      <p id="message">খেলতে PLAY চাপুন</p>
    </div>
    <a href="/games">Back to Games</a>

    <script>
      const game = "${name}";
      const screen = document.getElementById("screen");
      const message = document.getElementById("message");
      const button = document.getElementById("play");

      async function playGame(){
        button.disabled = true;
        message.innerText = "খেলা চলছে...";

        if(game==="slot" || game==="lucky"){
          screen.className="screen spin";
          screen.innerText=game==="slot"?"🍒 🍋 🍇":"🍀";
        }
        if(game==="dice"){
          screen.className="screen shake";
          screen.innerText="🎲";
        }
        if(game==="crash"){
          screen.innerHTML='<span class="rocket">🚀</span>';
        }
        if(game==="card"){
          screen.innerHTML='<div class="card">🂠</div>';
        }

        try{
          const answer=document.getElementById("answer")?.value || "";
          const response=await fetch("/game/"+game+"/play",{
            method:"POST",
            headers:{"Content-Type":"application/x-www-form-urlencoded"},
            body:new URLSearchParams({answer})
          });
          const data=await response.json();
          if(!response.ok) throw new Error(data.message || "Error");

          let count=0;
          const animation=setInterval(()=>{
            count++;
            if(game==="slot") screen.innerText=["🍒 🍋 🍇","⭐ 💎 🍋","🍇 🍒 ⭐"][count%3];
            if(game==="lucky") screen.innerText=Math.floor(Math.random()*10)+1;
            if(game==="dice") screen.innerText=["⚀","⚁","⚂","⚃","⚄","⚅"][Math.floor(Math.random()*6)];
            if(count>=12){
              clearInterval(animation);
              showResult(data);
            }
          },120);

          if(game==="crash"){
            let x=1;
            const timer=setInterval(()=>{
              x+=0.2;
              screen.innerHTML='<span class="rocket">🚀</span><br>'+x.toFixed(1)+'x';
              if(x>=Number(data.result)){
                clearInterval(timer);
                showResult(data);
              }
            },120);
          }

          if(game==="card"){
            setTimeout(()=>showResult(data),1200);
          }

        }catch(e){
          message.innerText=e.message;
          button.disabled=false;
        }
      }

      function showResult(data){
        screen.className="screen";
        if(game==="slot") screen.innerText=data.result;
        if(game==="crash") screen.innerText="🚀 "+data.result+"x";
        if(game==="dice") screen.innerText="🎲 "+data.result;
        if(game==="card") screen.innerHTML='<div class="card">'+data.result+'</div>';
        if(game==="lucky") screen.innerText="🍀 "+data.result;
        if(game==="puzzle") screen.innerText="🧩 2 + 3 = 5";

        document.getElementById("coins").innerText=data.coins;
        message.innerText=data.win?"🎉 ১০ কয়েন পেয়েছেন!":"আবার চেষ্টা করুন!";
        button.disabled=false;
      }
    </script>
  `));
});

app.post("/game/:name/play", auth, (req,res) => {
  const name=req.params.name;
  if(req.session.user.admin) return res.status(403).json({message:"Not allowed"});

  const user=users.find(u=>u.username===req.session.user.username);
  if(!user) return res.status(401).json({message:"Login required"});

  let result, win=false;

  if(name==="slot"){
    const s=["🍒","🍋","🍇","⭐","💎"];
    const a=s[Math.floor(Math.random()*s.length)];
    const b=s[Math.floor(Math.random()*s.length)];
    const c=s[Math.floor(Math.random()*s.length)];
    result=a+" "+b+" "+c;
    win=a===b && b===c;
  }
  if(name==="crash"){
    result=(1.1+Math.random()*3.9).toFixed(1);
    win=Number(result)>=2.5;
  }
  if(name==="dice"){
    result=Math.floor(Math.random()*6)+1;
    win=result>=4;
  }
  if(name==="card"){
    const cards=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
    const i=Math.floor(Math.random()*cards.length);
    result=cards[i];
    win=i>=7;
  }
  if(name==="lucky"){
    result=Math.floor(Math.random()*10)+1;
    win=result===7;
  }
  if(name==="puzzle"){
    result="5";
    win=String(req.body.answer||"").trim()==="5";
  }

  if(!["slot","crash","dice","card","lucky","puzzle"].includes(name)){
    return res.status(404).json({message:"Game not found"});
  }

  if(win) user.coins+=10;
  res.json({result,win,coins:user.coins});
});

app.get("/admin", auth, (req,res) => {
  if(!req.session.user.admin) return res.redirect("/home");
  res.send(page("Admin Panel", `
    <div class="box">
      <h2>BD2281 Admin Panel</h2>
      <h3>Total users: ${users.length}</h3>
      ${users.map(u=>`<p>${u.username} — ${u.coins} coins</p>`).join("")}
      <a href="/logout">Logout</a>
    </div>
  `));
});

app.get("/logout", (req,res) => {
  req.session.destroy(() => res.redirect("/login"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("BD2281 running on port " + PORT));
