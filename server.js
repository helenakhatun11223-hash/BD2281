// ===== ALL 6 ANIMATED GAMES =====

app.get("/game/:name", auth, (req, res) => {
  const name = req.params.name.toLowerCase();
  const games = ["slot", "crash", "dice", "card", "lucky", "puzzle"];

  if (!games.includes(name)) return res.send("Game not found");

  const titles = {
    slot: "🎰 Slot Game",
    crash: "🚀 Crash Game",
    dice: "🎲 Dice Game",
    card: "🃏 Card Game",
    lucky: "🍀 Lucky Number",
    puzzle: "🧩 Puzzle Game"
  };

  const coins = users.find(u => u.username === req.session.user.username)?.coins ?? 0;

  res.send(`
  <!DOCTYPE html>
  <html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${titles[name]}</title>
    <style>
      body {
        background:#101018;color:white;text-align:center;
        font-family:Arial;padding:20px
      }
      .game {
        background:#20202c;padding:25px;border-radius:18px;
        max-width:400px;margin:25px auto
      }
      button {
        background:#e6b82e;color:#111;border:0;
        padding:14px 28px;border-radius:10px;
        font-size:18px;font-weight:bold;margin:12px
      }
      .screen {
        font-size:38px;margin:30px 0;min-height:65px
      }
      .spin {animation:spin .3s linear infinite}
      @keyframes spin {to{transform:rotate(360deg)}}
      .shake {animation:shake .15s infinite}
      @keyframes shake {
        0%{transform:rotate(-10deg)}
        50%{transform:rotate(10deg)}
        100%{transform:rotate(-10deg)}
      }
      .rocket {font-size:55px;transition:transform .3s}
      .card {
        display:inline-block;background:white;color:#111;
        padding:25px 35px;border-radius:12px;
        font-size:35px;transition:transform .6s
      }
      .flipped {transform:rotateY(360deg)}
      input {
        padding:12px;border-radius:8px;font-size:18px;
        width:100px;text-align:center
      }
    </style>
  </head>
  <body>
    <h2>${titles[name]}</h2>
    <p>আপনার ভার্চুয়াল কয়েন: <b id="coins">${coins}</b></p>

    <div class="game">
      <div id="screen" class="screen">
        ${name === "slot" ? "🍒 🍋 🍇" :
          name === "crash" ? "🚀" :
          name === "dice" ? "🎲" :
          name === "card" ? "🂠" :
          name === "lucky" ? "🍀" : "2 + 3 = ?"}
      </div>

      <div id="extra">
        ${name === "puzzle" ? '<input id="answer" type="number" placeholder="উত্তর">' : ""}
      </div>

      <button onclick="playGame()">PLAY</button>
      <p id="message">খেলতে PLAY চাপুন</p>
    </div>

    <a href="/games" style="color:#e6b82e">গেম মেনুতে ফিরে যান</a>

    <script>
      const game = "${name}";
      const screen = document.getElementById("screen");
      const message = document.getElementById("message");
      const button = document.querySelector("button");

      async function playGame() {
        button.disabled = true;
        message.innerText = "খেলা চলছে...";

        const answer = document.getElementById("answer")?.value || "";

        if (game === "slot") {
          screen.className = "screen spin";
          screen.innerText = "🍒 🍋 🍇";
        }
        if (game === "dice") {
          screen.className = "screen shake";
          screen.innerText = "🎲";
        }
        if (game === "card") {
          screen.innerHTML = '<div class="card">🂠</div>';
        }
        if (game === "lucky") {
          screen.className = "screen spin";
          screen.innerText = "🍀";
        }
        if (game === "crash") {
          screen.innerHTML = '<div class="rocket">🚀</div>';
        }

        try {
          const response = await fetch("/game/" + game + "/play", {
            method: "POST",
            headers: {"Content-Type":"application/x-www-form-urlencoded"},
            body: new URLSearchParams({answer})
          });

          const data = await response.json();

          if (!response.ok) {
            message.innerText = data.message || "সমস্যা হয়েছে";
            button.disabled = false;
            return;
          }

          if (game === "crash") {
            const rocket = screen.querySelector(".rocket");
            let multiplier = 1;
            const timer = setInterval(() => {
              multiplier += 0.1;
              screen.innerHTML =
                '<div class="rocket">🚀</div><div>' +
                multiplier.toFixed(1) + 'x</div>';
              if (multiplier >= data.result) {
                clearInterval(timer);
                finish(data);
              }
            }, 100);
            return;
          }

          setTimeout(() => {
            screen.className = "screen";

            if (game === "slot") screen.innerText = data.result;
            if (game === "dice") screen.innerText = "🎲 " + data.result;
            if (game === "card") {
              screen.innerHTML = '<div class="card flipped">' +
                data.result + '</div>';
            }
            if (game === "lucky") screen.innerText = "🍀 " + data.result;
            if (game === "puzzle") screen.innerText = "🧩 2 + 3 = 5";

            finish(data);
          }, 1200);

        } catch (error) {
          message.innerText = "সার্ভার সমস্যা হয়েছে";
          button.disabled = false;
        }
      }

      function finish(data) {
        document.getElementById("coins").innerText = data.coins;
        message.innerText = data.win
          ? "🎉 অভিনন্দন! ১০ ভার্চুয়াল কয়েন পেয়েছেন!"
          : "আবার চেষ্টা করুন!";
        button.disabled = false;
      }
    </script>
  </body>
  </html>
  `);
});

