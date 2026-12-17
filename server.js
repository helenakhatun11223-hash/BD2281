
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");

const app = express();
app.use(express.urlencoded({extended:true}));
app.use(express.json());

app.use(session({
  secret: process.env.SESSION_SECRET || "bd2281-secret",
  resave:false,
  saveUninitialized:false
}));

const users = [];

const ADMIN = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASS = process.env.ADMIN_PASSWORD || "change-this-password";

const games = [
  ["ace","🂡","SUPER ACE"],
  ["ludo","🎲","LUDO"],
  ["crash","🚀","CRASH"],
  ["slot","🎰","SLOT"],
  ["roulette","🎡","ROULETTE"],
  ["dice","🎲","DICE"],
  ["lucky","🍀","LUCKY SPIN"],
  ["blackjack","🃏","BLACKJACK"],
  ["plinko","🔵","PLINKO"],
  ["balloon","🎈","BALLOON POP"]
];

function auth(req,res,next){
  if(!req.session.user) return res.redirect("/login");
  next();
}

function layout(title,content){
return `<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
*{box-sizing:border-box}
body{
 margin:0;background:#08090d;color:white;
 font-family:Arial,sans-serif;
}
header{
 background:linear-gradient(120deg,#171717,#48340c,#171717);
 padding:22px;text-align:center;
 color:#ffd86a;font-size:25px;font-weight:bold;
 border-bottom:1px solid #a77b24;
}
nav{
 display:flex;justify-content:space-around;
 padding:14px;background:#141414;
 position:sticky;top:0;
}
a{color:#f5cd69;text-decoration:none}
.hero{
 margin:18px;padding:25px;border-radius:18px;
 background:linear-gradient(130deg,#30230a,#121212,#46330b);
 border:1px solid #a77b24;text-align:center;
}
.hero h1{color:#ffd76b}
.balance{
 background:#1a1a1a;padding:15px;
 border:1px solid #b68a2e;border-radius:13px;
 text-align:center;margin:15px;
 color:#ffdc76;font-size:20px;
}
.games{
 display:grid;grid-template-columns:repeat(2,1fr);
 gap:13px;padding:14px;
}
.game{
 background:linear-gradient(145deg,#29251b,#101010);
 border:1px solid #84651f;border-radius:16px;
 padding:20px 8px;text-align:center;
 box-shadow:0 5px 20px #000;
 transition:.3s;
}
.game:active{transform:scale(.95)}
.game .emoji{font-size:45px;animation:float 2s infinite alternate}
@keyframes float{
 from{transform:translateY(0)}
 to{transform:translateY(-9px)}
}
.box{
 max-width:480px;margin:25px auto;
 padding:22px;background:#171717;
 border:1px solid #a77b24;border-radius:18px;
 text-align:center;
}
input,button,select{
 padding:13px;margin:7px;border-radius:9px;
 border:1px solid #98701f;font-size:16px;
}
input{width:85%;background:#080808;color:white}
button{
 background:linear-gradient(120deg,#ffe28b,#b47b15);
 color:#17120a;font-weight:bold;cursor:pointer;
}
.result{font-size:26px;color:#ffd66d;margin:20px}
.spin{font-size:75px;animation:rotate 3s linear infinite}
@keyframes rotate{to{transform:rotate(360deg)}}
small{color:#aaa}
</style>
</head>
<body>
<header>👑 BD2281</header>
${content}
</body></html>`;
}

app.get("/",(req,res)=>res.redirect("/login"));

app.get("/register",(req,res)=>{
res.send(layout("Register",`
<div class="box">
<h2>CREATE ACCOUNT</h2>
<form method="POST">
<input name="username" placeholder="Username" required>
<input name="password" type="password" placeholder="Password" required>
<button>REGISTER</button>
</form>
<a href="/login">Login</a>
</div>`));
});

app.post("/register",async(req,res)=>{
const username=String(req.body.username||"").trim();
const password=String(req.body.password||"");

if(!/^[a-zA-Z0-9_]{3,20}$/.test(username)||password.length<6)
return res.send("Username 3-20 characters and password minimum 6 characters");

if(users.some(u=>u.username===username))
return res.send("Username already exists");

users.push({
username,
password:await bcrypt.hash(password,10),
points:0
});

res.redirect("/login");
});

app.get("/login",(req,res)=>{
res.send(layout("Login",`
<div class="box">
<h2>WELCOME BACK</h2>
<form method="POST">
<input name="username" placeholder="Username" required>
<input name="password" type="password" placeholder="Password" required>
<button>LOGIN</button>
</form>
<a href="/register">Create Account</a>
</div>`));
});

