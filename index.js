require('http').createServer((req,res)=>res.end('ON')).listen(process.env.PORT||8000);
const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource } = require('@discordjs/voice');
require('dotenv').config();

const client = new Client({ intents: [3276799] });
let connection, player, spotifyToken = null, tokenExpires = 0;

async function getSpotifyToken() {
  if (spotifyToken && Date.now() < tokenExpires) return spotifyToken;
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(process.env.SPOTIFY_CLIENT_ID + ':' + process.env.SPOTIFY_CLIENT_SECRET).toString('base64')
    },
    body: 'grant_type=client_credentials'
  });
  const body = await res.json();
  if (res.status === 429) {
    if (body.error?.reason === 'QUOTA_EXCEEDED') throw new Error('QUOTA_EXCEEDED: Se acabó la cuota, parando requests. Revisa https://developer.spotify.com/dashboard');
    const retry = res.headers.get('Retry-After') || '60';
    throw new Error(`Rate limit, reintenta en ${retry}s`);
  }
  if (res.status === 403) throw new Error('403: No estás en la allowlist, el owner no es Premium, o falta scope. Agrega usuarios en Gestión de usuarios');
  if (!res.ok) throw new Error(`Error token ${res.status}: ${JSON.stringify(body)}`);
  
  spotifyToken = body.access_token;
  tokenExpires = Date.now() + (body.expires_in * 1000) - 60000;
  return spotifyToken;
}

async function searchSpotify(query) {
  const token = await getSpotifyToken();
  const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=1`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (res.status === 429) {
    const b = await res.json();
    if (b.error?.reason === 'QUOTA_EXCEEDED') throw new Error('QUOTA_EXCEEDED');
    throw new Error(`429 Retry-After: ${res.headers.get('Retry-After')}`);
  }
  if (res.status === 403) throw new Error('403: Usuario no está en User Management, o owner no es Premium');
  const data = await res.json();
  if (!data.tracks?.items?.length) return null;
  return data.tracks.items[0]; // contiene preview_url, name, artists, etc.
}

client.on('ready',()=>console.log('✅ BOT PRENDIDO SPOTIFY PERSONAL - Tier: Personal'));

client.on('interactionCreate', async i=>{
  if(!i.isChatInputCommand()) return;
  const vc = i.member?.voice?.channel;
  if(!vc) return i.reply({content:'Entra a voz!', ephemeral:true});
  
  if(i.commandName==='join'){
    connection = joinVoiceChannel({ channelId: vc.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator });
    return i.reply(`🔒 Conectado a ${vc.name}`);
  }
  if(i.commandName==='play'){
    await i.deferReply();
    try{
      const q = i.options.getString('cancion');
      if(!connection) connection = joinVoiceChannel({ channelId: vc.id, guildId: i.guild.id, adapterCreator: i.guild.voiceAdapterCreator });
      const track = await searchSpotify(q);
      if(!track) return i.followUp('No encontré nada');
      if(!track.preview_url) return i.followUp(`Encontré **${track.name}** pero no tiene preview (algunas canciones no tienen). Prueba otra.\nhttps://open.spotify.com/track/${track.id}`);
      
      const resource = createAudioResource(track.preview_url);
      if(!player){ player = createAudioPlayer(); connection.subscribe(player); }
      player.play(resource);
      // Atribución requerida por Spotify
      return i.followUp(`🎶 **${track.name}** - ${track.artists.map(a=>a.name).join(', ')}\nPreview 30s de Spotify\nhttps://open.spotify.com/track/${track.id}`);
    }catch(e){
      console.log(e);
      return i.followUp('Error: '+e.message.slice(0,1000));
    }
  }
  if(i.commandName==='stop'){ if(player) player.stop(); return i.reply('🛑'); }
});

client.login(process.env.TOKEN);
