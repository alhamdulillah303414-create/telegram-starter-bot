const games = new Map();
const languages = new Map();

const TEXT = {
  om: {
    welcome: "Baga gara HBingo dhuftan! 🎉\nTaphachuuf /join barreessi.\nAjajoota ilaaluuf /help barreessi.",
    help: "🎮 AJAAJOOTA HBINGO\n/start - Jalqabi\n/join - Taphaatti makami\n/card - Kaardii kee ilaali\n/status - Haala taphaa ilaali\n/bingo - Mo'uu kee mirkaneessi\n/lang om - Afaan Oromoo\n/lang am - Afaan Amaaraa\n/id - ID kee ilaali\n\nAjajoota admin:\n/newgame - Tapha haaraa jalqabi\n/draw - Lakkoofsa baasi",
    joined: "Ati tapha Bingo keessatti makamtetta! Kaardii kee:",
    already: "Ati duraan tapha kana keessa jirta.",
    noGame: "Tapha hin jalqabamne. Admin /newgame haa jedhu.",
    card: "🎟️ KAARDII BINGO KEETI:",
    status: "📊 HAALA TAPHA\n👥 Taphattoota: {players}\n🔢 Lakkoofsota baafaman: {draws}\n🎱 Lakkoofsa dhumaa: {last}",
    newGame: "🎉 Taphi Bingo haaraan jalqabame! /join jedhuun makamaa.",
    drawn: "🎱 Lakkoofsi baafame: {number}",
    noMore: "Lakkoofsi 75 hundi baafameera.",
    notJoined: "Ati tapha kana keessatti hin makamin. /join jedhu.",
    win: "🏆 BAGA GAMMADDAN! Bingo mo'attaniittu!",
    notWin: "Ammaaf hin mo'anne. Itti fufi!",
    admin: "Ajajni kun admin qofaan raawwatama.",
    adminSetup: "ADMIN_ID FadeHost keessatti sirreessi.",
    language: "Afaan Oromoo filatame.",
    id: "ID kee: {id}",
  },
  am: {
    welcome: "ወደ HBingo እንኳን በደህና መጡ! 🎉\nለመጫወት /join ይጻፉ።\nትእዛዞችን ለማየት /help ይጻፉ።",
    help: "🎮 HBINGO ትእዛዞች\n/start - ጀምር\n/join - ወደ ጨዋታው ግባ\n/card - ካርድህን አሳይ\n/status - የጨዋታውን ሁኔታ አሳይ\n/bingo - ድልህን አረጋግጥ\n/lang om - ኦሮምኛ\n/lang am - አማርኛ\n/id - ID አሳይ\n\nየአስተዳዳሪ ትእዛዞች:\n/newgame - አዲስ ጨዋታ\n/draw - ቁጥር አውጣ",
    joined: "ወደ Bingo ጨዋታ ገብተዋል! ካርድዎ:",
    already: "አስቀድመው ተቀላቅለዋል።",
    noGame: "ጨዋታ አልተጀመረም። አስተዳዳሪው /newgame ይጻፍ።",
    card: "🎟️ የእርስዎ BINGO ካርድ:",
    status: "📊 የጨዋታ ሁኔታ\n👥 ተጫዋቾች: {players}\n🔢 የወጡ ቁጥሮች: {draws}\n🎱 የመጨረሻ ቁጥር: {last}",
    newGame: "🎉 አዲስ Bingo ጨዋታ ተጀምሯል! /join በማለት ይቀላቀሉ።",
    drawn: "🎱 የወጣው ቁጥር: {number}",
    noMore: "ሁሉም 75 ቁጥሮች ወጥተዋል።",
    notJoined: "በዚህ ጨዋታ አልተቀላቀሉም። /join ይጻፉ።",
    win: "🏆 እንኳን ደስ አለዎት! Bingo አሸንፈዋል!",
    notWin: "እስካሁን አላሸነፉም። ይቀጥሉ!",
    admin: "ይህን ትእዛዝ አስተዳዳሪ ብቻ ሊጠቀምበት ይችላል።",
    adminSetup: "በFadeHost ውስጥ ADMIN_ID ያስተካክሉ።",
    language: "አማርኛ ተመርጧል።",
    id: "የእርስዎ ID: {id}",
  },
};

function lang(ctx) {
  return languages.get(ctx.from.id) || "om";
}

function msg(ctx, key, values = {}) {
  let result = TEXT[lang(ctx)][key];
  for (const [name, value] of Object.entries(values)) {
    result = result.replaceAll(`{${name}}`, String(value));
  }
  return result;
}

function makeCard() {
  const ranges = [
    [1, 15],
    [16, 30],
    [31, 45],
    [46, 60],
    [61, 75],
  ];

  const columns = ranges.map(([min, max]) => {
    const numbers = [];
    while (numbers.length < 5) {
      const n = Math.floor(Math.random() * (max - min + 1)) + min;
      if (!numbers.includes(n)) numbers.push(n);
    }
    return numbers;
  });

  const card = Array.from({ length: 5 }, (_, row) =>
    columns.map((column) => column[row])
  );

  card[2][2] = "FREE";
  return card;
}