app.post("/login",async(req,res)=>{
const username=String(req.body.username||"");
const password=String(req.body.password||"");

if(username===ADMIN&&password===ADMIN_PASS){
req.session.user={username,admin:true};
return req.session.save(()=>res.redirect("/admin"));
}

const user=users.find(u=>u.username===username);
if(!user||!(await bcrypt.compare(password,user.password)))
return res.send("Wrong username or password");

req.session.user={username,admin:false};
req.session.save(()=>res.redirect("/home"));
});

app.get("/home",auth,(req,res)=>{
if(req.session.user.admin)return res.redirect("/admin");
const u=users.find(x=>x.username===req.session.user.username);
if(!u)return res.redirect("/logout");

res.send(layout("Home",`
<nav>
<a href="/home">HOME</a>
<a href="/games">GAMES</a>
<a href="/logout">LOGOUT</a>
</nav>
<div class="hero">
<h1>WELCOME TO BD2281</h1>
<p>PREMIUM GAME LOUNGE</p>
</div>
<div class="balance">⭐ YOUR POINTS: ${u.points}</div>
<div class="box"><a href="/games">🎮 ENTER GAME LOBBY</a></div>
<small>Free virtual game points only. No cash value.</small>
`));
});

app.get("/games",auth,(req,res)=>{
if(req.session.user.admin)return res.redirect("/admin");

const cards=games.map(g=>`
<a href="/game/${g[0]}">
<div class="game">
<div class="emoji">${g[1]}</div>
<h3>${g[2]}</h3>
<small>PLAY FREE</small>
</div></a>`).join("");

res.send(layout("Game Lobby",`
<nav><a href="/home">HOME</a><a href="/logout">LOGOUT</a></nav>
<div class="hero"><h1>GAME LOBBY</h1><p>CHOOSE YOUR GAME</p></div>
<div class="games">${cards}</div>
`));
});

app.get("/game/:name",auth,(req,res)=>{
if(req.session.user.admin)return res.redirect("/admin");

const g=games.find(x=>x[0]===req.params.name);
const u=users.find(x=>x.username===req.session.user.username);
if(!g||!u)return res.redirect("/games");

res.send(layout(g[2],`
<div class="box">
<h2>${g[1]} ${g[2]}</h2>
<div class="balance">POINTS: <span id="points">${u.points}</span></div>
<div class="spin" id="icon">${g[1]}</div>
<div class="result" id="result">READY TO PLAY</div>
<button onclick="play()">PLAY GAME</button>
<br><br><a href="/games">BACK TO LOBBY</a>
</div>
<script>
async function play(){
const b=document.querySelector("button");
const r=document.getElementById("result");
const i=document.getElementById("icon");
b.disabled=true;
r.textContent="PLAYING...";
i.style.animationDuration=".4s";
await new Promise(resolve=>setTimeout(resolve,1300));
try{
const response=await fetch("/game/${g[0]}/play",{method:"POST"});
const data=await response.json();
r.textContent=data.message;
document.getElementById("points").textContent=data.points;
}catch(e){r.textContent="Try again";}
i.style.animationDuration="3s";
b.disabled=false;
}
</script>
`));
});

app.post("/game/:name/play",auth,(req,res)=>{
if(req.session.user.admin)return res.sendStatus(403);

const g=games.find(x=>x[0]===req.params.name);
const u=users.find(x=>x.username===req.session.user.username);
if(!g||!u)return res.sendStatus(404);

const earned=Math.random()<0.5?5:1;
u.points+=earned;

res.json({
message:earned===5?"🎉 WON 5 POINTS!":"👏 PLAYED! EARNED 1 POINT",
points:u.points
});
});

app.get("/admin",auth,(req,res)=>{
if(!req.session.user.admin)return res.redirect("/home");

res.send(layout("Admin",`
<div class="box">
<h2>👑 ADMIN PANEL</h2>
<h3>Total Users: ${users.length}</h3>
${users.map(u=>`
<div class="box">
<h3>${u.username}</h3>
<p>⭐ Points: ${u.points}</p>
<form method="POST" action="/admin/add">
<input type="hidden" name="username" value="${u.username}">
<input type="number" name="amount" min="1" max="1000000" placeholder="Points" required>
<button>ADD POINTS</button>
</form>
</div>`).join("")}
<a href="/logout">LOGOUT</a>
</div>`));
});

app.post("/admin/add",auth,(req,res)=>{
if(!req.session.user.admin)return res.sendStatus(403);
const u=users.find(x=>x.username===String(req.body.username||""));
const n=Number(req.body.amount);
if(!u||!Number.isSafeInteger(n)||n<1||n>1000000)
return res.send("Invalid points");
u.points+=n;
res.redirect("/admin");
});

app.get("/logout",(req,res)=>{
req.session.destroy(()=>res.redirect("/login"));
});

const PORT=process.env.PORT||3000;
app.listen(PORT,()=>console.log("BD2281 started on "+PORT));