app.post("/game/:name/play", auth, (req, res) => {
  const name = req.params.name.toLowerCase();
  const allowed = ["slot", "crash", "dice", "card", "lucky", "puzzle"];

  if (!allowed.includes(name)) {
    return res.status(404).json({message:"Game not found"});
  }

  const user = users.find(
    u => u.username === req.session.user.username
  );

  if (!user) return res.status(401).json({message:"Login required"});

  let result;
  let win = false;

  if (name === "slot") {
    const symbols = ["🍒", "🍋", "🍇", "⭐", "💎"];
    const a = symbols[Math.floor(Math.random() * symbols.length)];
    const b = symbols[Math.floor(Math.random() * symbols.length)];
    const c = symbols[Math.floor(Math.random() * symbols.length)];
    result = a + " " + b + " " + c;
    win = a === b && b === c;
  }

  if (name === "crash") {
    result = (1.1 + Math.random() * 3.9).toFixed(1);
    win = Number(result) >= 2.5;
  }

  if (name === "dice") {
    result = Math.floor(Math.random() * 6) + 1;
    win = result >= 4;
  }

  if (name === "card") {
    const cards = ["A", "2", "3", "4", "5", "6", "7",
                   "8", "9", "10", "J", "Q", "K"];
    const index = Math.floor(Math.random() * cards.length);
    result = cards[index];
    win = index >= 7;
  }

  if (name === "lucky") {
    result = Math.floor(Math.random() * 10) + 1;
    win = result === 7;
  }

  if (name === "puzzle") {
    result = "5";
    win = String(req.body.answer || "").trim() === "5";
  }

  if (win) user.coins += 10;

  res.json({
    result,
    win,
    coins: user.coins
  });
});

// ===== END OF GAMES =====// ===== ALL 6 ANIMATED GAMES =====

