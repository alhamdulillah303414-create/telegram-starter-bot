const games = new Map();

const MAX_PLAYERS = 20;
const MIN_PLAYERS = 2;

const messages = {
  welcome:
    "🎱 Baga gara HBingo dhuftan!\n" +
    "🎱 እንኳን ወደ HBingo በደህና መጡ!",
  help:
    "🎮 HBingo\n" +
    "🎮 /newgame - Tapha haaraa / አዲስ ጨዋታ\n" +
    "🎮 /join - Tapha seeni / ተቀላቀል\n" +
    "🎮 /startgame - Tapha jalqabi / ጀምር\n" +
    "🎮 /next - Lakkoofsa waami / ቁጥር ጥራ\n" +
    "🎮 /card - Kaardii kee / ካርድህ\n" +
    "🎮 /bingo - Injifannoo / አሸናፊነት\n" +
    "🎮 /endgame - Tapha xumuri / ጨዋታ ጨርስ",
};

function makeCard() {
  const ranges = [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]];
  const columns = ranges.map(([min, max]) => {
    const values = [];
    while (values.length < 5) {
      const n = Math.floor(Math.random() * (max - min + 1)) + min;
      if (!values.includes(n)) values.push(n);
    }
    return values;
  });
  const card = Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 5 }, (_, c) => columns[c][r])
  );
  card[2][2] = "FREE";
  return card;
}

function mainKeyboard() {
  return {
    reply_markup: {
      inline_keyboard: [
        [{ text: "🎮 Tapha Taphadhu / ጨዋታ ተጫወት", callback_data: "game:new" }],
        [{ text: "📖 Gargaarsa / እርዳታ", callback_data: "game:help" }],
      ],
    },
  };
}

function gameKeyboard() {
  return {
    reply_markup: {
      inline_keyboard: [
        [{ text: "👥 Tapha Seeni / ተቀላቀል", callback_data: "game:join" }],
        [{ text: "🚀 Tapha Jalqabi / ጀምር", callback_data: "game:start" }],
        [{ text: "🔢 Lakkoofsa Haaraa / ቀጣይ ቁጥር", callback_data: "game:next" }],
        [{ text: "🎟️ Kaardii Koo / ካርዴ", callback_data: "game:card" }],
        [{ text: "🏆 BINGO!", callback_data: "game:bingo" }],
        [{ text: "🛑 Tapha Xumuri / ጨርስ", callback_data: "game:end" }],
      ],
    },
  };
}

function cardKeyboard(player, called) {
  const rows = player.card.map((row, r) =>
    row.map((value, c) => {
      const marked = value === "FREE" || player.marked.has(value);
      const text = value === "FREE" ? "⭐ FREE" : `${marked ? "✅ " : ""}${value}`;
      return {
        text,
        callback_data: value === "FREE" ? "card:free" : `card:mark:${r}:${c}`,
      };
    })
  );
  rows.push([{ text: "🏆 BINGO! / አሸንፌያለሁ", callback_data: "game:bingo" }]);
  return { reply_markup: { inline_keyboard: rows } };
}

function hasBingo(player) {
  const marked = (r, c) =>
    player.card[r][c] === "FREE" || player.marked.has(player.card[r][c]);
  const lines = [];
  for (let r = 0; r < 5; r++) lines.push(Array.from({ length: 5 }, (_, c) => [r, c]));
  for (let c = 0; c < 5; c++) lines.push(Array.from({ length: 5 }, (_, r) => [r, c]));
  lines.push(Array.from({ length: 5 }, (_, i) => [i, i]));
  lines.push(Array.from({ length: 5 }, (_, i) => [i, 4 - i]));
  return lines.some(line => line.every(([r, c]) => marked(r, c)));
}

function calledText(game) {
  return [...game.called].sort((a, b) => a - b).join(", ") || "—";
}

async function sendCard(ctx, game, userId) {
  const player = game.players.get(userId);
  if (!player) return;
  const sent = await ctx.reply(
    `🎟️ ${player.name} — Kaardii Bingo / የቢንጎ ካርድ`,
    cardKeyboard(player, game.called)
  );
  player.cardMessageId = sent.message_id;
}

async function createGame(ctx) {
  const chatId = ctx.chat.id;
  if (games.has(chatId)) {
    return ctx.reply("Taphiin duraan jira. /endgame godhi.\nየቀድሞ ጨዋታ አለ። /endgame ይጠቀሙ።");
  }

  const game = {
    host: ctx.from.id,
    players: new Map(),
    called: new Set(),
    started: false,
  };
  games.set(chatId, game);

  game.players.set(ctx.from.id, {
    name: ctx.from.first_name || "Player",
    card: makeCard(),
    marked: new Set(),
    cardMessageId: null,
  });

  await ctx.reply(
    "🎱 Tapha haaraan baname! / አዲስ ጨዋታ ተፈጥሯል!\n\n" +
    "Taphattoonni button 'Tapha Seeni' tuqanii haa seenan.\n" +
    "ሌሎች ተጫዋቾች 'ተቀላቀል' የሚለውን ይጫኑ።\n\n" +
    `Taphattoota: 1/${MAX_PLAYERS} · 2 hanga 20 / ከ2 እስከ20`,
    gameKeyboard()
  );
  await sendCard(ctx, game, ctx.from.id);
}

