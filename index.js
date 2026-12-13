const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const { Player } = require('discord-player');
const { DefaultExtractors } = require('@discord-player/extractor');

const client = new Client({
  intents: [3276799]
});

const player = new Player(client);
player.extractors.loadMulti(DefaultExtractors);

client.on('ready', () => {
  console.log(`✅ BOT PRENDIDO COMO ${client.user.tag} - DJ 24/7 LISTO`);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  const channel = interaction.member?.voice?.channel;
  if (!channel) return interaction.reply('¡Entra a un canal de voz primero!').catch(()=>{});

  const queue = player.nodes.create(interaction.guild, {
    leaveOnEmpty: false,
    leaveOnEnd: false,
    leaveOnStop: false,
    selfDeaf: false,
    metadata: interaction.channel
  });

  if (!queue.connection) await queue.connect(channel);

  if (interaction.commandName === 'join') {
    return interaction.reply(`🔒 Conectado a ${channel.name} - MODO 24/7 ACTIVADO`);
  }

  if (interaction.commandName === 'play') {
    await interaction.deferReply();
    const query = interaction.options.getString('cancion', true);
    try {
      const { track } = await player.play(channel, query, { nodeOptions: { metadata: interaction.channel } });
      const embed = new EmbedBuilder().setColor('#ff0000').setDescription(`🎶 **Reproduciendo:** ${track.title}`);
      return interaction.followUp({ embeds: [embed] });
    } catch (e) {
      console.log(e);
      return interaction.followUp('Error al reproducir: ' + e.message);
    }
  }

  if (interaction.commandName === 'skip') {
    queue.node.skip();
    return interaction.reply('⏭️ Siguiente!');
  }

  if (interaction.commandName === 'stop') {
    queue.delete();
    return interaction.reply('🛑 Música detenida (sigo en el canal 24/7)');
  }
});

client.login(process.env.TOKEN);
