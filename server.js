const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || "bd2281-secret",
  resave: false,
  saveUninitialized: false
}));

const users = [];
const transactions = [];

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

function page(title, body) {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>
  <style>
  body{font-family:Arial;background:#101827;color:white;text-align:center;padding:18px}
  .box{max-width:420px;margin:15px auto;background:#1e293b;padding:20px;border-radius:14px}
  input,button{padding:12px;margin:7px;border:0;border-radius:8px;width:90%;box-sizing:border-box}
  button{background:#f59e0b;color:#111;font-weight:bold}
  a{color:#38bdf8} .game{display:block;background:#334155;padding:17px;margin:10px;border-radius:10px;color:white;text-decoration:none}
  </style></head><body>${body}</body></html>`;
}

function auth(req,res,next){
  if(!req.session.user) return res.redirect("/login");
  next();
}

function currentUser(req){
  return users.find(u=>u.username===req.session.user.username);
}

app.get("/",(req,res)=>res.redirect("/login"));

app.get("/register",(req,res)=>res.send(page("Register",`
<div class="box"><h2>BD2281 Register</h2>
<form method="POST"><input name="username" placeholder="Username" required>
<input name="password" type="password" placeholder="Password" required>
<button>Register</button></form><a href="/login">Login</a></div>`)));

app.post("/register",async(req,res)=>{
  const {username,password}=req.body;
  if(users.some(u=>u.username===username)) return res.send("Username already exists");
  const hash=await bcrypt.hash(password,10);
  users.push({username,password:hash,coins:100});
  res.redirect("/login");
});

app.get("/login",(req,res)=>res.send(page("Login",`
<div class="box"><h2>BD2281 Login</h2>
<form method="POST"><input name="username" placeholder="Username" required>
<input name="password" type="password" placeholder="Password" required>
<button>Login</button></form><a href="/register">Create Account</a></div>`)));

app.post("/login",async(req,res)=>{
  const {username,password}=req.body;
  if(username===ADMIN_USERNAME && password===ADMIN_PASSWORD){
    req.session.user={username,admin:true};
    return res.redirect("/admin");
  }
  const user=users.find(u=>u.username===username);
  if(!user || !(await bcrypt.compare(password,user.password)))
    return res.send("Invalid username or password. <a href='/login'>Try again</a>");
  req.session.user={username};
  res.redirect("/home");
});

app.get("/home",auth,(req,res)=>{
  if(req.session.user.admin) return res.redirect("/admin");
  const user=currentUser(req);
  if(!user) return res.redirect("/logout");
  res.send(page("BD2281 Home",`
  <div class="box"><h1>🎮 BD2281</h1><h3>Welcome ${user.username}</h3>
  <h2>🪙 ${user.coins} Coins</h2><a class="game" href="/games">🎮 ALL GAMES</a>
  <a href="/logout">Logout</a></div>`));
});

app.get("/games",auth,(req,res)=>{
  if(req.session.user.admin) return res.redirect("/admin");
  const games=[
    ["slot","🎰 Slot Game"],["crash","🚀 Crash Demo"],
    ["dice","🎲 Dice Game"],["card","🃏 Card Game"],
    ["lucky","🍀 Lucky Number"],["puzzle","🧩 Puzzle Game"]
  ];
  res.send(page("Games",`<div class="box"><h1>🎮 Games Menu</h1>
  ${games.map(g=>`<a class="game" href="/game/${g[0]}">${g[1]}</a>`).join("")}
  <a href="/home">Back Home</a></div>`));
});

const gameNames={
  slot:"🎰 Slot Game",crash:"🚀 Crash Demo",
  dice:"🎲 Dice Game",card:"🃏 Card Game",
  lucky:"🍀 Lucky Number",puzzle:"🧩 Puzzle Game"
};

app.get("/game/:name",auth,(req,res)=>{
  const name=req.params.name;
  if(!gameNames[name]) return res.redirect("/games");
  if(req.session.user.admin) return res.redirect("/admin");
  res.send(page(gameNames[name],`
  <div class="box"><h2>${gameNames[name]}</h2>
  <p>ফ্রি ভার্চুয়াল গেম খেলুন!</p>
  <form method="POST"><button>Play Game</button></form>
  <a href="/games">Back to Games</a></div>`));
});

app.post("/game/:name",auth,(req,res)=>{
  if(req.session.user.admin) return res.redirect("/admin");
  const name=req.params.name;
  const user=currentUser(req);
  if(!user || !gameNames[name]) return res.redirect("/games");

  let win=false;
  let result="আবার চেষ্টা করুন!";
  if(name==="slot"){
    win=Math.random()<0.35;
    result=win?"তিনটি ফল মিলেছে!":"ফল মেলেনি!";
  }else if(name==="crash"){
    const multiplier=(1+Math.random()*4).toFixed(2);
    win=true; result="Demo multiplier: "+multiplier+"x";
  }else if(name==="dice"){
    const a=1+Math.floor(Math.random()*6);
    const b=1+Math.floor(Math.random()*6);
    win=a===b; result=`Dice: ${a} এবং ${b}`;
  }else if(name==="card"){
    const a=1+Math.floor(Math.random()*13);
    const b=1+Math.floor(Math.random()*13);
    win=a>b; result=`আপনার কার্ড ${a}, কম্পিউটার ${b}`;
  }else if(name==="lucky"){
    const n=1+Math.floor(Math.random()*10);
    win=n===7; result=`আপনার নম্বর: ${n}`;
  }else if(name==="puzzle"){
    const a=1+Math.floor(Math.random()*9);
    win=a===5; result=`ধাঁধা: 2 + 3 = ? আপনার নম্বর ${a}`;
  }

  if(win){user.coins+=10;result+=" — ১০টি ফ্রি কয়েন পেয়েছেন!";}
  res.send(page(gameNames[name],`<div class="box"><h2>${result}</h2>
  <h3>Coins: ${user.coins}</h3><a class="game" href="/game/${name}">Play Again</a>
  <a href="/games">All Games</a></div>`));
});

app.get("/admin",auth,(req,res)=>{
  if(!req.session.user.admin) return res.redirect("/home");
  res.send(page("Admin Panel",`
  <div class="box"><h2>BD2281 Admin Panel</h2>
  <h3>Total Users: ${users.length}</h3>
  ${users.map(u=>`<p>${u.username} — ${u.coins} coins</p>`).join("")}
  <a href="/logout">Logout</a></div>`));
});

app.get("/logout",(req,res)=>req.session.destroy(()=>res.redirect("/login")));

const PORT=process.env.PORT||3000;
app.listen(PORT,()=>console.log("BD2281 running on port "+PORT));
