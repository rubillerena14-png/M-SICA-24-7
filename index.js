const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus, getVoiceConnection } = require('@discordjs/voice');
const play = require('play-dl');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMessages]
});

const queue = new Map();

client.on('ready', () => {
  console.log(`✅ BOT LISTO: ${client.user.tag} - 24/7 ACTIVADO`);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  const guildId = interaction.guildId;

  if (interaction.commandName === 'entra') {
    const channel = interaction.member?.voice?.channel;
    if (!channel) return interaction.reply({ content: '❌ Entra a un canal de voz primero!', ephemeral: true });
    
    await interaction.deferReply();
    
    let connection = getVoiceConnection(guildId);
    if (!connection) {
      connection = joinVoiceChannel({
        channelId: channel.id,
        guildId: guildId,
        adapterCreator: interaction.guild.voiceAdapterCreator,
        selfDeaf: false,
        selfMute: false
      });

      connection.on(VoiceConnectionStatus.Disconnected, async () => {
        console.log('Desconectado, intentando rejoin 24/7...');
        try {
          connection.rejoin();
        } catch(e) {
          console.log('Rejoin falló, reconectando...', e.message);
          setTimeout(() => {
            try {
              joinVoiceChannel({
                channelId: channel.id,
                guildId: guildId,
                adapterCreator: interaction.guild.voiceAdapterCreator,
                selfDeaf: false,
                selfMute: false
              });
            } catch {}
          }, 5000);
        }
      });
    }

    if (!queue.has(guildId)) {
      const player = createAudioPlayer();
      
      player.on(AudioPlayerStatus.Idle, () => {
        console.log('Canción terminó, modo 24/7 - me quedo');
        const q = queue.get(guildId);
        if (!q) return;
        if (q.songs.length > 0) q.songs.shift();
        if (q.songs.length > 0) {
          playSong(guildId, q.songs[0]);
        } else {
          console.log('Cola vacía pero sigo en canal 24/7');
        }
      });
      
      player.on('error', e => {
        console.log('Player error pero no me salgo:', e.message);
        const q = queue.get(guildId);
        if (q && q.songs.length > 0) {
          q.songs.shift();
          if (q.songs.length > 0) setTimeout(() => playSong(guildId, q.songs[0]), 2000);
        }
      });

      queue.set(guildId, { player: player, songs: [], channelId: channel.id });
      connection.subscribe(player);
    }

    return interaction.editReply(`✅ Entré a **${channel.name}** - Modo 24/7 activo, ¡no me salgo nunca!`);
  }

  if (interaction.commandName === 'play') {
    const channel = interaction.member?.voice?.channel;
    if (!channel) return interaction.reply({ content: '❌ Entra a un canal de voz!', ephemeral: true });
    
    await interaction.deferReply();
    const query = interaction.options.getString('query');
    
    try {
      let song;
      if (play.yt_validate(query) !== 'search' && play.yt_validate(query) !== false) {
        const info = await play.video_info(query);
        song = { title: info.video_details.title, url: info.video_details.url, requestedBy: interaction.user.username };
      } else {
        const search = await play.search(query, { limit: 1 });
        if (!search[0]) return interaction.editReply('❌ No encontré la canción, prueba con link de YouTube');
        song = { title: search[0].title, url: search[0].url, requestedBy: interaction.user.username };
      }
      
      if (!queue.has(guildId)) {
        return interaction.editReply('Primero usa `/entra` para que entre al canal');
      }

      const q = queue.get(guildId);
      q.songs.push(song);

      if (q.songs.length === 1) {
        playSong(guildId, song);
        return interaction.editReply(`🎶 Reproduciendo: **${song.title}**`);
      } else {
        return interaction.editReply(`➕ Añadida: **${song.title}** - Posición ${q.songs.length}`);
      }
    } catch (e) {
      console.log('Error play:', e.message);
      return interaction.editReply('❌ Error: ' + e.message + ' - Prueba con link
