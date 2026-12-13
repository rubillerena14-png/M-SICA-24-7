require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT||8000);
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource } = require('@discordjs/voice');

const client = new Client({ intents: [3276799] });
let connection, player;

async function searchMusic(query) {
  // 1. Intenta iTunes (más estable)
  try {
    const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=1`);
    const d = await r.json();
    if (d.results?.[0]?.previewUrl) {
      return { title: `${d.results[0].trackName} - ${d.results[0].artistName}`, url: d.results[0].previewUrl, link: d.results[0].trackViewUrl };
    }
  } catch(e) { console.log('iTunes fail', e.message); }
  
  // 2. Fallback Deezer
  try {
    const r = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(query)}`);
    const d = await r.json();
    if (d.data?.[0]?.preview) {
      return { title: `${d.data[0].title} - ${d.data[0].artist.name}`, url: d.data[0].preview, link: d.data[0].link };
    }
  } catch(e) { console.log('Deezer fail', e.message); }

  throw new Error('No encontré preview para eso');
}

client.on('ready',()=>console.log(`✅ BOT PRENDIDO SIN PREMIUM - ${client.user.tag}`));

client.on('interactionCreate', async i=>{
  if(!i.isChatInputCommand()) return;
  const vc = i.member?.voice?.channel;
  if(!vc) return i.reply({content:'Entra a un canal de voz!', ephemeral:true});

  if(i.commandName==='join'){
    connection = joinVoiceChannel({ channelId: vc.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator });
    return i.reply(`🔒 Conectado a ${vc.name}`);
  }
  if(i.commandName==='play'){
    await i.deferReply();
    try{
      const q = i.options.getString('cancion');
      if(!connection) connection = joinVoiceChannel({ channelId: vc.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator });
      const track = await searchMusic(q);
      const resource = createAudioResource(track.url);
      if(!player){ player = createAudioPlayer(); connection.subscribe(player); }
      player.play(resource);
      return i.followUp(`🎶 **${track.title}**\nPreview 30s (sin Premium)\n${track.link}`);
    }catch(e){
      console.log(e);
      return i.followUp('Error: '+e.message);
    }
  }
  if(i.commandName==='stop'){ if(player) player.stop(); return i.reply('🛑'); }
  if(i.commandName==='skip'){ if(player) player.stop(); return i.reply('⏭️'); }
});

client.login(process.env.TOKEN);
