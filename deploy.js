const { REST, Routes, SlashCommandBuilder } = require('discord.js');
const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = '1579870418083250399';

const commands = [
  new SlashCommandBuilder().setName('play').setDescription('Reproduce musica').addStringOption(o=>o.setName('cancion').setDescription('nombre de la cancion').setRequired(true)),
  new SlashCommandBuilder().setName('entra').setDescription('Entra a tu voz 24/7'),
  new SlashCommandBuilder().setName('skip').setDescription('Saltar cancion'),
  new SlashCommandBuilder().setName('stop').setDescription('Parar musica'),
  new SlashCommandBuilder().setName('queue').setDescription('Ver cola'),
].map(c=>c.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);
(async()=>{
  try{
    console.log('Registrando comandos...');
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
    console.log('✅ Comandos: play, entra, skip, stop, queue - LISTOS');
  }catch(e){ console.log(e); }
})();
