require('http').createServer((req,res)=>res.end('MUSICA 24/7 ON')).listen(process.env.PORT || 10000);
const { Client, GatewayIntentBits } = require('discord.js');
const { Manager } = require('erela.js');
const yts = require('yt-search');
const client = new Client({ intents: [3276799] });

const nodes = [
  { host: '65.108.92.159', port: 20020, password: 'youshallnotpass', secure: false },
  { host: 'lavalink.alfari.id', port: 443, password: 'catonlap', secure: true },
  { host: 'lava-v4.ajieblogs.eu.org', port: 443, password: 'https://dsc.gg/ajieblogs', secure: true, retryAmount: 10 },
  { host: 'node1.kartadharta.xyz', port: 3000, password: 'karta095', secure: false },
  { host: 'lavalink.pericsq.ro', port: 443, password: 'pericsq.ro', secure: true }
];

const manager = new Manager({
  nodes,
  send: (id, payload) => {
    const guild = client.guilds.cache.get(id);
    if (guild) guild.shard.send(payload);
  }
});

client.on('raw', d => manager.updateVoiceState(d));
client.on('ready', () => {
  console.log(`✅ BOT PRENDIDO COMO ${client.user.tag} - LAVALINK 24/7`);
  manager.init(client.user.id);
});

client.on('interactionCreate', async i => {
  if (!i.isChatInputCommand()) return;
  const vc = i.member?.voice?.channel;
  if (!vc) return i.reply({ content: '¡Entra a un canal de voz!', ephemeral: true });

  if (i.commandName === 'join') {
    const p = manager.create({ guild: i.guild.id, voiceChannel: vc.id, textChannel: i.channel.id, selfDeafen: false });
    if (p.state !== 'CONNECTED') p.connect();
    return i.reply(`🔒 Conectado a ${vc.name}`);
  }

  if (i.commandName === 'play') {
    await i.deferReply();
    const query = i.options.getString('cancion');
    try {
      let player = manager.players.get(i.guild.id);
      if (!player) player = manager.create({ guild: i.guild.id, voiceChannel: vc.id, textChannel: i.channel.id, selfDeafen: false });
      if (player.state !== 'CONNECTED') player.connect();

      let search = query;
      if (!query.includes('http')) {
        const r = await yts(query);
        if (!r.videos.length) return i.followUp('No encontré nada');
        search = r.videos[0].url;
      }

      const res = await manager.search(search, i.user);
      if (!res.tracks.length) return i.followUp('No encontré nada - prueba otro tema');
      player.queue.add(res.tracks[0]);
      if (!player.playing && !player.paused) player.play();
      return i.followUp(`🎶 Reproduciendo: **${res.tracks[0].title}**`);
    } catch(e) {
      console.log(e);
      return i.followUp('Error: ' + e.message.slice(0,1000));
    }
  }
  if (i.commandName === 'skip') { const p = manager.players.get(i.guild.id); if (p) p.stop(); return i.reply('⏭️ Skip!'); }
  if (i.commandName === 'stop') { const p = manager.players.get(i.guild.id); if (p) { p.queue.clear(); p.stop(); } return i.reply('🛑 Parado'); }
});

manager.on('nodeConnect', n => console.log(`✅✅ LAVALINK CONECTADO: ${n.options.host} ✅✅`));
manager.on('nodeError', (n,e) => console.log(`Lavalink error ${n.options.host}: ${e.message}`));
manager.on('nodeDisconnect', (n,e) => console.log(`Lavalink desconectado ${n.options.host}`));

client.login(process.env.TOKEN);
