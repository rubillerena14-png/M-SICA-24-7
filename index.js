require('http').createServer((req,res)=>res.end('MUSICA 24/7 ON')).listen(process.env.PORT || 10000);
const { Client, GatewayIntentBits } = require('discord.js');
const { Player } = require('discord-player');
const { YoutubeExtractor } = require('@discord-player/extractor');
const client = new Client({ intents: [3276799] });
const player = new Player(client);
client.on('ready', async () => {
  console.log(`✅ BOT PRENDIDO COMO ${client.user.tag} - MODO 24/7`);
  await player.extractors.register(YoutubeExtractor, {});
});
client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;
  const channel = i.member?.voice?.channel;
  if (!channel) return i.reply({ content: 'Entra a un canal de voz primero!', ephemeral: true });
  const queue = player.nodes.create(i.guild, {
    leaveOnEmpty: false,
    leaveOnEnd: false,
    leaveOnStop: false,
    selfDeaf: false,
    metadata: i.channel
  });
  if (!queue.connection) await queue.connect(channel);
  if (i.commandName === 'join') return i.reply(`🔒 Conectado a ${channel.name} - 24/7`);
  if (i.commandName === 'play') {
    await i.deferReply();
    const query = i.options.getString('cancion');
    try {
      const { track } = await player.play(channel, query, { 
        nodeOptions: { metadata: i.channel },
        searchEngine: 'youtubeSearch'
      });
      return i.followUp(`🎶 Reproduciendo: **${track.title}**`);
    } catch(e){
      console.log(e);
      return i.followUp('Error: '+e.message);
    }
  }
  if (i.commandName === 'skip') {
    queue.node.skip();
    return i.reply('⏭️ Skip!');
  }
  if (i.commandName === 'stop') {
    queue.delete();
    return i.reply('🛑 Parado (sigo en canal 24/7)');
  }
});
client.login(process.env.TOKEN);
