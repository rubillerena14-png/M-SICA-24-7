const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus, getVoiceConnection } = require('@discordjs/voice');
const play = require('play-dl');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMessages]
});

const queue = new Map();
const connections = new Map();

client.on('ready', () => {
  console.log(`✅ BOT LISTO: ${client.user.tag} - 24/7 ACTIVADO`);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  const guildId = interaction.guildId;

  // COMANDO ENTRA - 24/7
  if (interaction.commandName === 'entra') {
    const channel = interaction.member.voice.channel;
    if (!channel) return interaction.reply({ content: '❌ Entra a un canal de voz primero!', ephemeral: true });
    
    await interaction.deferReply();
    
    let connection = getVoiceConnection(guildId);
    if (!connection) {
      connection = joinVoiceChannel({
        channelId: channel.id,
        guildId: guildId,
        adapterCreator: interaction.guild.voiceAdapterCreator,
        selfDeaf: false
      });

      connection.on(VoiceConnectionStatus.Disconnected, async () => {
        try {
          connection.rejoin();
        } catch(e) {
          console.log('Rejoin falló', e);
        }
      });

      connections.set(guildId, connection);
    }

    if (!queue.has(guildId)) {
      queue.set(guildId, { player: createAudioPlayer(), songs: [] });
      const q = queue.get(guildId);
      
      q.player.on(AudioPlayerStatus.Idle, () => {
        if (q.songs.length > 0) {
          q.songs.shift();
          if (q.songs.length > 0) playSong(guildId, q.songs[0]);
          // NO SE DESCONECTA, SE QUEDA 24/7
        }
      });
      
      q.player.on('error', e => console.log('Player error', e));
      connection.subscribe(q.player);
    }

    interaction.editReply(`✅ Entré a **${channel.name}** - Modo 24/7 activo, no me saldré nunca!`);
  }

  // COMANDO PLAY
  if (interaction.commandName === 'play') {
    const channel = interaction.member.voice.channel;
    if (!channel) return interaction.reply({ content: '❌ Entra a un canal de voz!', ephemeral: true });
    
    await interaction.deferReply();
    const query = interaction.options.getString('query');
    
    try {
      const search = await play.search(query, { limit: 1 });
      if (!search[0]) return interaction.editReply('❌ No encontré la canción');
      
      const song = { title: search[0].title, url: search[0].url, requestedBy: interaction.user.username };
      
      if (!queue.has(guildId)) {
        // Si no hay queue, crea con entra
        await interaction.editReply('Usa primero `/entra` y luego `/play` de nuevo');
        return;
      }

      const q = queue.get(guildId);
      q.songs.push(song);

      if (q.songs.length
