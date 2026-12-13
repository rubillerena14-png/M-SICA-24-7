require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT || 8000);
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource } = require('@discordjs/voice');

const client = new Client({ intents: [3276799] });
let connection, player;

const INVIDIOUS = [
  'https://inv.tux.pizza',
  'https://yewtu.be',
  'https://inv.nadeko.net',
  'https://invidious.privacydev.net'
];

async function searchAndGetAudio(query) {
  for (const instance of INVIDIOUS) {
    try {
      // 1. Buscar
      const searchRes = await fetch(`${instance}/api/v1/search?q=${encodeURIComponent(query)}&type=video`);
      if (!searchRes.ok) continue;
      const results = await searchRes.json();
      if (!results.length) continue;
      const videoId = results[0].videoId;
      
      // 2. Sacar audio
      const videoRes = await fetch(`${instance}/api/v1/videos/${videoId}`);
      if (!videoRes.ok) continue;
      const data = await videoRes.json();
      const audio = data.adaptiveFormats?.filter(f=>f.type?.startsWith('audio/')).sort((a,b)=>b.bitrate-a.bitrate)[0];
      if (!audio?.url) continue;
      
      return { title: data.title, url: audio.url, videoUrl: `https://youtube.com/watch?v=${videoId}` };
    } catch(e) { console.log('Invidious fail', instance, e.message); }
  }
  throw new Error('No se pudo con Invidious');
}

client.on('ready', () => console.log(`✅ BOT PRENDIDO COMO ${client.user.tag} - INVIDIOUS 24/7`));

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
      const track = await searchAndGetAudio(query);
      const resource = createAudioResource(track.url);
      if (!player) { player = createAudioPlayer(); connection.subscribe(player); }
      player.play(resource);
      return i.followUp(`🎶 Reproduciendo: **${track.title}**\n${track.videoUrl}`);
    } catch(e) {
      console.log(e);
      return i.followUp('Error: ' + e.message.slice(0,1000));
    }
  }
  if (i.commandName === 'skip') { if(player) player.stop(); return i.reply('⏭️ Skip'); }
  if (i.commandName === 'stop') { if(player) player.stop(); return i.reply('🛑 Stop'); }
});

client.login(process.env.TOKEN);
