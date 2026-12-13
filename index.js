const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus, getVoiceConnection } = require('@discordjs/voice');
const play = require('play-dl');
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMessages] });
const queue = new Map();
client.on('ready', () => { console.log(`BOT LISTO: ${client.user.tag}`); });
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  const guildId = interaction.guildId;
  if (interaction.commandName === 'entra') {
    const channel = interaction.member?.voice?.channel;
    if (!channel) return interaction.reply({ content: 'Entra a voz!', ephemeral: true });
    await interaction.deferReply();
    let connection = getVoiceConnection(guildId);
    if (!connection) {
      connection = joinVoiceChannel({ channelId: channel.id, guildId: guildId, adapterCreator: interaction.guild.voiceAdapterCreator, selfDeaf: false, selfMute: false });
      connection.on(VoiceConnectionStatus.Disconnected, async () => { try { connection.rejoin(); } catch(e) {} });
    }
    if (!queue.has(guildId)) {
      const player = createAudioPlayer();
      player.on(AudioPlayerStatus.Idle, () => {
        const q = queue.get(guildId); if (!q) return;
        if (q.songs.length > 0) q.songs.shift();
        if (q.songs.length > 0) playSong(guildId, q.songs[0]);
      });
      queue.set(guildId, { player: player, songs: [] });
      connection.subscribe(player);
    }
    return interaction.editReply(`Entre a ${channel.name} - 24/7`);
  }
  if (interaction.commandName === 'play') {
    const channel = interaction.member?.voice?.channel;
    if (!channel) return interaction.reply({ content: 'Entra a voz!', ephemeral: true });
    await interaction.deferReply();
    const query = interaction
