
const games = new Map()

const MAX_PLAYERS = 20
const MIN_PLAYERS = 2

const messages = {
  welcome: "🎱 Baga gara HBingo dhuftan! /help tuqaa ajajoota ilaalaa.\n\n🎱 እንኳን ወደ HBingo በደህና መጡ! /help በመጫን ትእዛዞችን ይመልከቱ።",
  help:
    "🎮 HBingo Commands:\n" +
    "/newgame - Tapha haaraa bani / አዲስ ጨዋታ ጀምር\n" +
    "/join - Tapha seeni / ጨዋታውን ተቀላቀል\n" +
    "/startgame - Tapha jalqabi / ጨዋታውን ጀምር\n" +
    "/next - Lakkoofsa itti aanu waami / ቀጣይ ቁጥር ጥራ\n" +
    "/card - Kaardii kee ilaali / ካርድህን ተመልከት\n" +
    "/bingo - Injifannoo kee mirkaneessi / አሸናፊነትህን አረጋግጥ\n" +
    "/leave - Tapha keessaa ba'i / ከጨዋታው ውጣ\n" +
    "/endgame - Tapha xumuri / ጨዋታውን ጨርስ",
}

function makeCard() {
  const ranges = [
    [1, 15],
    [16, 30],
    [31, 45],
    [46, 60],
    [61, 75],
  ]

  const columns = ranges.map(([min, max]) => {
    const nums = []
    while (nums.length < 5) {
      const n = Math.floor(Math.random() * (max - min + 1)) + min
      if (!nums.includes(n)) nums.push(n)
    }
    return nums
  })

  const card = Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 5 }, (_, col) => columns[col][row])
  )

  card[2][2] = "FREE"
  return card
}

function formatCard(card) {
  const headers = [" B ", " I ", " N ", " G ", " O "]
  const lines = [headers.join(" | ")]

  for (const row of card) {
    lines.push(
      row.map((n) => String(n).padStart(4, " ")).join(" | ")
    )
  }

  return "🎟️ Kaardii Bingo / የቢንጎ ካርድ\n\n" +
    "```text\n" + lines.join("\n") + "\n```"
}

function hasBingo(card, called) {
  const marked = (r, c) =>
    card[r][c] === "FREE" || called.has(card[r][c])

  const lines = []

  for (let r = 0; r < 5; r++) {
    lines.push(Array.from({ length: 5 }, (_, c) => [r, c]))
  }

  for (let c = 0; c < 5; c++) {
    lines.push(Array.from({ length: 5 }, (_, r) => [r, c]))
  }

  lines.push(Array.from({ length: 5 }, (_, i) => [i, i]))
  lines.push(Array.from({ length: 5 }, (_, i) => [i, 4 - i]))

  return lines.some((line) =>
    line.every(([r, c]) => marked(r, c))
  )
}

