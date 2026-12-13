const { Client, GatewayIntentBits } = require('discord.js');
const { Player } = require('discord-player');
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates] });
const player = new Player(client);
client.on('ready', () => {
  console.log(`BOT PRENDIDO COMO ${client.user.tag} - MODO 24/7`);
});
client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;
  if (i.commandName === 'join') {
    const channel = i.member?.voice?.channel;
    if (!channel) return i.reply('Entra a un canal de voz primero!');
    const queue = player.nodes.create(i.guild, {
      leaveOnEmpty: false,
      leaveOnEnd: false,
      leaveOnStop: false,
      selfDeaf: false
    });
    if (!queue.connection) await queue.connect(channel);
    return i.reply(`Conectado a ${channel.name} - No me saldre nunca 24/7`);
  }
});
client.login(process.env.TOKEN);
