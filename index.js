
const {
  Client,
  GatewayIntentBits
} = require('discord.js');

const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
  getVoiceConnection
} = require('@discordjs/voice');

const play = require('play-dl');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const queues = new Map();

client.once('clientReady', () => {
  console.log('BOT LISTO 24/7');
});

function createQueue(guildId, connection) {
  const player = createAudioPlayer();

  const queue = {
    player,
    connection,
    songs: [],
    loading: false,
    current: false
  };

  player.on(AudioPlayerStatus.Idle, () => {
    if (queue.current) {
      queue.songs.shift();
      queue.current = false;
    }

    playNext(guildId);
  });

  player.on('error', error => {
    console.error('[ERROR AUDIO]', error.message);
  });

  queues.set(guildId, queue);
  connection.subscribe(player);

  return queue;
}

async function connectVoice(interaction) {
  const channel = interaction.member?.voice?.channel;

  if (!channel) {
    throw new Error('Primero entra a un canal de voz.');
  }

  let connection = getVoiceConnection(interaction.guildId);

  if (
    connection &&
    connection.joinConfig.channelId !== channel.id
  ) {
    connection.destroy();
    connection = undefined;
  }

  if (!connection) {
    connection = joinVoiceChannel({
      channelId: channel.id,
      guildId: interaction.guildId,
      adapterCreator: interaction.guild.voiceAdapterCreator,
      selfDeaf: false
    });
  }

  await entersState(
    connection,
    VoiceConnectionStatus.Ready,
    20000
  );

  let queue = queues.get(interaction.guildId);

  if (!queue) {
    queue = createQueue(interaction.guildId, connection);
  } else {
    queue.connection = connection;
    connection.subscribe(queue.player);
  }

  return queue;
}

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    if (interaction.commandName === 'entra') {
      await interaction.deferReply();

      await connectVoice(interaction);

      return interaction.editReply(
        '¡Bot conectado al canal de voz 24/7!'
      );
    }

    if (interaction.commandName === 'play') {
      const query =
        interaction.options.data[0]?.value ||
        interaction.options.getString('cancion') ||
        interaction.options.getString('query');

      if (!query) {
        return interaction.reply({
          content: 'Escribe el nombre o enlace de una canción.',
          ephemeral: true
        });
      }

      await interaction.deferReply();

      const queue = await connectVoice(interaction);

      let song;

      if (/^https?:\/\//i.test(query)) {
        song = {
          title: query.includes('soundcloud.com')
            ? 'Enlace de SoundCloud'
            : 'Enlace de música',
          url: query
        };

        if (query.includes('youtube.com') ||
            query.includes('youtu.be')) {
          const info = await play.video_info(query);
          song.title =
            info.video_details.title || song.title;
        }
      } else {
        const results = await play.search(query, {
          limit: 1
        });

        if (!results.length) {
          return interaction.editReply(
            'No encontré esa canción.'
          );
        }

        song = {
          title: results[0].title,
          url: results[0].url
        };
      }

      queue.songs.push(song);

      if (
        queue.songs.length === 1 &&
        !queue.loading &&
        queue.player.state.status === AudioPlayerStatus.Idle
      ) {
        await playNext(interaction.guildId);

        return interaction.editReply(
          'Reproduciendo: ' + song.title
        );
      }

      return interaction.editReply(
        'Añadida a la cola: ' + song.title
      );
    }

    if (interaction.commandName === 'skip') {
      const queue = queues.get(interaction.guildId);

      if (!queue || !queue.songs.length) {
        return interaction.reply(
          'No hay canciones para saltar.'
        );
      }

      queue.player.stop(true);

      return interaction.reply('Saltando canción.');
    }

    if (interaction.commandName === 'stop') {
      const queue = queues.get(interaction.guildId);

      if (queue) {
        queue.songs.length = 0;
        queue.player.stop(true);
      }

      return interaction.reply(
        'Reproducción detenida y cola vaciada.'
      );
    }

  } catch (error) {
    console.error('[ERROR COMANDO]', error);

    const message =
      'Error: ' + (error.message || 'Error desconocido');

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(message).catch(() => {});
    } else {
      await interaction.reply({
        content: message,
        ephemeral: true
      }).catch(() => {});
    }
  }
});

async function playNext(guildId) {
  const queue = queues.get(guildId);

  if (
    !queue ||
    queue.loading ||
    !queue.songs.length
  ) {
    return;
  }

  queue.loading = true;

  const song = queue.songs[0];

  try {
    console.log('[AUDIO] Cargando:', song.title);

    const stream = await play.stream(song.url);

    const resource = createAudioResource(
      stream.stream,
      {
        inputType: stream.type
      }
    );

    queue.current = true;
    queue.player.play(resource);

    console.log('[AUDIO] Reproduciendo:', song.title);

  } catch (error) {
    console.error(
      '[ERROR DE STREAM]',
      song.title,
      error.message
    );

    queue.songs.shift();
    queue.current = false;
    queue.loading = false;

    return playNext(guildId);
  }

  queue.loading = false;
}

process.on('unhandledRejection', error => {
  console.error('[UNHANDLED]', error);
});

process.on('uncaughtException', error => {
  console.error('[EXCEPTION]', error);
});

if (!process.env.TOKEN) {
  throw new Error('Falta la variable TOKEN en Railway.');
}

client.login(process.env.TOKEN);
