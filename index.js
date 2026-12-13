const{Client,GatewayIntentBits}=require('discord.js');
const{joinVoiceChannel,createAudioPlayer,createAudioResource,AudioPlayerStatus,VoiceConnectionStatus,getVoiceConnection}=require('@discordjs/voice');
const play=require('play-dl');
const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildVoiceStates]});
const q=new Map();
process.on('unhandledRejection',e=>console.log('Error:',e.message));
process.on('uncaughtException',e=>console.log('Error:',e.message));
client.on('ready',()=>console.log('BOT LISTO 24/7'));
client.on('interactionCreate',async i=>{
if(!i.isChatInputCommand())return;
const g=i.guildId;
try{
if(i.commandName==='entra'){
const ch=i.member?.voice?.channel;
if(!ch)return i.reply({content:'Entra a voz!',ephemeral:true}).catch(()=>{});
await i.deferReply().catch(()=>{});
let c=getVoiceConnection(g);
if(!c){c=joinVoiceChannel({channelId:ch.id,guildId:g,adapterCreator:i.guild.voiceAdapterCreator,selfDeaf:false});c.on(VoiceConnectionStatus.Disconnected,()=>{try{c.rejoin()}catch{}});}
if(!q.has(g)){const p=createAudioPlayer();p.on(AudioPlayerStatus.Idle,()=>{const qq=q.get(g);if(qq&&qq.s.length>0){qq.s.shift();if(qq.s.length>0)ps(g,qq.s[0])}});q.set(g,{p:p,s:[]});c.subscribe(p);}
return i.editReply('Entre 24/7 - no me salgo').catch(()=>{});
}
if(i.commandName==='play'){
const ch=i.member?.voice?.channel;
if(!ch)return i.reply({content:'Entra a voz!',ephemeral:true}).catch(()=>{});
await i.deferReply().catch(()=>{});
let query=i.options.getString('query')||i.options.getString('cancion')||i.options.getString('song');
if(!query||query.trim()===''){return i.editReply('Escribe el nombre! Ejemplo: /play feid').catch(()=>{});}
try{
let song;const search=await play.search(query,{limit:1});if(!search[0])return i.editReply('No encontre').catch(()=>{});song={t:search[0].title,u:search[0].url};
if(!q.has(g))return i.editReply('Usa /entra primero').catch(()=>{});
const qq=q.get(g);qq.s.push(song);
if(qq.s.length===1){ps(g,song);return i.editReply('Reproduciendo: '+song.t).catch(()=>{});}else return i.editReply('Anadida: '+song.t).catch(()=>{});
}catch(e){return i.editReply('Error: '+e.message).catch(()=>{});}
}
if(i.commandName==='skip'){const qq=q.get(g);if(!qq)return i.reply({content:'Nada',ephemeral:true}).catch(()=>{});qq.p.stop();return i.reply('Skip').catch(()=>{});}
if(i.commandName==='stop'){const qq=q.get(g);if(qq){qq.s=[];qq.p.stop();}return i.reply('Stop 24/7').catch(()=>{});}
}catch(e){console.log('Error:',e.message);}
});
async function ps(g,s){const qq=q.get(g);if(!qq)return;try{const st=await play.stream(s.u);const r=createAudioResource(st.stream,{inputType:st.type});qq.p.play(r);console.log('Tocando '+s.t);}catch(e){console.log(e.message);qq.s.shift();if(qq.s.length>0)setTimeout(()=>ps(g,qq.s[0]),2000);}}
client.login(process.env.TOKEN);
