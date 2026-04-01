const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');

const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ] 
});

const prefix = "!";

let points = {};
let streak = {};
let xp = {};
let level = {};
let activeGame = null;

client.on('ready', () => {
    console.log(`Logged in as ${client.user.tag}`);
});

// 🎯 نقاط + ستريك
function givePoints(userId, base = 10) {
    streak[userId] = (streak[userId] || 0) + 1;
    let bonus = (streak[userId] - 1) * 2;
    let total = base + bonus;

    points[userId] = (points[userId] || 0) + total;

    return { total, streak: streak[userId] };
}

// ❌ تصفير الستريك
function resetStreak(userId) {
    streak[userId] = 0;
}

// 🆙 XP + لفل
function giveXP(userId, amount = 10) {
    xp[userId] = (xp[userId] || 0) + amount;

    let needed = (level[userId] || 1) * 50;

    if (xp[userId] >= needed) {
        xp[userId] = 0;
        level[userId] = (level[userId] || 1) + 1;
        return true;
    }
    return false;
}

client.on('messageCreate', async message => {
    if (!message.content.startsWith(prefix) || message.author.bot) return;

    const args = message.content.slice(prefix.length).split(" ");
    const command = args[0];

    // 🏆 نقاطي
    if (command === "نقاطي") {
        return message.reply(`🏆 نقاطك: ${points[message.author.id] || 0}`);
    }

    // 🆙 لفلي
    if (command === "لفلي") {
        let lvl = level[message.author.id] || 1;
        let userXP = xp[message.author.id] || 0;
        return message.reply(`🆙 لفلك: ${lvl}\n✨ XP: ${userXP}/${lvl * 50}`);
    }

    // 🎯 خمن رقم
    if (command === "خمن") {
        let number = Math.floor(Math.random() * 10) + 1;
        let guess = parseInt(args[1]);

        if (!guess) return message.reply("اكتب رقم من 1 إلى 10");

        if (guess === number) {
            let res = givePoints(message.author.id, 10);
            let lvl = giveXP(message.author.id, 10);

            let msg = `🎉 صح!\n+${res.total}\n🔥 ستريك: ${res.streak}`;
            if (lvl) msg += `\n🆙 لفلت! (${level[message.author.id]})`;

            message.reply(msg);
        } else {
            resetStreak(message.author.id);
            message.reply(`❌ غلط! الرقم كان ${number}`);
        }
    }

    // ✂️ rps
    if (command === "rps") {
        const choices = ["حجر", "ورقة", "مقص"];
        const botChoice = choices[Math.floor(Math.random() * 3)];
        const userChoice = args[1];

        if (!choices.includes(userChoice)) return message.reply("اختار: حجر / ورقة / مقص");

        if (userChoice === botChoice) {
            message.reply("تعادل 😅");
        } else if (
            (userChoice === "حجر" && botChoice === "مقص") ||
            (userChoice === "ورقة" && botChoice === "حجر") ||
            (userChoice === "مقص" && botChoice === "ورقة")
        ) {
            let res = givePoints(message.author.id, 5);
            let lvl = giveXP(message.author.id, 5);

            let msg = `🎉 فزت!\n+${res.total}\n🔥 ستريك: ${res.streak}`;
            if (lvl) msg += `\n🆙 لفلت! (${level[message.author.id]})`;

            message.reply(msg);
        } else {
            resetStreak(message.author.id);
            message.reply("❌ خسرت");
        }
    }

    // ✍️ اسرع
    if (command === "اسرع") {
        if (activeGame) return message.reply("في لعبة شغالة!");

        const words = ["برمجة","ديسكورد","سرعة","كمبيوتر","جافاسكربت","بوت"];
        const word = words[Math.floor(Math.random() * words.length)];

        activeGame = true;

        message.channel.send(`✍️ اكتب:\n**${word}**\n⏳ 10 ثواني`);

        const collector = message.channel.createMessageCollector({
            filter: m => !m.author.bot,
            time: 10000
        });

        let answered = false;

        collector.on('collect', m => {
            if (answered) return;

            if (m.content === word) {
                answered = true;

                let res = givePoints(m.author.id, 10);
                let lvl = giveXP(m.author.id, 10);

                let msg = `🏆 ${m.author} فاز!\n+${res.total}\n🔥 ستريك: ${res.streak}`;
                if (lvl) msg += `\n🆙 لفلت! (${level[m.author.id]})`;

                message.channel.send(msg);

                activeGame = null;
                collector.stop();
            }
        });

        collector.on('end', () => {
            if (!answered) {
                message.channel.send("⏰ انتهى الوقت!");
                activeGame = null;
            }
        });
    }

    // 🌍 اعلام
    if (command === "اعلام") {
        if (activeGame) return message.reply("في لعبة شغالة!");

        const flags = [
            ["السعودية","sa"],["الكويت","kw"],["مصر","eg"],
            ["فرنسا","fr"],["اليابان","jp"],["امريكا","us"],
            ["بريطانيا","gb"],["المانيا","de"],["ايطاليا","it"]
        ];

        const random = flags[Math.floor(Math.random() * flags.length)];
        activeGame = true;

        const embed = new EmbedBuilder()
            .setTitle("🌍 خمن الدولة")
            .setImage(`https://flagcdn.com/w320/${random[1]}.png`)
            .setDescription("⏳ 10 ثواني");

        message.channel.send({ embeds: [embed] });

        const collector = message.channel.createMessageCollector({
            filter: m => !m.author.bot,
            time: 10000
        });

        let answered = false;

        collector.on('collect', m => {
            if (answered) return;

            if (m.content.includes(random[0])) {
                answered = true;

                let res = givePoints(m.author.id, 10);
                let lvl = giveXP(m.author.id, 10);

                let msg = `🏆 ${m.author} فاز!\n+${res.total}\n🔥 ستريك: ${res.streak}`;
                if (lvl) msg += `\n🆙 لفلت! (${level[m.author.id]})`;

                message.channel.send(msg);

                activeGame = null;
                collector.stop();
            }
        });

        collector.on('end', () => {
            if (!answered) {
                message.channel.send(`⏰ انتهى الوقت! الإجابة: ${random[0]}`);
                activeGame = null;
            }
        });
    }

    // 🧠 لغز
    if (command === "لغز") {
        if (activeGame) return message.reply("في لعبة شغالة!");

        const riddles = [
            { q: "يزيد إذا أخذت منه؟", a: "حفرة" },
            { q: "له أسنان ولا يعض؟", a: "مشط" }
        ];

        const random = riddles[Math.floor(Math.random() * riddles.length)];
        activeGame = true;

        message.channel.send(`🧠 ${random.q}\n⏳ 10 ثواني`);

        const collector = message.channel.createMessageCollector({
            filter: m => !m.author.bot,
            time: 10000
        });

        let answered = false;

        collector.on('collect', m => {
            if (answered) return;

            if (m.content.includes(random.a)) {
                answered = true;

                let res = givePoints(m.author.id, 10);
                let lvl = giveXP(m.author.id, 10);

                let msg = `🏆 ${m.author} حلها!\n+${res.total}\n🔥 ستريك: ${res.streak}`;
                if (lvl) msg += `\n🆙 لفلت! (${level[m.author.id]})`;

                message.channel.send(msg);

                activeGame = null;
                collector.stop();
            }
        });

        collector.on('end', () => {
            if (!answered) {
                message.channel.send(`⏰ انتهى الوقت! الإجابة: ${random.a}`);
                activeGame = null;
            }
        });
    }

    // 🖼️ لغز صورة
    if (command === "لغزصورة") {
        if (activeGame) return message.reply("في لعبة شغالة!");

        const images = [
            { url: "https://i.imgur.com/8Km9tLL.jpg", a: "تفاحة" },
            { url: "https://i.imgur.com/2DhmtJ4.jpg", a: "موز" }
        ];

        const random = images[Math.floor(Math.random() * images.length)];
        activeGame = true;

        const embed = new EmbedBuilder()
            .setTitle("🖼️ وش هذا؟")
            .setImage(random.url)
            .setDescription("⏳ 10 ثواني");

        message.channel.send({ embeds: [embed] });

        const collector = message.channel.createMessageCollector({
            filter: m => !m.author.bot,
            time: 10000
        });

        let answered = false;

        collector.on('collect', m => {
            if (answered) return;

            if (m.content.includes(random.a)) {
                answered = true;

                let res = givePoints(m.author.id, 10);
                let lvl = giveXP(m.author.id, 10);

                let msg = `🏆 ${m.author} جاوب صح!\n+${res.total}\n🔥 ستريك: ${res.streak}`;
                if (lvl) msg += `\n🆙 لفلت! (${level[m.author.id]})`;

                message.channel.send(msg);

                activeGame = null;
                collector.stop();
            }
        });

        collector.on('end', () => {
            if (!answered) {
                message.channel.send(`⏰ انتهى الوقت!`);
                activeGame = null;
            }
        });
    }
});

client.login(process.env.TOKEN);