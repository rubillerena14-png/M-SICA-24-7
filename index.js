require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT||8000);
const ffmpeg = require('ffmpeg-static');
if(ffmpeg) process.env.FFMPEG_PATH = ffmpeg;
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus, entersState, getVoiceConnection } = require('@discordjs/voice');
const client = new Client({ intents: [3276799] });
let connection, player, queue = [], isPlaying = false;

async function search(q){
  const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=1`);
  const d = await r.json();
  return { title: `${d.results[0].trackName} - ${d.results[0].artistName}`, url: d.results[0].previewUrl };
}

async function join(channel, guild){
  if(connection) try{ connection.destroy(); }catch{}
  connection = joinVoiceChannel({ channelId: channel.id, guildId: guild.id, adapterCreator: guild.voiceAdapterCreator, selfDeaf: false, selfMute: false });
  await entersState(connection, VoiceConnectionStatus.Ready, 20000);
  if(!player){
    player = createAudioPlayer();
    player.on(AudioPlayerStatus.Playing, ()=> console.log('▶️ SONANDO'));
    player.on(AudioPlayerStatus.Idle, ()=>{ queue.shift(); if(queue.length>0) play(); else isPlaying=false; });
    player.on('error', e=> console.log('Player error '+e.message));
  }
  connection.subscribe(player);
  console.log('🔊 VOZ CONECTADA');
}

async function play(){
  if(queue.length===0){ isPlaying=false; return; }
  isPlaying=true;
  const res = createAudioResource(queue[0].url, { inlineVolume:true });
  res.volume.setVolume(1);
  player.play(res);
  console.log('SONANDO: '+queue[0].title);
}

client.on('clientReady', ()=> console.log('✅ BOT LISTO - usa /join en PELIS'));
client.on('ready', ()=> console.log('✅ BOT LISTO - usa /join en PELIS'));

client.on('interactionCreate', async i=>{
  if(!i.isChatInputCommand()) return;
  if(i.commandName==='join'){
    const vc = i.member?.voice?.channel;
    if(!vc) return i.reply({content:'Entra a un canal de voz primero!', ephemeral:true});
    await i.deferReply();
    try{ await join(vc, i.guild); await i.followUp('🔊 Conectado a '+vc.name+' - ahora /play feid'); }
    catch(e){ await i.followUp('Error: '+e.message); }
    return;
  }
  if(i.commandName==='play'){
    await i.deferReply();
    try{
      const t = await search(i.options.getString('cancion'));
      queue.push(t);
      if(!getVoiceConnection(i.guild.id)){
        const vc = i.member?.voice?.channel; if(vc) await join(vc, i.guild);
      }
      if(!isPlaying){ play(); await i.followUp('▶️ '+t.title); }
      else await i.followUp('✅ En cola: '+t.title);
    }catch(e){ await i.followUp('Error: '+e.message); }
  }
  if(i.commandName==='skip'){ player?.stop(); i.reply('⏭️ Skip').catch(()=>{}); }
  if(i.commandName==='stop'){ queue=[]; player?.stop(); i.reply('🛑 Parado').catch(()=>{}); }
  if(i.commandName==='queue'){ i.reply(queue.length? queue.map((t,k)=> `${k===0?'▶️':'#'+k} ${t.title}`).join('\n') : 'Vacía').catch(()=>{}); }
});

client.login(process.env.TOKEN);
