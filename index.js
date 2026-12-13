const{Client,GatewayIntentBits}=require('discord.js');
const{joinVoiceChannel,createAudioPlayer,createAudioResource,AudioPlayerStatus,getVoiceConnection}=require('@discordjs/voice');
const play=require('play-dl');
const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildVoiceStates]});
const q=new Map();
process.on('unhandledRejection',()=>{}); process.on('uncaughtException',()=>{});
client.on('ready',()=>console.log('BOT LISTO 24/7'));
client.on('interactionCreate',async i=>{
if(!i.isChatInputCommand())return;
try{
if(i.commandName==='entra'){
const ch=i.member?.voice?.channel; if(!ch)return i.reply({content:'Entra a voz',ephemeral:true});
await i.deferReply(); let c=getVoiceConnection(i.guildId);
if(!c){c=joinVoiceChannel({channelId:ch.id,guildId:i.guildId,adapterCreator:i.guild.voiceAdapterCreator,selfDeaf:false})}
if(!q.has(i.guildId)){const p=createAudioPlayer();p.on(AudioPlayerStatus.Idle,()=>{const qq=q.get(i.guildId);if(qq){qq.s.shift(); if(qq.s[0])playS(i.guildId,qq.s[0])}}); q.set(i.guildId,{p,s:[]}); c.subscribe(p);}
return i.editReply('Entre 24/7');
}
if(i.commandName==='play'){
const ch=i.member?.voice?.channel; if(!ch)return i.reply({content:'Entra a voz',ephemeral:true});
// LEE CUALQUIER NOMBRE DE OPCION
const query = i.options.data[0]?.value || i.options.getString('cancion') || i.options.getString('query');
if(!query){return i.reply({content:'Escribe la cancion! Ej: /play feid',ephemeral:true});}
await i.deferReply();
const search=await play.search(query,{limit:1}); if(!search[0])return i.editReply('No encontré');
const song={t:search[0].title,u:search[0].url};
if(!q.has(i.guildId))return i.editReply('Usa /entra primero');
const qq=q.get(i.guildId); qq.s.push(song);
if(qq.s.length===1){playS(i.guildId,song); return i.editReply('Reproduciendo: '+song.t)} else return i.editReply('Añadida: '+song.t);
}
if(i.commandName==='skip'){q.get(i.guildId)?.p.stop(); return i.reply('Skip');}
if(i.commandName==='stop'){const qq=q.get(i.guildId); if(qq){qq.s=[]; qq.p.stop();} return i.reply('Stop');}
}catch(e){console.log(e.message); if(!i.replied) i.reply({content:'Error: '+e.message,ephemeral:true}).catch(()=>{}); if(i.deferred) i.editReply('Error: '+e.message).catch(()=>{});}
});
async function playS(g,s){const qq=q.get(g); if(!qq)return; try{const st=await play.stream(s.u); const r=createAudioResource(st.stream,{inputType:st.type}); qq.p.play(r);}catch(e){console.log(e.message);}}
client.login(process.env.TOKEN);
