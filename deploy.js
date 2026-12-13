require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');
const commands = [
  new SlashCommandBuilder().setName('entra').setDescription('Entra 24/7'),
  new SlashCommandBuilder().setName('play').setDescription('Pon musica').addStringOption(o=>o.setName('cancion').setDescription('Nombre cancion').setRequired(true)),
  new SlashCommandBuilder().setName('skip').setDescription('Siguiente'),
  new SlashCommandBuilder().setName('stop').setDescription('Para musica'),
].map(c=>c.toJSON());
const rest = new REST({version:'10'}).setToken(process.env.TOKEN);
(async()=>{
await rest.put(Routes.applicationCommands(process.env.CLIENT_ID),{body:commands});
console.log('Comandos LISTOS - 1 solo');
})();
