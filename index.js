require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT||8000);
const ffmpeg = require('ffmpeg-static');
if(ffmpeg) process.env.FFMPEG_PATH = ffmpeg;
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, getVoiceConnection } = require('@discordjs/voice');
const client = new Client({ intents: [3276799] });
let connection, player, queue = [], isPlaying = false;

function getPlayer(){
  if(!player){
    player = createAudioPlayer();
    player.on(AudioPlayerStatus.Idle, ()=>{ queue.shift(); if(queue.length>0) play(); else isPlaying=false; });
  }
  return player;
}
function join(channel, guild){
  connection = joinVoiceChannel({ channelId: channel.id, guildId: guild.id, adapterCreator: guild.voiceAdapterCreator, selfDeaf: false, selfMute: false });
  connection.subscribe(getPlayer());
  console.log('Conectado a '+channel.name);
}

async function play(){
  if(queue.length===0){ isPlaying=false; return; }
  isPlaying=true;
  try{
    // Si es prueba, usa ffmpeg tono
    let resource;
    if(queue[0].url === 'test'){
      resource = createAudioResource(`-re -f lavfi -i "sine=frequency=440:duration=5"`, { inputArgs: ['-re'] });
    } else {
      resource = createAudioResource(queue[0].url, { inlineVolume:true });
      resource.volume.setVolume(1);
    }
    getPlayer().play(resource);
    console.log('SONANDO: '+queue[0].title);
  }catch(e){ console.log('Error play '+e.message); }
}

async function search(q){
  const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=1`);
  const d = await r.json();
  return { title: `${d.results[0].trackName} - ${d.results[0].artistName}`, url: d.results[0].previewUrl };
}

client.on('clientReady', ()=> console.log('✅ BOT LISTO'));
client.on('ready', ()=> console.log('✅ BOT LISTO'));

client.on('interactionCreate', async i=>{
  if(!i.isChatInputCommand()) return;
  if(i.commandName==='entra' || i.commandName==='join'){
    const vc = i.member?.voice?.channel; if(!vc) return i.reply({content:'Entra a voz!', ephemeral:true});
    join(vc, i.guild); return i.reply('🔊 Entrando a '+vc.name);
  }
  if(i.commandName==='play'){
    await i.deferReply();
    if(i.options.getString('cancion') === 'test'){
      queue.push({title:'TONO DE PRUEBA 5s', url:'test'});
      if(!getVoiceConnection(i.guild.id)){ const vc = i.member?.voice?.channel; if(vc) join(vc, i.guild); }
      setTimeout(()=> play(), 1000);
      return i.followUp('🔊 Tono de prueba 440Hz por 5s - Si escuchas esto, la voz SÍ funciona');
    }
    const t = await search(i.options.getString('cancion'));
    queue.push(t);
    if(!getVoiceConnection(i.guild.id)){ const vc = i.member?.voice?.channel; if(vc) join(vc, i.guild); }
    setTimeout(()=> play(), 2000);
    await i.followUp('▶️ '+t.title);
  }
  if(i.commandName==='skip'){ getPlayer().stop(); i.reply('⏭️').catch(()=>{}); }
  if(i.commandName==='stop'){ queue=[]; getPlayer().stop(); i.reply('🛑').catch(()=>{}); }
  if(i.commandName==='queue'){ i.reply(queue.length? queue.map((t,k)=> `${k===0?'▶️':'#'+k} ${t.title}`).join('\n') : 'Vacia').catch(()=>{}); }
});

client.login(process.env.TOKEN);
