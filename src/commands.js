const games = new Map()
const languages = new Map()

const text = {
  om: {
    welcome: "Baga gara HBingo dhuftan! 🎱",
    join: "Taphataa taataniittu!",
    card: "Kaardii Bingo keessan:",
    status: "Lakkoofsota waamaman:",
    admin: "Admin qofa ajaja kana fayyadamuu danda'a.",
    newgame: "Tapha haaraan jalqabame!",
    draw: "Lakkoofsi waamame:",
    bingo: "BINGO! Injifataa ta'uu keessan mirkaneessuuf admin qunnamaa.",
    help: "Ajajoota:\n/lang om - Afaan Oromoo\n/lang am - Afaan Amaaraa\n/join - Taphataa ta'i\n/card - Kaardii kee\n/status - Lakkoofsota waamaman\n/bingo - Bingo\n/draw - Lakkoofsa waami (admin)\n/newgame - Tapha haaraa (admin)"
  },
  am: {
    welcome: "ወደ HBingo እንኳን በደህና መጡ! 🎱",
    join: "ተጫዋች ሆነዋል!",
    card: "የእርስዎ የቢንጎ ካርድ:",
    status: "የተጠሩ ቁጥሮች:",
    admin: "ይህን ትእዛዝ አስተዳዳሪው ብቻ ይጠቀማል።",
    newgame: "አዲስ ጨዋታ ተጀምሯል!",
    draw: "የተጠራው ቁጥር:",
    bingo: "BINGO! አስተዳዳሪው ያረጋግጥልዎታል።",
    help: "ትእዛዞች:\n/lang om - ኦሮምኛ\n/lang am - አማርኛ\n/join - ይቀላቀሉ\n/card - ካርድ\n/status - የተጠሩ ቁጥሮች\n/bingo - ቢንጎ\n/draw - ቁጥር ጥራ (አስተዳዳሪ)\n/newgame - አዲስ ጨዋታ"
  }
}

function gameFor(chatId) {
  if (!games.has(chatId)) {
    games.set(chatId, { players: new Map(), called: [], started: false })
  }
  return games.get(chatId)
}

function lang(ctx) {
  return languages.get(ctx.from.id) || "om"
}

function cardText(card) {
  return card.map((n, i) =>
    (i % 5 === 0 ? "\n" : "") + String(n).padStart(2, " ") + " "
  ).join("")
}

export function registerCommands(bot) {
  const say = (ctx, key) => ctx.reply(text[lang(ctx)][key])

  bot.command("start", ctx => say(ctx, "welcome"))

  bot.command("help", ctx => say(ctx, "help"))

  bot.command("lang", async ctx => {
    const choice = ctx.match.trim().toLowerCase()
    if (!["om", "am"].includes(choice)) {
      return ctx.reply("Use /lang om or /lang am")
    }
    languages.set(ctx.from.id, choice)
    await ctx.reply(choice === "om" ? "Afaan Oromoo filatame." : "አማርኛ ተመርጧል።")
  })

  bot.command("join", async ctx => {
    const game = gameFor(ctx.chat.id)
    if (game.players.has(ctx.from.id)) {
      return ctx.reply("You already joined!")
    }
    const numbers = new Set()
    while (numbers.size < 25) {
      numbers.add(Math.floor(Math.random() * 75) + 1)
    }
    game.players.set(ctx.from.id, {
      name: ctx.from.first_name,
      card: [...numbers],
      marked: []
    })
    await say(ctx, "join")
    await ctx.reply(cardText([...numbers]))
  })

  bot.command("card", async ctx => {
    const player = gameFor(ctx.chat.id).players.get(ctx.from.id)
    if (!player) return ctx.reply("Please use /join first.")
    await say(ctx, "card")
    await ctx.reply(cardText(player.card))
  })

  bot.command("status", async ctx => {
    const called = gameFor(ctx.chat.id).called
    await say(ctx, "status")
    await ctx.reply(called.length ? called.join(", ") : "None yet.")
  })

  bot.command("newgame", async ctx => {
    const adminId = Number(process.env.ADMIN_ID)
    if (ctx.from.id !== adminId) return say(ctx, "admin")
    games.set(ctx.chat.id, {
      players: new Map(),
      called: [],
      started: true
    })
    await say(ctx, "newgame")
  })

  bot.command("draw", async ctx => {
    const adminId = Number(process.env.ADMIN_ID)
    if (ctx.from.id !== adminId) return say(ctx, "admin")
    const game = gameFor(ctx.chat.id)
    const remaining = Array.from({ length: 75 }, (_, i) => i + 1)
      .filter(n => !game.called.includes(n))
    if (!remaining.length) return ctx.reply("All numbers called!")
    const number = remaining[Math.floor(Math.random() * remaining.length)]
    game.called.push(number)
    await say(ctx, "draw")
    await ctx.reply(String(number))
  })

  bot.command("bingo", async ctx => {
    const game = gameFor(ctx.chat.id)
    const player = game.players.get(ctx.from.id)
    if (!player) return ctx.reply("Please use /join first.")
    const won = player.card.every(n => game.called.includes(n))
    await ctx.reply(won ? "🎉 BINGO! You have all 25 numbers!" : "Not yet! Keep playing.")
  })
}
