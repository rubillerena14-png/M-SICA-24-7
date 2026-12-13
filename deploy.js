require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
  new SlashCommandBuilder().setName('entra').setDescription('Entra 24/7 al canal de voz'),
  new SlashCommandBuilder().setName('play').setDescription('Pon musica').addStringOption(o=>o.setName('query').setDescription('Nombre de la cancion').setRequired(true)),
  new SlashCommandBuilder().setName('skip').setDescription('Siguiente cancion'),
  new SlashCommandBuilder().setName('stop').setDescription('Para la musica'),
].map(c=>c.toJSON());

const rest = new REST({version:'10'}).setToken(process.env.TOKEN);
(async()=>{
try{
console.log('Registrando comandos...');
await rest.put(Routes.applicationCommands(process.env.CLIENT_ID),{body:commands});
console.log('Comandos LISTOS - ahora cambia a node index.js');
}catch(e){console.log(e)}
})();
