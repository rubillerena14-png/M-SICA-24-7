require('http').createServer((req,res)=>res.end('MUSICA 24/7 ON')).listen(process.env.PORT || 10000);
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource } = require('@discordjs/voice');
const yts = require('yt-search');

const client = new Client({ intents: [3276799] });
let connection, player, currentChannel;

async function getAudioUrl(videoId) {
  const pipedApis = [
    `https://pipedapi.kavin.rocks/streams/${videoId}`,
    `https://api.piped.private.coffee/streams/${videoId}`,
    `https://pipedapi.adminforge.de/streams/${videoId}`
  ];
  for (const api of pipedApis) {
    try {
      const res = await fetch(api);
      if (!res.ok) continue;
      const data = await res.json();
      const audio = data.audioStreams?.sort((a,b)=>b.bitrate-a.bitrate)[0];
      if (audio?.url) return audio.url;
    } catch(e) {}
  }
  throw new Error('No se pudo obtener audio de Piped');
}

client.on('ready', () => {
  console.log(`✅ BOT PRENDIDO COMO ${client.user.tag} - MODO 24/7 BYPASS`);
});

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;
  const voiceChannel = i.member?.voice?.channel;
  if (!voiceChannel) return i.reply({ content: '¡Entra a un canal de voz!', ephemeral: true });

  if (i.commandName === 'join') {
    connection = joinVoiceChannel({ channelId: voiceChannel.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf: false });
    currentChannel = voiceChannel;
    return i.reply(`🔒 Conectado a ${voiceChannel.name} - 24/7`);
  }

  if (i.commandName === 'play') {
    await i.deferReply();
    const query = i.options.getString('cancion');
    try {
      if (!connection || currentChannel?.id !== voiceChannel.id) {
        connection = joinVoiceChannel({ channelId: voiceChannel.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf: false });
        currentChannel = voiceChannel;
      }
      let videoId, videoUrl;
      if (query.includes('youtube.com') || query.includes('youtu.be')) {
        const url = new URL(query);
        videoId = url.searchParams.get('v') || query.split('/').pop();
        videoUrl = query;
      } else {
        const r = await yts(query);
        if (!r.videos.length) return i.followUp('No encontré nada');
        videoId = r.videos[0].videoId;
        videoUrl = r.videos[0].url;
      }
      console.log('Buscando audio para', videoId);
      const audioUrl = await getAudioUrl(videoId);
      const resource = createAudioResource(audioUrl);
      if (!player) {
        player = createAudioPlayer();
        connection.subscribe(player);
      }
      player.play(resource);
      return i.followUp(`🎶 Reproduciendo: **${query}**\n${videoUrl}`);
    } catch(e) {
      console.log(e);
      return i.followUp('Error bypass: ' + e.message.slice(0,1500));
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
