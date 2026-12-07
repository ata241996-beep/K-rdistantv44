
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

const LOG_CHANNEL_ID = process.env.LOG_CHANNEL_ID;
const MUTE_ROLE_ID = process.env.MUTE_ROLE_ID;
const JAIL_ROLE_ID = process.env.JAIL_ROLE_ID;
const OP_ROLE_ID = process.env.OP_ROLE_ID;

const commands = [
  new SlashCommandBuilder()
    .setName("rol")
    .setDescription("Kullanıcıya rol ver.")
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true))
    .addRoleOption(o => o.setName("rol").setDescription("Verilecek rol").setRequired(true)),

  new SlashCommandBuilder()
    .setName("rolal")
    .setDescription("Kullanıcıdan rol al.")
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true))
    .addRoleOption(o => o.setName("rol").setDescription("Alınacak rol").setRequired(true)),

  new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Kullanıcıyı yasakla.")
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true))
    .addStringOption(o => o.setName("sebep").setDescription("Sebep")),

  new SlashCommandBuilder()
    .setName("mute")
    .setDescription("Kullanıcıyı geçici sustur.")
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true))
    .addIntegerOption(o => o.setName("dakika").setDescription("Dakika").setRequired(true).setMinValue(1).setMaxValue(40320))
    .addStringOption(o => o.setName("sebep").setDescription("Sebep")),

  new SlashCommandBuilder()
    .setName("kalıcımute")
    .setDescription("Kullanıcıya kalıcı susturma rolü ver.")
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true))
    .addStringOption(o => o.setName("sebep").setDescription("Sebep")),

  new SlashCommandBuilder()
    .setName("ship")
    .setDescription("İki kişi arasındaki eğlenceli uyumu ölç.")
    .addUserOption(o => o.setName("bir").setDescription("Birinci kişi").setRequired(true))
    .addUserOption(o => o.setName("iki").setDescription("İkinci kişi").setRequired(true)),

  new SlashCommandBuilder()
    .setName("jail")
    .setDescription("Kullanıcıya jail rolü ver.")
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true))
    .addStringOption(o => o.setName("sebep").setDescription("Sebep")),

  new SlashCommandBuilder()
    .setName("lock")
    .setDescription("Mevcut kanalı kilitle."),

  new SlashCommandBuilder()
    .setName("unlock")
    .setDescription("Mevcut kanalın kilidini aç."),

  new SlashCommandBuilder()
    .setName("op")
    .setDescription("Belirlenmiş OP rolünü ver.")
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true)),

  new SlashCommandBuilder()
    .setName("tokatat")
    .setDescription("Bir arkadaşına şakalı tokat mesajı gönder.")
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true)),

  new SlashCommandBuilder()
    .setName("sevis")
    .setDescription("Arkadaşça selamlaşma mesajı gönder.")
    .addUserOption(o => o.setName("uye").setDescription("Üye").setRequired(true))
].map(c => c.toJSON());

async function log(guild, text) {
  if (!LOG_CHANNEL_ID) return;

  const channel = guild.channels.cache.get(LOG_CHANNEL_ID);
  if (channel && channel.isTextBased()) {
    await channel.send({ content: text }).catch(() => {});
  }
}

