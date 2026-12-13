require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT||8000);
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, getVoiceConnection } = require('@discordjs/voice');
const client = new Client({ intents: [3276799] });
let connection, player, queue = [], isPlaying = false, currentChannel = null;
const VOICE_CHANNEL_ID = process.env.VOICE_CHANNEL_ID || '1579870418871910610';
const GUILD_ID = process.env.GUILD_ID || '1579870418083250399';

// LISTA AUTO-PLAY CUANDO ESTA SOLO
const AUTO_PLAY = ['Bad Bunny', 'Feid', 'Anuel AA', 'Karol G', 'Myke Towers', 'Rauw Alejandro', 'Ozuna', 'J Balvin'];

async function searchMusic(query) {
  try {
    const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=1`);
    const d = await r.json();
    if (d.results?.[0]?.previewUrl) return { title: `${d.results[0].trackName} - ${d.results[0].artistName}`, url: d.results[0].previewUrl };
  } catch {}
  try {
    const r = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(query)}`);
    const d = await r.json();
    if (d.data?.[0]?.preview) return { title: `${d.data[0].title} - ${d.data[0].artist.name}`, url: d.data[0].preview };
  } catch {}
  throw new Error('No encontré');
}

function connect(channel, guild) {
  currentChannel = channel;
  connection = joinVoiceChannel({ channelId: channel.id, guildId: guild.id, adapterCreator: guild.voiceAdapterCreator, selfDeaf: false });
  if (!player) {
    player = createAudioPlayer();
    player.on(AudioPlayerStatus.Idle, () => { 
      queue.shift(); 
      if(queue.length>0) playNext(); 
      else { isPlaying=false; setTimeout(()=>autoPlay(), 5000); } // auto-play en 5s cuando se acaba
    });
  }
  connection.subscribe(player);
}

async function playNext(interaction) {
  if (queue.length === 0) { isPlaying = false; return; }
  isPlaying = true;
  try {
    player.play(createAudioResource(queue[0].url));
    if (interaction) interaction.followUp(`🎶 Ahora: **${queue[0].title}**`).catch(()=>{});
  } catch(e) { queue.shift(); playNext(); }
}

async function autoPlay() {
  if (isPlaying || queue.length>0) return;
  try {
    const random = AUTO_PLAY[Math.floor(Math.random()*AUTO_PLAY.length)];
    console.log(`Auto-play: ${random}`);
    const track = await searchMusic(random);
    queue.push(track);
    playNext();
  } catch(e){ console.log('Error auto-play', e.message); }
}

client.on('ready', async () => {
  console.log(`✅ BOT 24/7 AUTO-PLAY`);
  try {
    const guild = await client.guilds.fetch(GUILD_ID);
    const channel = await guild.channels.fetch(VOICE_CHANNEL_ID);
    if (channel) { connect(channel, guild); setTimeout(()=>autoPlay(), 3000); }
  } catch(e){}
});

setInterval(async () => {
  const conn = getVoiceConnection(GUILD_ID);
  if (!conn) {
    try {
      const guild = await client.guilds.fetch(GUILD_ID);
      const channel = await guild.channels.fetch(VOICE_CHANNEL_ID);
      if (channel) { connect(channel, guild); }
    } catch(e){}
  }
}, 30000);

client.on('interactionCreate', async i=>{
  if(!i.isChatInputCommand()) return;
  const vc = i.member?.voice?.channel;
  if(!vc && i.commandName !== 'queue') return i.reply({content:'Entra a voz!', ephemeral:true});
  if(i.commandName==='join'){ connect(vc, i.guild); return i.reply(`🔒 24/7 con auto-play`); }
  if(i.commandName==='play'){
    await i.deferReply();
    try{
      const track = await searchMusic(i.options.getString('cancion'));
      queue.push(track);
      if(!getVoiceConnection(i.guild.id)) connect(vc, i.guild);
      if(!isPlaying) playNext(i); else i.followUp(`✅ Cola #${queue.length}: **${track.title}**`);
    }catch(e){ i.followUp('Error: '+e.message); }
  }
  if(i.commandName==='skip'){ if(queue.length>0){ player.stop(); return i.reply(`⏭️ Skip`); } return i.reply('Nada'); }
  if(i.commandName==='stop'){ queue=[]; if(player) player.stop(); return i.reply('🛑 Parado - auto-play en 5s'); }
  if(i.commandName==='queue'){
    if(queue.length===0) return i.reply('📭 Vacía - auto-play activado 🔒');
    return i.reply(`📋 Cola (${queue.length}):\n${queue.slice(0,10).map((t,idx)=> `${idx===0?'▶️':'#'+(idx+1)} ${t.title}`).join('\n')}`);
  }
});

client.login(process.env.TOKEN);