app.get("/game/:name", auth, (req, res) => {
  const name = req.params.name.toLowerCase();
  const games = ["slot", "crash", "dice", "card", "lucky", "puzzle"];

  if (!games.includes(name)) return res.send("Game not found");

  const titles = {
    slot: "🎰 Slot Game",
    crash: "🚀 Crash Game",
    dice: "🎲 Dice Game",
    card: "🃏 Card Game",
    lucky: "🍀 Lucky Number",
    puzzle: "🧩 Puzzle Game"
  };

  const coins = users.find(u => u.username === req.session.user.username)?.coins ?? 0;

  res.send(`
  <!DOCTYPE html>
  <html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${titles[name]}</title>
    <style>
      body {
        background:#101018;color:white;text-align:center;
        font-family:Arial;padding:20px
      }
      .game {
        background:#20202c;padding:25px;border-radius:18px;
        max-width:400px;margin:25px auto
      }
      button {
        background:#e6b82e;color:#111;border:0;
        padding:14px 28px;border-radius:10px;
        font-size:18px;font-weight:bold;margin:12px
      }
      .screen {
        font-size:38px;margin:30px 0;min-height:65px
      }
      .spin {animation:spin .3s linear infinite}
      @keyframes spin {to{transform:rotate(360deg)}}
      .shake {animation:shake .15s infinite}
      @keyframes shake {
        0%{transform:rotate(-10deg)}
        50%{transform:rotate(10deg)}
        100%{transform:rotate(-10deg)}
      }
      .rocket {font-size:55px;transition:transform .3s}
      .card {
        display:inline-block;background:white;color:#111;
        padding:25px 35px;border-radius:12px;
        font-size:35px;transition:transform .6s
      }
      .flipped {transform:rotateY(360deg)}
      input {
        padding:12px;border-radius:8px;font-size:18px;
        width:100px;text-align:center
      }
    </style>
  </head>
  <body>
    <h2>${titles[name]}</h2>
    <p>আপনার ভার্চুয়াল কয়েন: <b id="coins">${coins}</b></p>

    <div class="game">
      <div id="screen" class="screen">
        ${name === "slot" ? "🍒 🍋 🍇" :
          name === "crash" ? "🚀" :
          name === "dice" ? "🎲" :
          name === "card" ? "🂠" :
          name === "lucky" ? "🍀" : "2 + 3 = ?"}
      </div>

      <div id="extra">
        ${name === "puzzle" ? '<input id="answer" type="number" placeholder="উত্তর">' : ""}
      </div>

      <button onclick="playGame()">PLAY</button>
      <p id="message">খেলতে PLAY চাপুন</p>
    </div>

    <a href="/games" style="color:#e6b82e">গেম মেনুতে ফিরে যান</a>

    <script>
      const game = "${name}";
      const screen = document.getElementById("screen");
      const message = document.getElementById("message");
      const button = document.querySelector("button");

      async function playGame() {
        button.disabled = true;
        message.innerText = "খেলা চলছে...";

        const answer = document.getElementById("answer")?.value || "";

        if (game === "slot") {
          screen.className = "screen spin";
          screen.innerText = "🍒 🍋 🍇";
        }
        if (game === "dice") {
          screen.className = "screen shake";
          screen.innerText = "🎲";
        }
        if (game === "card") {
          screen.innerHTML = '<div class="card">🂠</div>';
        }
        if (game === "lucky") {
          screen.className = "screen spin";
          screen.innerText = "🍀";
        }
        if (game === "crash") {
          screen.innerHTML = '<div class="rocket">🚀</div>';
        }

        try {
          const response = await fetch("/game/" + game + "/play", {
            method: "POST",
            headers: {"Content-Type":"application/x-www-form-urlencoded"},
            body: new URLSearchParams({answer})
          });

          const data = await response.json();

          if (!response.ok) {
            message.innerText = data.message || "সমস্যা হয়েছে";
            button.disabled = false;
            return;
          }

          if (game === "crash") {
            const rocket = screen.querySelector(".rocket");
            let multiplier = 1;
            const timer = setInterval(() => {
              multiplier += 0.1;
              screen.innerHTML =
                '<div class="rocket">🚀</div><div>' +
                multiplier.toFixed(1) + 'x</div>';
              if (multiplier >= data.result) {
                clearInterval(timer);
                finish(data);
              }
            }, 100);
            return;
          }

          setTimeout(() => {
            screen.className = "screen";

            if (game === "slot") screen.innerText = data.result;
            if (game === "dice") screen.innerText = "🎲 " + data.result;
            if (game === "card") {
              screen.innerHTML = '<div class="card flipped">' +
                data.result + '</div>';
            }
            if (game === "lucky") screen.innerText = "🍀 " + data.result;
            if (game === "puzzle") screen.innerText = "🧩 2 + 3 = 5";

            finish(data);
          }, 1200);

        } catch (error) {
          message.innerText = "সার্ভার সমস্যা হয়েছে";
          button.disabled = false;
        }
      }

      function finish(data) {
        document.getElementById("coins").innerText = data.coins;
        message.innerText = data.win
          ? "🎉 অভিনন্দন! ১০ ভার্চুয়াল কয়েন পেয়েছেন!"
          : "আবার চেষ্টা করুন!";
        button.disabled = false;
      }
    </script>
  </body>
  </html>
  `);
});

app.post("/game/:name/play", auth, (req, res) => {
  const name = req.params.name.toLowerCase();
  const allowed = ["slot", "crash", "dice", "card", "lucky", "puzzle"];

  if (!allowed.includes(name)) {
    return res.status(404).json({message:"Game not found"});
  }

  const user = users.find(
    u => u.username === req.session.user.username
  );

  if (!user) return res.status(401).json({message:"Login required"});

  let result;
  let win = false;

  if (name === "slot") {
    const symbols = ["🍒", "🍋", "🍇", "⭐", "💎"];
    const a = symbols[Math.floor(Math.random() * symbols.length)];
    const b = symbols[Math.floor(Math.random() * symbols.length)];
    const c = symbols[Math.floor(Math.random() * symbols.length)];
    result = a + " " + b + " " + c;
    win = a === b && b === c;
  }

  if (name === "crash") {
    result = (1.1 + Math.random() * 3.9).toFixed(1);
    win = Number(result) >= 2.5;
  }

  if (name === "dice") {
    result = Math.floor(Math.random() * 6) + 1;
    win = result >= 4;
  }

  if (name === "card") {
    const cards = ["A", "2", "3", "4", "5", "6", "7",
                   "8", "9", "10", "J", "Q", "K"];
    const index = Math.floor(Math.random() * cards.length);
    result = cards[index];
    win = index >= 7;
  }

  if (name === "lucky") {
    result = Math.floor(Math.random() * 10) + 1;
    win = result === 7;
  }

  if (name === "puzzle") {
    result = "5";
    win = String(req.body.answer || "").trim() === "5";
  }

  if (win) user.coins += 10;

  res.json({
    result,
    win,
    coins: user.coins
  });
});

// ===== END OF GAMES =====