client.once("ready", async () => {
  console.log(`KÜRDİSTANV44 aktif: ${client.user.tag}`);

  try {
    const rest = new REST({ version: "10" })
      .setToken(process.env.DISCORD_TOKEN);

    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands }
    );

    console.log("Slash komutları yüklendi!");
  } catch (error) {
    console.error("Komut yükleme hatası:", error);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (!interaction.guild) {
    return interaction.reply({
      content: "Bu komut sadece sunucuda kullanılabilir.",
      ephemeral: true
    });
  }

  if (!interaction.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.reply({
      content: "Bu komutu kullanmak için yetkin yok!",
      ephemeral: true
    });
  }

  const { commandName, guild, options, member } = interaction;

  try {
    if (commandName === "rol" || commandName === "rolal") {
      const user = options.getMember("uye");
      const role = options.getRole("rol");

      if (!user || !role) {
        return interaction.reply({ content: "Üye veya rol bulunamadı.", ephemeral: true });
      }

      if (role.managed || role.id === guild.id ||
          role.position >= guild.members.me.roles.highest.position ||
          user.roles.highest.position >= member.roles.highest.position) {
        return interaction.reply({ content: "Bu rol veya üye üzerinde işlem yapamazsın.", ephemeral: true });
      }

      if (commandName === "rol") {
        await user.roles.add(role);
      } else {
        await user.roles.remove(role);
      }

      await interaction.reply(`**${user.user.username}** kullanıcısından ${role} rolü ${commandName === "rol" ? "verildi" : "alındı"}.`);
      await log(guild, `${interaction.user.tag} | ${commandName} | ${user.user.tag} | ${role.name}`);
    }

    else if (commandName === "ban") {
      const user = options.getUser("uye");
      const reason = options.getString("sebep") || "Sebep belirtilmedi.";

      if (user.id === interaction.user.id) {
        return interaction.reply({ content: "Kendini yasaklayamazsın.", ephemeral: true });
      }

      const target = await guild.members.fetch(user.id).catch(() => null);

      if (target && (target.roles.highest.position >= member.roles.highest.position ||
          target.roles.highest.position >= guild.members.me.roles.highest.position)) {
        return interaction.reply({ content: "Bu kullanıcıya işlem uygulayamam.", ephemeral: true });
      }

      await guild.members.ban(user.id, { reason });
      await interaction.reply(`${user.tag} sunucudan yasaklandı.`);
      await log(guild, `BAN | ${user.tag} | Sebep: ${reason}`);
    }

    else if (commandName === "mute") {
      const user = options.getMember("uye");
      const minutes = options.getInteger("dakika");
      const reason = options.getString("sebep") || "Sebep belirtilmedi.";

      if (!user || user.id === interaction.user.id ||
          user.roles.highest.position >= member.roles.highest.position ||
          user.roles.highest.position >= guild.members.me.roles.highest.position) {
        return interaction.reply({ content: "Bu üyeye işlem uygulayamam.", ephemeral: true });
      }

      await user.timeout(minutes * 60 * 1000, reason);
      await interaction.reply(`${user.user.tag} ${minutes} dakika susturuldu.`);
      await log(guild, `MUTE | ${user.user.tag} | ${minutes} dakika | ${reason}`);
    }

    else if (commandName === "kalıcımute" || commandName === "jail") {
      const user = options.getMember("uye");
      const reason = options.getString("sebep") || "Sebep belirtilmedi.";
      const roleId = commandName === "jail" ? JAIL_ROLE_ID : MUTE_ROLE_ID;
      const role = roleId ? guild.roles.cache.get(roleId) : null;

      if (!role) {
        return interaction.reply({ content: "Rol ID ayarlanmamış veya rol bulunamadı.", ephemeral: true });
      }

      if (!user || user.id === interaction.user.id ||
          role.managed ||
          role.permissions.has(PermissionFlagsBits.Administrator) ||
          role.position >= guild.members.me.roles.highest.position ||
          user.roles.highest.position >= member.roles.highest.position ||
          user.roles.highest.position >= guild.members.me.roles.highest.position) {
        return interaction.reply({ content: "Bu işlem gerçekleştirilemiyor.", ephemeral: true });
      }

      await user.roles.add(role);
      await interaction.reply(`${user.user.tag} işlem uygulandı: ${role.name}`);
      await log(guild, `${commandName.toUpperCase()} | ${user.user.tag} | ${reason}`);
    }

    else if (commandName === "lock" || commandName === "unlock") {
      const channel = interaction.channel;
      const everyone = guild.roles.everyone;

      await channel.permissionOverwrites.edit(everyone, {
        SendMessages: commandName === "unlock" ? null : false
      });

      await interaction.reply(
        commandName === "lock" ? "Kanal kilitlendi." : "Kanal kilidi açıldı."
      );

      await log(guild, `${commandName.toUpperCase()} | #${channel.name} | ${interaction.user.tag}`);
    }

    else if (commandName === "op") {
      const user = options.getMember("uye");
      const role = OP_ROLE_ID ? guild.roles.cache.get(OP_ROLE_ID) : null;

      if (!role || !user) {
        return interaction.reply({ content: "OP rolü ayarlanmamış veya üye bulunamadı.", ephemeral: true });
      }

      if (role.managed ||
          role.permissions.has(PermissionFlagsBits.Administrator) ||
          role.position >= guild.members.me.roles.highest.position ||
          user.roles.highest.position >= member.roles.highest.position) {
        return interaction.reply({ content: "Bu OP rolü güvenlik nedeniyle verilemez.", ephemeral: true });
      }

      await user.roles.add(role);
      await interaction.reply(`${user.user.tag} kullanıcısına OP rolü verildi.`);
      await log(guild, `OP | ${user.user.tag}`);
    }

    else if (commandName === "ship") {
      const first = options.getUser("bir");
      const second = options.getUser("iki");
      const percentage = Math.floor(Math.random() * 101);

      await interaction.reply(
        `💞 **${first.username} + ${second.username}**\nUyum: **%${percentage}**`
      );
    }

    else if (commandName === "tokatat") {
      const user = options.getUser("uye");
      await interaction.reply(`${interaction.user} şakayla ${user} kullanıcısına sanal bir tokat attı!`);
    }

    else if (commandName === "sevis") {
      const user = options.getUser("uye");
      await interaction.reply(`${interaction.user} ve ${user} arkadaşça selamlaştı! 🤝`);
    }

  } catch (error) {
    console.error(error);

    const message = {
      content: "İşlem başarısız oldu. Bot izinlerini ve rol sıralamasını kontrol et.",
      ephemeral: true
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(message).catch(() => {});
    } else {
      await interaction.reply(message).catch(() => {});
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
