require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT||8000);
const ffmpeg = require('ffmpeg-static');
if(ffmpeg) process.env.FFMPEG_PATH = ffmpeg;

const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus, entersState, getVoiceConnection } = require('@discordjs/voice');

const client = new Client({ intents: [3276799] });

let connection, player, queue = [], isPlaying = false;
const VOICE_CHANNEL_ID = '1579870418871910610';
const GUILD_ID = '1579870418083250399';

const AUTO = ['Myke Towers','Feid','Bad Bunny','Anuel AA'];

async function search(q){
  const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=1`);
  const d = await r.json();
  if(!d.results[0]?.previewUrl) throw new Error('No preview');
  return { title: `${d.results[0].trackName} - ${d.results[0].artistName}`, url: d.results[0].previewUrl };
}

async function join(channel, guild){
  if(connection) try{ connection.destroy(); }catch{}
  connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: guild.id,
    adapterCreator: guild.voiceAdapterCreator,
    selfDeaf: false,
    selfMute: false,
  });
  connection.on(VoiceConnectionStatus.Disconnected, async ()=>{
    try{ await Promise.race([entersState(connection, VoiceConnectionStatus.Signalling, 5000), entersState(connection, VoiceConnectionStatus.Connecting, 5000)]); }catch{ connection.destroy(); }
  });
  try{ await entersState(connection, VoiceConnectionStatus.Ready, 20000); console.log('🔊 VOZ CONECTADA Y LISTA'); }catch(e){ console.log('No se pudo conectar voz:', e.message); }
  
  if(!player){
    player = createAudioPlayer();
    player.on(AudioPlayerStatus.Playing, ()=> console.log('▶️ EMPEZÓ A SONAR'));
    player.on(AudioPlayerStatus.Idle, ()=>{ queue.shift(); if(queue.length>0) play(); else { isPlaying=false; setTimeout(auto, 5000); } });
    player.on('error', e=>{ console.log('Player error', e.message); queue.shift(); play(); });
  }
  connection.subscribe(player);
}

async function play(){
  if(queue.length===0){ isPlaying=false; return; }
  isPlaying=true;
  try{
    const resource = createAudioResource(queue[0].url, { inlineVolume: true });
    resource.volume.setVolume(1);
    player.play(resource);
    console.log(`SONANDO: ${queue[0].title}`);
  }catch(e){ console.log('Error play', e); queue.shift(); play(); }
}

async function auto(){
  if(isPlaying || queue.length>0) return;
  try{ const t = await search(AUTO[Math.floor(Math.random()*AUTO.length)]); queue.push(t); play(); }catch{}
}

client.on('clientReady', async ()=>{
  console.log('✅ BOT LISTO');
  try{ const g = await client.guilds.fetch(GUILD_ID); const c = await g.channels.fetch(VOICE_CHANNEL_ID); if(c){ await join(c,g); setTimeout(auto, 1000); } }catch(e){ console.log(e.message); }
});

client.on('interactionCreate', async i=>{
  if(!i.isChatInputCommand()) return;
  if(i.commandName==='join'){
    const vc = i.member?.voice?.channel; 
    if(!vc) return i.reply({content:'Entra a voz primero!', ephemeral:true}).catch(()=>{});
    await i.deferReply().catch(()=>{});
    try{
      await join(vc, i.guild);
      await i.followUp('🔊 Conectado a '+vc.name+' - Ahora usa /play').catch(()=>{});
    }catch(e){
      await i.followUp('Error entrando: '+e.message).catch(()=>{});
    }
    return;
  }
  if(i.commandName==='play'){
    await i.deferReply();
    try{
      const track = await search(i.options.getString('cancion'));
      queue.push(track);
      const vc = i.member?.voice?.channel; if(!getVoiceConnection(i.guild.id) && vc) await join(vc, i.guild);
      if(!isPlaying) { play(); i.followUp(`▶️ Sonando: **${track.title}** - Si no escuchas, sube mi volumen al 100%`); }
      else i.followUp(`✅ Cola: **${track.title}**`);
    }catch(e){ i.followUp('Error '+e.message); }
  }
  if(i.commandName==='skip'){ player?.stop(); i.reply('⏭️'); }
  if(i.commandName==='stop'){ queue=[]; player?.stop(); i.reply('🛑'); }
  if(i.commandName==='queue'){ i.reply(queue.length? queue.map((t,k)=> `${k===0?'▶️':'#'+k} ${t.title}`).join('\n') : 'Vacia'); }
});

client.login(process.env.TOKEN);
