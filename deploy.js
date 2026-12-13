const { REST, Routes } = require('discord.js');
const CLIENT_ID = '1581594808391303221';
const GUILD_ID = '1579870418083250399';
const TOKEN = process.env.TOKEN;

const commands = [
  { name: 'join', description: 'Conectar bot 24/7' },
  { name: 'play', description: 'Reproducir musica', options: [{ name: 'cancion', description: 'que cancion', type: 3, required: true }] },
  { name: 'skip', description: 'Skipear' },
  { name: 'stop', description: 'Parar y borrar cola' },
  { name: 'queue', description: 'Ver cola de canciones' },
];

const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
  try {
    console.log('Registrando...');
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
    console.log('✅ Comandos creados: /join /play /skip /stop /queue');
  } catch(e){ console.log(e); }
})();
