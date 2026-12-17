app.get("/games"app.get("/games",auth,(req,res)=>{
  if(req.session.user.admin) return res.redirect("/admin");

  const games=[
    ["slot","🎰","SLOT GAME","Spin & Win"],
    ["crash","🚀","CRASH GAME","Rocket Multiplier"],
    ["dice","🎲","DICE GAME","Roll The Dice"],
    ["card","🃏","CARD GAME","Play Your Cards"],
    ["lucky","🍀","LUCKY NUMBER","Try Your Luck"],
    ["puzzle","🧩","PUZZLE GAME","Solve The Puzzle"]
  ];

  res.send(page("BD2281 Casino",`
  <style>
    body{background:#080808;color:#fff}
    .casino{max-width:500px;margin:auto}
    .gold{color:#f8cf55}
    .balance{background:#19130a;border:1px solid #bd9132;
      border-radius:14px;padding:16px;margin:18px 0}
    .games{display:grid;grid-template-columns:1fr 1fr;gap:13px}
    .gamecard{display:block;text-decoration:none;color:#fff;
      background:linear-gradient(145deg,#29200e,#111);
      border:1px solid #c69b3c;border-radius:15px;
      padding:20px 8px;box-shadow:0 0 12px #8c681b55}
    .emoji{font-size:42px}
    .gamecard h3{color:#f8cf55;font-size:15px}
    .play{color:#fff;background:#a77a20;padding:7px;
      border-radius:7px;display:block;margin-top:10px}
  </style>
  <div class="casino">
    <h1 class="gold">👑 BD2281</h1>
    <p>VIP GAMING CLUB</p>
    <div class="balance">
      <h3 class="gold">🪙 YOUR COINS</h3>
      <h2>${currentUser(req).coins}</h2>
    </div>
    <h2 class="gold">🎮 ALL GAMES</h2>
    <div class="games">
      ${games.map(g=>`
        <a class="gamecard" href="/game/${g[0]}">
          <div class="emoji">${g[1]}</div>
          <h3>${g[2]}</h3>
          <small>${g[3]}</small>
          <span class="play">PLAY NOW</span>
        </a>
      `).join("")}
    </div>
    <p><a href="/home">🏠 HOME</a></p>
    <p><a href="/logout">Logout</a></p>
  </div>
  `));
});