export function registerCommands(bot) {
  bot.command("start", ctx => ctx.reply(messages.welcome, mainKeyboard()));
  bot.command("help", ctx => ctx.reply(messages.help, mainKeyboard()));
  bot.command("newgame", createGame);

  bot.command("join", async ctx => {
    const game = games.get(ctx.chat.id);
    if (!game) return ctx.reply("Jalqaba /newgame godhi. / መጀመሪያ /newgame ይጠቀሙ።");
    if (game.started) return ctx.reply("Taphi jalqabameera. / ጨዋታው ተጀምሯል።");
    if (game.players.has(ctx.from.id)) return ctx.reply("Duraan seenteetta! / አስቀድመህ ተቀላቅለሃል!");
    if (game.players.size >= MAX_PLAYERS) return ctx.reply("Taphattoonni 20 guutamaniiru. / 20 ተጫዋቾች ሞልተዋል።");

    game.players.set(ctx.from.id, {
      name: ctx.from.first_name || "Player",
      card: makeCard(),
      marked: new Set(),
      cardMessageId: null,
    });
    await ctx.reply(
      `✅ ${ctx.from.first_name || "Player"} tapha seene! / ተቀላቅሏል!\n` +
      `Taphattoota: ${game.players.size}/${MAX_PLAYERS}`,
      gameKeyboard()
    );
    await sendCard(ctx, game, ctx.from.id);
  });

  bot.command("startgame", async ctx => {
    const game = games.get(ctx.chat.id);
    if (!game) return ctx.reply("Jalqaba /newgame godhi.");
    if (ctx.from.id !== game.host) return ctx.reply("Namni tapha bane qofa jalqaba. / አስተናጋጁ ብቻ ይጀምር።");
    if (game.started) return ctx.reply("Taphi jalqabameera. / ጨዋታው ተጀምሯል።");
    if (game.players.size < MIN_PLAYERS) return ctx.reply("Taphattoonni yoo xiqqaate 2 ta'uu qabu. / ቢያንስ 2 ተጫዋቾች ያስፈልጋሉ።");
    game.started = true;
    await ctx.reply("🚀 Taphi jalqabame! Kaardii kee irratti lakkoofsa waamame tuqi.\n🚀 ጨዋታው ተጀምሯል! የተጠራውን ቁጥር በካርድህ ላይ ጫን።", gameKeyboard());
  });

  bot.command("next", async ctx => {
    const game = games.get(ctx.chat.id);
    if (!game || !game.started) return ctx.reply("Taphi hin jalqabamne. /newgame fi /join godhi.");
    if (ctx.from.id !== game.host) return ctx.reply("Hoogganaan qofa lakkoofsa waama. / አስተናጋጁ ብቻ ይጥራ።");
    if (game.called.size >= 75) return ctx.reply("Lakkoofsotni 75 xumuramaniiru. / 75ቱም ቁጥሮች ተጠናቀዋል።");

    let n;
    do { n = Math.floor(Math.random() * 75) + 1; } while (game.called.has(n));
    game.called.add(n);
    const letter = n <= 15 ? "B" : n <= 30 ? "I" : n <= 45 ? "N" : n <= 60 ? "G" : "O";
    await ctx.reply(`🔔 ${letter}-${n}\nLakkoofsota waamaman: ${calledText(game)}\n\nKaardii kee irratti ${n} tuqi. / በካርድህ ላይ ${n} ጫን።`, gameKeyboard());
  });

  bot.command("card", async ctx => {
    const game = games.get(ctx.chat.id);
    const player = game?.players.get(ctx.from.id);
    if (!player) return ctx.reply("Tapha keessa hin jirtu. /join godhi.");
    await sendCard(ctx, game, ctx.from.id);
  });

  bot.command("bingo", async ctx => {
    const game = games.get(ctx.chat.id);
    const player = game?.players.get(ctx.from.id);
    if (!game || !game.started || !player) return ctx.reply("Tapha jalqabame keessa seeni.");
    if (!hasBingo(player)) return ctx.reply("❌ Bingo hin guunne. / ገና ቢንጎ አልሞላህም።");
    await ctx.reply(`🏆 BINGO! ${player.name} INJIFATEERA!\n🏆 ቢንጎ! ${player.name} አሸንፏል!`);
    games.delete(ctx.chat.id);
  });

  bot.command("endgame", async ctx => {
    const game = games.get(ctx.chat.id);
    if (!game) return ctx.reply("Tapha hin jiru.");
    if (ctx.from.id !== game.host) return ctx.reply("Namni tapha bane qofa xumura.");
    games.delete(ctx.chat.id);
    await ctx.reply("🛑 Taphi xumurame. / ጨዋታው ተጠናቋል።", mainKeyboard());
  });

  bot.action("game:new", async ctx => {
    await ctx.answerCbQuery();
    await createGame(ctx);
  });

  bot.action("game:help", async ctx => {
    await ctx.answerCbQuery();
    await ctx.reply(messages.help);
  });

  bot.action("game:join", async ctx => {
    await ctx.answerCbQuery();
    const game = games.get(ctx.chat.id);
    if (!game) return ctx.reply("Jalqaba tapha haaraa bani. /newgame");
    if (game.started) return ctx.reply("Taphi jalqabameera.");
    if (game.players.has(ctx.from.id)) return ctx.reply("Duraan tapha keessa jirta.");
    if (game.players.size >= MAX_PLAYERS) return ctx.reply("Taphattoonni 20 guutamaniiru.");
    game.players.set(ctx.from.id, {
      name: ctx.from.first_name || "Player",
      card: makeCard(),
      marked: new Set(),
      cardMessageId: null,
    });
    await ctx.reply(`${ctx.from.first_name || "Player"} tapha seene! / ተቀላቅሏል! (${game.players.size}/${MAX_PLAYERS})`);
    await sendCard(ctx, game, ctx.from.id);
  });

  bot.action("game:start", async ctx => {
    await ctx.answerCbQuery();
    const game = games.get(ctx.chat.id);
    if (!game) return ctx.reply("Tapha hin jiru. /newgame godhi.");
    if (ctx.from.id !== game.host) return ctx.reply("Hoogganaan qofa jalqaba.");
    if (game.players.size < MIN_PLAYERS) return ctx.reply("Taphattoonni yoo xiqqaate 2 ta'uu qabu.");
    game.started = true;
    await ctx.reply("🚀 Taphi jalqabame! Host lakkoofsa waamuuf 'Lakkoofsa Haaraa' haa tuqu.");
  });

  bot.action("game:next", async ctx => {
    await ctx.answerCbQuery();
    const game = games.get(ctx.chat.id);
    if (!game?.started) return ctx.reply("Taphi hin jalqabamne.");
    if (ctx.from.id !== game.host) return ctx.reply("Hoogganaan qofa lakkoofsa waama.");
    if (game.called.size >= 75) return ctx.reply("Lakkoofsotni 75 xumuramaniiru.");
    let n;
    do { n = Math.floor(Math.random() * 75) + 1; } while (game.called.has(n));
    game.called.add(n);
    const letter = n <= 15 ? "B" : n <= 30 ? "I" : n <= 45 ? "N" : n <= 60 ? "G" : "O";
    await ctx.reply(`🔔 Lakkoofsi waamame: ${letter}-${n}\n🔔 የተጠራው ቁጥር: ${letter}-${n}\n\n${calledText(game)}`);
  });

  bot.action("game:card", async ctx => {
    await ctx.answerCbQuery();
    const game = games.get(ctx.chat.id);
    if (!game?.players.has(ctx.from.id)) return ctx.reply("Jalqaba tapha seeni /join.");
    await sendCard(ctx, game, ctx.from.id);
  });

  bot.action("game:bingo", async ctx => {
    await ctx.answerCbQuery();
    const game = games.get(ctx.chat.id);
    const player = game?.players.get(ctx.from.id);
    if (!game?.started || !player) return ctx.reply("Tapha jalqabame keessa seeni.");
    if (!hasBingo(player)) return ctx.reply("❌ Bingo hin guunne. / ቢንጎ አልሞላህም።");
    await ctx.reply(`🏆 BINGO! ${player.name} INJIFATEERA!\n🏆 ቢንጎ! ${player.name} አሸንፏል!`);
    games.delete(ctx.chat.id);
  });

  bot.action("game:end", async ctx => {
    await ctx.answerCbQuery();
    const game = games.get(ctx.chat.id);
    if (!game) return ctx.reply("Tapha hin jiru.");
    if (ctx.from.id !== game.host) return ctx.reply("Namni tapha bane qofa xumura.");
    games.delete(ctx.chat.id);
    await ctx.reply("🛑 Taphi xumurame. / ጨዋታው ተጠናቋል።", mainKeyboard());
  });

  bot.action(/^card:mark:(\d):(\d)$/, async ctx => {
    const game = games.get(ctx.chat.id);
    const player = game?.players.get(ctx.from.id);
    if (!game?.started || !player) {
      return ctx.answerCbQuery("Tapha jalqabame keessa hin jirtu.", { show_alert: true });
    }
    const r = Number(ctx.match[1]);
    const c = Number(ctx.match[2]);
    const value = player.card[r][c];
    if (value === "FREE") return ctx.answerCbQuery("FREE duraan mallatteeffameera.");
    if (!game.called.has(value)) {
      return ctx.answerCbQuery("Lakkoofsi kun amma hin waamamne!", { show_alert: true });
    }
    if (player.marked.has(value)) player.marked.delete(value);
    else player.marked.add(value);
    await ctx.answerCbQuery(player.marked.has(value) ? "Mallatteeffame!" : "Mallattoo haqame.");
    try {
      await ctx.editMessageReplyMarkup(cardKeyboard(player, game.called).reply_markup);
    } catch (_) {
      // A stale card message can be refreshed with /card.
    }
  });

  bot.action("card:free", ctx => ctx.answerCbQuery("FREE duraan mallatteeffameera."));
    }
