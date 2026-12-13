require('http').createServer((req,res)=>res.end('MUSICA 24/7 ON')).listen(process.env.PORT || 10000);
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus } = require('@discordjs/voice');
const playdl = require('play-dl');
const yts = require('yt-search');

const client = new Client({ intents: [3276799] });
let connection, player, currentChannel;

client.on('ready', () => {
  console.log(`✅ BOT PRENDIDO COMO ${client.user.tag} - MODO 24/7 ESTABLE`);
});

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;
  const voiceChannel = i.member?.voice?.channel;
  if (!voiceChannel) return i.reply({ content: '¡Entra a un canal de voz primero!', ephemeral: true });

  if (i.commandName === 'join') {
    connection = joinVoiceChannel({ channelId: voiceChannel.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf: false });
    currentChannel = voiceChannel;
    return i.reply(`🔒 Conectado a ${voiceChannel.name} - 24/7 NUNCA ME SALGO`);
  }

  if (i.commandName === 'play') {
    await i.deferReply();
    const query = i.options.getString('cancion');
    try {
      if (!connection || currentChannel?.id !== voiceChannel.id) {
        connection = joinVoiceChannel({ channelId: voiceChannel.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf: false });
        currentChannel = voiceChannel;
      }
      let url = query;
      if (!query.includes('youtube.com') && !query.includes('youtu.be')) {
        const r = await yts(query);
        if (!r.videos.length) return i.followUp('No encontré resultados');
        url = r.videos[0].url;
      }
      const stream = await playdl.stream(url);
      const resource = createAudioResource(stream.stream, { inputType: stream.type });
      if (!player) {
        player = createAudioPlayer();
        connection.subscribe(player);
      }
      player.play(resource);
      return i.followUp(`🎶 Reproduciendo: **${query}** -> ${url}`);
    } catch(e) {
      console.log(e);
      return i.followUp('Error: ' + e.message.slice(0,1800));
    }
  }

  if (i.commandName === 'skip') {
    if (player) player.stop();
    return i.reply('⏭️ Skip!');
  }

  if (i.commandName === 'stop') {
    if (player) player.stop();
    return i.reply('🛑 Parado (sigo conectado 24/7)');
  }
});

client.login(process.env.TOKEN);
