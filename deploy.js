const { REST, Routes, SlashCommandBuilder } = require('discord.js');
const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

const commands = [
  new SlashCommandBuilder().setName('join').setDescription('Me uno 24/7 y no me salgo'),
  new SlashCommandBuilder().setName('play').setDescription('Pon música 24/7').addStringOption(o=>o.setName('cancion').setDescription('Nombre o link').setRequired(true)),
  new SlashCommandBuilder().setName('skip').setDescription('Siguiente canción'),
  new SlashCommandBuilder().setName('stop').setDescription('Detener música')
].map(c=>c.toJSON());

(async () => {
  console.log('Registrando comandos...');
  await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commands });
  console.log('✅ Comandos registrados: /join /play /skip /stop');
})();
