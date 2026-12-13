require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT || 8000);
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource } = require('@discordjs/voice');
const playdl = require('play-dl');

const client = new Client({ intents: [3276799] });
let connection, player;

// Arregla SoundCloud client_id
(async () => {
  try {
    const id = await playdl.getFreeClientID();
    await playdl.setToken({ soundcloud: { clientId: id } });
    console.log('✅ SoundCloud client_id listo');
  } catch(e) { console.log('Error SC id', e.message); }
})();

client.on('ready', () => console.log(`✅ BOT PRENDIDO COMO ${client.user.tag} - SOUNDCLOUD 24/7 FIX`));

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
      if (!connection || connection.joinConfig.channelId !== vc.id) {
        connection = joinVoiceChannel({ channelId: vc.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf: false });
      }
      let url = query;
      if (!query.includes('http')) {
        const results = await playdl.search(query, { limit: 1, source: { soundcloud: "tracks" } });
        if (!results.length) return i.followUp('No encontré nada en SoundCloud');
        url = results[0].url;
      }
      const stream = await playdl.stream(url);
      const resource = createAudioResource(stream.stream, { inputType: stream.type });
      if (!player) { player = createAudioPlayer(); connection.subscribe(player); }
      player.play(resource);
      return i.followUp(`🎶 Reproduciendo: **${query}**\n${url}`);
    } catch(e) {
      console.log(e);
      return i.followUp('Error: ' + e.message.slice(0,1200));
    }
  }
  if (i.commandName === 'skip') { if(player) player.stop(); return i.reply('⏭️ Skip'); }
  if (i.commandName === 'stop') { if(player) player.stop(); return i.reply('🛑 Parado'); }
});

client.login(process.env.TOKEN);
