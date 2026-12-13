require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT || 8000);
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus } = require('@discordjs/voice');
const playdl = require('play-dl');
const yts = require('yt-search');

const client = new Client({ intents: [3276799] });
let connection, player;

client.on('ready', () => console.log(`✅ BOT PRENDIDO COMO ${client.user.tag} EN KOYEB`));

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;
  const vc = i.member?.voice?.channel;
  if (!vc) return i.reply({ content: '¡Entra a un canal de voz!', ephemeral: true });

  if (i.commandName === 'join') {
    connection = joinVoiceChannel({ channelId: vc.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf: false });
    return i.reply(`🔒 Conectado a ${vc.name}`);
  }
  if (i.commandName === 'play') {
    await i.deferReply();
    const query = i.options.getString('cancion');
    try {
      if (!connection) connection = joinVoiceChannel({ channelId: vc.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf: false });
      let url = query;
      if (!query.includes('youtube.com') && !query.includes('youtu.be')) {
        const r = await yts(query);
        url = r.videos[0].url;
      }
      const stream = await playdl.stream(url);
      const resource = createAudioResource(stream.stream, { inputType: stream.type });
      if (!player) { player = createAudioPlayer(); connection.subscribe(player); }
      player.play(resource);
      return i.followUp(`🎶 Reproduciendo: ${url}`);
    } catch(e) { console.log(e); return i.followUp('Error: '+e.message.slice(0,1000)); }
  }
  if (i.commandName === 'skip') { if(player) player.stop(); return i.reply('⏭️ Skip'); }
  if (i.commandName === 'stop') { if(player) player.stop(); return i.reply('🛑 Stop'); }
});
client.login(process.env.TOKEN);
