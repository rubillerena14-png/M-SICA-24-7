require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT||8000);
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus, VoiceConnectionStatus } = require('@discordjs/voice');

const client = new Client({ intents: [3276799] });
let connection, player, queue = [], isPlaying = false, currentChannel = null, guildId = null;

async function searchMusic(query) {
  try {
    const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=1`);
    const d = await r.json();
    if (d.results?.[0]?.previewUrl) {
      return { title: `${d.results[0].trackName} - ${d.results[0].artistName}`, url: d.results[0].previewUrl, link: d.results[0].trackViewUrl };
    }
  } catch {}
  try {
    const r = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(query)}`);
    const d = await r.json();
    if (d.data?.[0]?.preview) return { title: `${d.data[0].title} - ${d.data[0].artist.name}`, url: d.data[0].preview, link: d.data[0].link };
  } catch {}
  throw new Error('No encontré');
}

async function playNext(interaction) {
  if (queue.length === 0) { isPlaying = false; return; }
  isPlaying = true;
  const track = queue[0];
  try {
    const resource = createAudioResource(track.url);
    player.play(resource);
    if (interaction) interaction.followUp(`🎶 Ahora: **${track.title}**\n${track.link}\n📋 Quedan ${queue.length-1} en cola`).catch(()=>{});
  } catch(e) { console.log(e); queue.shift(); playNext(); }
}

client.on('ready',()=>console.log(`✅ BOT 24/7 COLA - ${client.user.tag}`));

client.on('interactionCreate', async i=>{
  if(!i.isChatInputCommand()) return;
  const vc = i.member?.voice?.channel;
  if(!vc && i.commandName !== 'queue') return i.reply({content:'Entra a voz!', ephemeral:true});

  if(i.commandName==='join'){
    guildId = i.guild.id; currentChannel = vc;
    connection = joinVoiceChannel({ channelId: vc.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf: false });
    if(!player){ player = createAudioPlayer(); connection.subscribe(player); 
      player.on(AudioPlayerStatus.Idle, ()=>{ queue.shift(); playNext(); });
      // 24/7 reconexión
      connection.on(VoiceConnectionStatus.Disconnected, ()=>{
        setTimeout(()=>{
          if(guildId && currentChannel){
            try{ connection = joinVoiceChannel({ channelId: currentChannel.id, guildId: guildId, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf:false }); connection.subscribe(player); }catch{}
          }
        },5000);
      });
    }
    return i.reply(`🔒 24/7 Conectado a ${vc.name} - no me saldré`);
  }

  if(i.commandName==='play'){
    await i.deferReply();
    try{
      const q = i.options.getString('cancion');
      const track = await searchMusic(q);
      queue.push(track);
      if(!connection || !player){
        guildId = i.guild.id; currentChannel = vc;
        connection = joinVoiceChannel({ channelId: vc.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator, selfDeaf:false });
        player = createAudioPlayer(); connection.subscribe(player);
        player.on(AudioPlayerStatus.Idle, ()=>{ queue.shift(); playNext(); });
      }
      if(!isPlaying){ playNext(i); }
      else { return i.followUp(`✅ Agregado a cola: **${track.title}**\nPosición #${queue.length}`); }
    }catch(e){ return i.followUp('Error: '+e.message); }
  }

  if(i.commandName==='skip'){ 
    if(queue.length>0){ player.stop(); return i.reply(`⏭️ Skip - quedan ${queue.length-1}`); }
    return i.reply('Nada que skipear');
  }
  if(i.commandName==='stop'){ queue=[]; if(player) player.stop(); return i.reply('🛑 Cola borrada y parado'); }
  if(i.commandName==='queue'){
    if(queue.length===0) return i.reply('📭 Cola vacía - usa /play');
    const list = queue.slice(0,10).map((t,idx)=> `${idx===0?'▶️':'#'+(idx+1)} ${t.title}`).join('\n');
    return i.reply(`📋 **Cola 24/7 (${queue.length}):**\n${list}`);
  }
});

client.login(process.env.TOKEN);