export function registerCommands(bot) {
  bot.command("start", (ctx) => ctx.reply(messages.welcome))
  bot.command("help", (ctx) => ctx.reply(messages.help))

  bot.command("newgame", async (ctx) => {
    const chatId = ctx.chat.id

    if (games.has(chatId)) {
      return ctx.reply(
        "Taphiin duraanii ammallee jira. /endgame godhi.\n" +
        "የቀድሞው ጨዋታ አሁንም እየተካሄደ ነው። /endgame ይጠቀሙ።"
      )
    }

    const game = {
      host: ctx.from.id,
      players: new Map(),
      called: new Set(),
      started: false,
      lastNumber: null,
    }

    games.set(chatId, game)

    await ctx.reply(
      "🎱 Tapha haaraan baname!\n" +
      "🎱 አዲስ ጨዋታ ተጀምሯል!\n\n" +
      "Taphattoonni /join jedhuun haa seenan.\n" +
      "ተጫዋቾች /join በመጻፍ ይቀላቀሉ።\n\n" +
      "Namni tapha bane: " +
      (ctx.from.first_name || "Player") +
      "\nTaphattoota: 2 hanga 20 / ከ2 እስከ20\n\n" +
      "Erga namoonni seenanii booda, hoogganaan /startgame haa jedhu."
    )
  })

  bot.command("join", async (ctx) => {
    const game = games.get(ctx.chat.id)

    if (!game) {
      return ctx.reply(
        "Tapha hin jiru. /newgame godhi.\n" +
        "ጨዋታ የለም። /newgame ይጠቀሙ።"
      )
    }

    if (game.started) {
      return ctx.reply(
        "Tapha jalqabame keessa seenuun hin danda'amu.\n" +
        "ጨዋታው ከተጀመረ በኋላ መቀላቀል አይቻልም።"
      )
    }

    const userId = ctx.from.id

    if (game.players.has(userId)) {
      return ctx.reply("Ati duraan tapha keessa jirta! / አስቀድመህ ተቀላቅለሃል!")
    }

    if (game.players.size >= MAX_PLAYERS) {
      return ctx.reply("Tapha keessatti namoonni 20 guutamaniiru. / 20 ተጫዋቾች ሞልተዋል።")
    }

    const player = {
      name: ctx.from.first_name || "Player",
      card: makeCard(),
    }

    game.players.set(userId, player)

    await ctx.reply(
      "✅ " + player.name + " tapha seene!\n" +
      "✅ " + player.name + " ጨዋታውን ተቀላቅሏል!\n" +
      "Taphattoota: " + game.players.size + "/" + MAX_PLAYERS
    )

    await ctx.reply(formatCard(player.card), {
      parse_mode: "Markdown",
    })
  })

  bot.command("startgame", async (ctx) => {
    const game = games.get(ctx.chat.id)

    if (!game) return ctx.reply("Jalqaba /newgame godhi. / መጀመሪያ /newgame ይጠቀሙ።")
    if (ctx.from.id !== game.host) {
      return ctx.reply("Namni tapha bane qofa jalqabuu danda'a. / ጨዋታውን የከፈተው ብቻ ማስጀመር ይችላል።")
    }
    if (game.started) return ctx.reply("Taphi duraan jalqabameera. / ጨዋታው ተጀምሯል።")
    if (game.players.size < MIN_PLAYERS) {
      return ctx.reply("Taphattoonni yoo xiqqaate 2 ta'uu qabu. / ቢያንስ 2 ተጫዋቾች ያስፈልጋሉ።")
    }

    game.started = true

    await ctx.reply(
      "🚀 Taphi jalqabame! / ጨዋታው ተጀምሯል!\n" +
      "Lakkoofsa waamuuf /next barreessaa.\n" +
      "ቁጥር ለመጥራት /next ይጻፉ።"
    )
  })

  bot.command("next", async (ctx) => {
    const game = games.get(ctx.chat.id)

    if (!game || !game.started) {
      return ctx.reply("Taphi hin jalqabamne. / ጨዋታው ገና አልተጀመረም።")
    }

    if (ctx.from.id !== game.host) {
      return ctx.reply("Hoogganaan taphaa qofa lakkoofsa waamuu danda'a. / አስተናጋጁ ብቻ ቁጥር መጥራት ይችላል።")
    }

    if (game.called.size >= 75) {
      return ctx.reply("Lakkoofsotni 75 hundi waamamanii jiru. / 75ቱም ቁጥሮች ተጠርተዋል።")
    }

    let number
    do {
      number = Math.floor(Math.random() * 75) + 1
    } while (game.called.has(number))

    game.called.add(number)
    game.lastNumber = number

    const letter =
      number <= 15 ? "B" :
      number <= 30 ? "I" :
      number <= 45 ? "N" :
      number <= 60 ? "G" : "O"

    await ctx.reply(
      "🔔 Lakkoofsi waamame: " + letter + "-" + number +
      "\n🔔 የተጠራው ቁጥር: " + letter + "-" + number +
      "\n\nLakkoofsota waamaman: " +
      [...game.called].sort((a, b) => a - b).join(", ")
    )
  })

  bot.command("card", async (ctx) => {
    const game = games.get(ctx.chat.id)
    if (!game) return ctx.reply("Tapha hin jiru. /newgame godhi.")

    const player = game.players.get(ctx.from.id)
    if (!player) return ctx.reply("Ati tapha keessa hin jirtu. /join godhi.")

    await ctx.reply(formatCard(player.card), {
      parse_mode: "Markdown",
    })
  })

  bot.command("bingo", async (ctx) => {
    const game = games.get(ctx.chat.id)

    if (!game || !game.started) {
      return ctx.reply("Taphi hin jalqabamne. / ጨዋታው አልተጀመረም።")
    }

    const player = game.players.get(ctx.from.id)
    if (!player) return ctx.reply("Ati tapha keessa hin jirtu. /join godhi.")

    if (hasBingo(player.card, game.called)) {
      await ctx.reply(
        "🏆 BINGO! " + player.name + " INJIFATEERA!\n" +
        "🏆 ቢንጎ! " + player.name + " አሸንፏል!\n\n" +
        "Galatoomaa hirmaattota hundaaf! / ለሁሉም ተሳታፊዎች እናመሰግናለን!"
      )
      games.delete(ctx.chat.id)
    } else {
      await ctx.reply(
        "❌ Bingo sirrii miti. Lakkoofsota waamaman ilaali.\n" +
        "❌ ቢንጎው ትክክል አይደለም። የተጠሩትን ቁጥሮች ይመልከቱ።"
      )
    }
  })

  bot.command("leave", async (ctx) => {
    const game = games.get(ctx.chat.id)
    if (!game) return ctx.reply("Tapha hin jiru.")

    if (game.started) {
      return ctx.reply("Taphi jalqabamee jira; amma keessaa bahuun hin danda'amu.")
    }

    if (!game.players.has(ctx.from.id)) {
      return ctx.reply("Ati tapha keessa hin jirtu.")
    }

    game.players.delete(ctx.from.id)
    await ctx.reply("Tapha keessaa baate. / ከጨዋታው ወጥተሃል።")
  })

  bot.command("endgame", async (ctx) => {
    const game = games.get(ctx.chat.id)

    if (!game) return ctx.reply("Tapha hin jiru.")
    if (ctx.from.id !== game.host) {
      return ctx.reply("Namni tapha bane qofa xumuru danda'a. / ጨዋታውን የከፈተው ብቻ ማቋረጥ ይችላል።")
    }

    games.delete(ctx.chat.id)
    await ctx.reply("🛑 Taphi xumurame. / ጨዋታው ተጠናቋል።")
  })
}
