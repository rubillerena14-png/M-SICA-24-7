require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT||8000);
const ffmpeg = require('ffmpeg-static');
if(ffmpeg) process.env.FFMPEG_PATH = ffmpeg;
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, getVoiceConnection, VoiceConnectionStatus, entersState } = require('@discordjs/voice');
const client = new Client({ intents: [3276799] });
let connection, player, queue = [], isPlaying = false;
const VOICE_CHANNEL_ID = process.env.VOICE_CHANNEL_ID || '1579870418871910610';
const GUILD_ID = process.env.GUILD_ID || '1579870418083250399';
const AUTO_PLAY = ['Bad Bunny','Feid','Anuel AA','Karol G','Rauw Alejandro','Myke Towers'];

async function searchMusic(q){
  const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=1`);
  const d = await r.json();
  if(!d.results?.[0]?.previewUrl) throw new Error('No hay preview');
  return { title: `${d.results[0].trackName} - ${d.results[0].artistName}`, url: d.results[0].previewUrl };
}

function getConnection(channel, guild){
  connection = joinVoiceChannel({ channelId: channel.id, guildId: guild.id, adapterCreator: guild.voiceAdapterCreator, selfDeaf: false });
  if(!player){
    player = createAudioPlayer();
    player.on(AudioPlayerStatus.Idle, ()=>{ queue.shift(); if(queue.length>0) playNext(); else { isPlaying=false; setTimeout(autoPlay, 5000); } });
    player.on('error', e=>{ console.log('Player error', e.message); queue.shift(); playNext(); });
  }
  connection.subscribe(player);
  return connection;
}

async function playNext(){
  if(queue.length===0){ isPlaying=false; return; }
  isPlaying=true;
  try{
    const res = createAudioResource(queue[0].url, { inlineVolume:true });
    player.play(res);
    console.log(`SONANDO: ${queue[0].title}`);
  }catch(e){ console.log('Error play', e.message); queue.shift(); playNext(); }
}

async function autoPlay(){
  if(isPlaying || queue.length>0) return;
  try{
    const random = AUTO_PLAY[Math.floor(Math.random()*AUTO_PLAY.length)];
    const track = await searchMusic(random);
    queue.push(track);
    playNext();
    console.log(`Auto-play: ${track.title}`);
  }catch(e){ console.log('Auto-play error', e.message); }
}

client.on('clientReady', async ()=>{
  console.log('✅ BOT REPRODUCCIÓN AUTOMÁTICA 24/7');
  try{
    const guild = await client.guilds.fetch(GUILD_ID);
    const channel = await guild.channels.fetch(VOICE_CHANNEL_ID);
    if(channel){ getConnection(channel, guild); setTimeout(autoPlay, 2000); }
  }catch(e){ console.log(e.message); }
});

setInterval(async ()=>{
  if(!getVoiceConnection(GUILD_ID)){
    try{ const g = await client.guilds.fetch(GUILD_ID); const c = await g.channels.fetch(VOICE_CHANNEL_ID); if(c) getConnection(c,g); }catch{}
  }
}, 30000);

client.on('interactionCreate', async i=>{
  if(!i.isChatInputCommand()) return;
  if(i.commandName==='play'){
    await i.deferReply();
    try{
      const track = await searchMusic(i.options.getString('cancion'));
      queue.push(track);
      if(!getVoiceConnection(i.guild.id)) { const ch = i.member?.voice?.channel; if(ch) getConnection(ch, i.guild); }
      if(!isPlaying) { playNext(); i.followUp(`🎶 Ahora: **${track.title}**`); } else i.followUp(`✅ Cola #${queue.length}: **${track.title}**`);
    }catch(e){ i.followUp('Error: '+e.message); }
  }
  if(i.commandName==='skip'){ player?.stop(); i.reply('⏭️ Skip'); }
  if(i.commandName==='stop'){ queue=[]; player?.stop(); i.reply('🛑 Parado'); }
  if(i.commandName==='queue'){ i.reply(queue.length? queue.map((t,k)=> `${k===0?'▶️':'#'+k} ${t.title}`).join('\n') : 'Vacía'); }
  if(i.commandName==='join'){ const ch = i.member?.voice?.channel; if(ch){ getConnection(ch, i.guild); i.reply('🔒 Conectado 24/7'); } }
});

client.login(process.env.TOKEN);