function formatCard(card) {
  const header = " B    I    N    G    O";
  const rows = card.map((row) =>
    row.map((n) => String(n).padStart(4, " ")).join(" ")
  );
  return [header, ...rows].join("\n");
}

function hasBingo(card, drawn) {
  const marked = (value) => value === "FREE" || drawn.has(value);

  for (let r = 0; r < 5; r++) {
    if (card[r].every(marked)) return true;
  }

  for (let c = 0; c < 5; c++) {
    if (card.every((row) => marked(row[c]))) return true;
  }

  if ([0, 1, 2, 3, 4].every((i) => marked(card[i][i]))) {
    return true;
  }

  if ([0, 1, 2, 3, 4].every((i) => marked(card[i][4 - i]))) {
    return true;
  }

  return false;
}

function getGame(chatId) {
  return games.get(chatId);
}

export function registerCommands(bot) {
  bot.command("start", async (ctx) => {
    await ctx.reply(msg(ctx, "welcome"));
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(msg(ctx, "help"));
  });

  bot.command("lang", async (ctx) => {
    const selected = String(ctx.match || "").trim().toLowerCase();

    if (selected !== "om" && selected !== "am") {
      await ctx.reply("Afaan filadhu: /lang om ykn /lang am");
      return;
    }

    languages.set(ctx.from.id, selected);
    await ctx.reply(msg(ctx, "language"));
  });

  bot.command("id", async (ctx) => {
    await ctx.reply(msg(ctx, "id", { id: ctx.from.id }));
  });

  bot.command("newgame", async (ctx) => {
    const adminId = process.env.ADMIN_ID;

    if (!adminId) {
      await ctx.reply(msg(ctx, "adminSetup"));
      return;
    }

    if (String(ctx.from.id) !== String(adminId)) {
      await ctx.reply(msg(ctx, "admin"));
      return;
    }

    games.set(ctx.chat.id, {
      players: new Map(),
      drawn: new Set(),
      finished: false,
    });

    await ctx.reply(msg(ctx, "newGame"));
  });

  bot.command("join", async (ctx) => {
    const game = getGame(ctx.chat.id);

    if (!game || game.finished) {
      await ctx.reply(msg(ctx, "noGame"));
      return;
    }

    const userId = ctx.from.id;

    if (game.players.has(userId)) {
      await ctx.reply(msg(ctx, "already"));
      return;
    }

    const card = makeCard();

    game.players.set(userId, {
      name: ctx.from.first_name || "Player",
      card,
    });

    await ctx.reply(
      `${msg(ctx, "joined")}\n\n${formatCard(card)}`
    );
  });

  bot.command("card", async (ctx) => {
    const game = getGame(ctx.chat.id);

    if (!game) {
      await ctx.reply(msg(ctx, "noGame"));
      return;
    }

    const player = game.players.get(ctx.from.id);

    if (!player) {
      await ctx.reply(msg(ctx, "notJoined"));
      return;
    }

    await ctx.reply(
      `${msg(ctx, "card")}\n\n${formatCard(player.card)}`
    );
  });

  bot.command("status", async (ctx) => {
    const game = getGame(ctx.chat.id);

    if (!game) {
      await ctx.reply(msg(ctx, "noGame"));
      return;
    }

    const last = [...game.drawn].at(-1) ?? "-";

    await ctx.reply(
      msg(ctx, "status", {
        players: game.players.size,
        draws: game.drawn.size,
        last,
      })
    );
  });

  bot.command("draw", async (ctx) => {
    const adminId = process.env.ADMIN_ID;

    if (!adminId) {
      await ctx.reply(msg(ctx, "adminSetup"));
      return;
    }

    if (String(ctx.from.id) !== String(adminId)) {
      await ctx.reply(msg(ctx, "admin"));
      return;
    }

    const game = getGame(ctx.chat.id);

    if (!game || game.finished) {
      await ctx.reply(msg(ctx, "noGame"));
      return;
    }

    if (game.drawn.size >= 75) {
      await ctx.reply(msg(ctx, "noMore"));
      return;
    }

    let number;

    do {
      number = Math.floor(Math.random() * 75) + 1;
    } while (game.drawn.has(number));

    game.drawn.add(number);

    const letter =
      number <= 15 ? "B" :
      number <= 30 ? "I" :
      number <= 45 ? "N" :
      number <= 60 ? "G" : "O";

    await ctx.reply(
      msg(ctx, "drawn", { number: `${letter}-${number}` })
    );
  });

  bot.command("bingo", async (ctx) => {
    const game = getGame(ctx.chat.id);

    if (!game || game.finished) {
      await ctx.reply(msg(ctx, "noGame"));
      return;
    }

    const player = game.players.get(ctx.from.id);

    if (!player) {
      await ctx.reply(msg(ctx, "notJoined"));
      return;
    }

    if (hasBingo(player.card, game.drawn)) {
      game.finished = true;
      await ctx.reply(
        `${msg(ctx, "win")}\n🏆 ${player.name}`
      );
    } else {
      await ctx.reply(msg(ctx, "notWin"));
    }
  });
                          }
