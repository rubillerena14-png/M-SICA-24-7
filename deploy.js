require('dotenv').config();
const { REST, Routes } = require('discord.js');
const rest = new REST({version:'10'}).setToken(process.env.TOKEN);
(async()=>{
try{
console.log('Borrando comandos duplicados...');
await rest.put(Routes.applicationCommands(process.env.CLIENT_ID),{body:[]});
console.log('Borrados! Ahora pon el bueno');
}catch(e){console.log(e)}
})();
