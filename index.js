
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

const play = require('@iamtraction/play-dl');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const queues = new Map();

// BOT INICIADO
client.once('clientReady', () => {
  console.log('BOT LISTO 24/7');
});

// DETECTAR PLATAFORMA
function detectMusicSource(value) {
  try {
    const url = new URL(value);

    if (!['http:', 'https:'].includes(url.protocol)) {
      return null;
    }

    const host = url.hostname.toLowerCase();

    if (
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtu.be'
    ) {
      return 'youtube';
    }

    if (
      host === 'soundcloud.com' ||
      host.endsWith('.soundcloud.com')
    ) {
      return 'soundcloud';
    }

    return null;
  } catch {
    return null;
  }
}

// CREAR COLA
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

    if (queue.current) {
      queue.songs.shift();
      queue.current = false;
    }

    queue.loading = false;
    playNext(guildId);
  });

  queues.set(guildId, queue);
  connection.subscribe(player);

  return queue;
}

// CONECTAR A VOZ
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

// COMANDOS
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {

    // ENTRAR
    if (interaction.commandName === 'entra') {
      await interaction.deferReply();

      await connectVoice(interaction);

      return interaction.editReply(
        '¡Bot conectado al canal de voz 24/7!'
      );
    }

    // REPRODUCIR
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
      const platform = detectMusicSource(query);

      // SI ES UN ENLACE
      if (platform) {
        song = {
          title: 'Enlace de ' + platform,
          url: query,
          source: platform
        };
      }

      // SI ES UNA BÚSQUEDA POR NOMBRE
      else {
        const results = await play.search(query, {
          limit: 5,
          source: {
            youtube: 'video',
            soundcloud: 'tracks'
          }
        });

        const result = results.find(item =>
          item.url && detectMusicSource(item.url)
        );

        if (!result) {
          return interaction.editReply(
            'No encontré canciones en YouTube ni SoundCloud.'
          );
        }

        song = {
          title: result.title || query,
          url: result.url,
          source: detectMusicSource(result.url)
        };
      }

      queue.songs.push(song);

      if (
        queue.songs.length === 1 &&
        !queue.loading &&
        queue.player.state.status === AudioPlayerStatus.Idle
      ) {
        await playNext(interaction.guildId);

        if (queue.current) {
          return interaction.editReply(
            'Reproduciendo: ' + song.title
          );
        }

        return interaction.editReply(
          'No pude iniciar el audio. Revisa los registros de Railway.'
        );
      }

      return interaction.editReply(
        'Añadida a la cola: ' + song.title
      );
    }

    // SALTAR CANCIÓN
    if (interaction.commandName === 'skip') {
      const queue = queues.get(interaction.guildId);

      if (!queue || !queue.songs.length) {
        return interaction.reply(
          'No hay canciones para saltar.'
        );
      }

      if (queue.current) {
        queue.player.stop(true);
      } else if (!queue.loading) {
        queue.songs.shift();
        playNext(interaction.guildId);
      }

      return interaction.reply('Saltando canción.');
    }

    // DETENER
    if (interaction.commandName === 'stop') {
      const queue = queues.get(interaction.guildId);

      if (queue) {
        queue.songs.length = 0;
        queue.current = false;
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

// REPRODUCIR SIGUIENTE CANCIÓN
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
    console.log(
      '[AUDIO] Cargando:',
      song.title,
      '| Fuente:',
      song.source
    );

    const platform = detectMusicSource(song.url);

    if (!platform) {
      throw new Error('El enlace de música no es válido.');
    }

    const result = await play.stream(song.url);

    if (!result || !result.stream) {
      throw new Error('No se pudo obtener el audio.');
    }

    // COMPROBAR QUE SIGUE EN LA COLA
    if (queue.songs[0] !== song) {
      queue.loading = false;
      return playNext(guildId);
    }

    const resource = createAudioResource(
      result.stream,
      {
        inputType: result.type
      }
    );

    queue.current = true;
    queue.loading = false;

    queue.player.play(resource);

    console.log(
      '[AUDIO] REPRODUCIENDO:',
      song.title
    );

  } catch (error) {
    console.error(
      '[ERROR DE STREAM]',
      song.title,
      error.message
    );

    if (queue.songs[0] === song) {
      queue.songs.shift();
    }

    queue.current = false;
    queue.loading = false;

    return playNext(guildId);
  }
}

// ERRORES GENERALES
process.on('unhandledRejection', error => {
  console.error('[UNHANDLED]', error);
});

process.on('uncaughtException', error => {
  console.error('[EXCEPTION]', error);
});

// TOKEN
if (!process.env.TOKEN) {
  throw new Error(
    'Falta la variable TOKEN en Railway.'
  );
}

// INICIAR BOT
client.login(process.env.TOKEN);
