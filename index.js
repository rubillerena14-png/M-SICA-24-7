require('http').createServer((req,res)=>res.end('MUSICA 24/7 ON')).listen(process.env.PORT || 10000);
const { Client, GatewayIntentBits } = require('discord.js');
const { Manager } = require('erela.js');
const yts = require('yt-search');
const client = new Client({ intents: [3276799] });

const nodes = [
  { host: 'free-lava.heavencloud.in', port: 4000, password: 'heavencloud.in', secure: false },
  { host: 'lavalink.ryuurei.com', port: 443, password: 'youshallnotpass', secure: true },
  { host: 'lavalink.api.timelessness.eu.org', port: 443, password: 'youshallnotpass', secure: true }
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
    const player = manager.create({ guild: i.guild.id, voiceChannel: vc.id, textChannel: i.channel.id, selfDeafen: false });
    if (player.state !== 'CONNECTED') player.connect();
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
        search = r.videos[0]?.url || query;
      }

      const res = await manager.search(search, i.user);
      if (!res.tracks.length) return i.followUp('No encontré nada');

      player.queue.add(res.tracks[0]);
      if (!player.playing && !player.paused && !player.queue.size) player.play();
      return i.followUp(`🎶 Reproduciendo: **${res.tracks[0].title}**`);
    } catch(e) {
      console.log(e);
      return i.followUp('Error: ' + e.message.slice(0,1000));
    }
  }
  if (i.commandName === 'skip') { const p = manager.players.get(i.guild.id); if (p) p.stop(); return i.reply('⏭️ Skip!'); }
  if (i.commandName === 'stop') { const p = manager.players.get(i.guild.id); if (p) { p.queue.clear(); p.stop(); } return i.reply('🛑 Parado'); }
});

manager.on('nodeConnect', n => console.log(`✅ Lavalink CONECTADO: ${n.options.host}`));
manager.on('nodeError', (n,e) => console.log(`Lavalink error ${n.options.host}: ${e.message}`));
client.login(process.env.TOKEN);
