require('dotenv').config();
const { REST, Routes } = require('discord.js');
const rest = new REST({version:'10'}).setToken(process.env.TOKEN);
const GUILD_ID = '1579870418083250399';
(async()=>{
try{
console.log('Borrando globales...');
await rest.put(Routes.applicationCommands(process.env.CLIENT_ID),{body:[]});
console.log('Borrando de tu servidor PELIS...');
await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, GUILD_ID),{body:[]});
console.log('TODO BORRADO - ahora pon el bueno en 5 min');
}catch(e){console.log(e)}
})();
