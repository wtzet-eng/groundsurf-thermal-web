'use strict';
(function(root){
const profiles={INT:{name:'International',sources:[]},DE:{name:'Deutschland',sources:[['§ 127 BBergG','https://www.gesetze-im-internet.de/bbergg/__127.html'],['DIN EN 17522:2025-03','https://www.dinmedia.de/en/standard/din-en-17522/365362494']]},PL:{name:'Polska',sources:[['Gov.pl: 30–100 m','https://www.gov.pl/web/kontaktoze/odwiert-od-30-do-100-m'],['Gov.pl: >100 m','https://www.gov.pl/web/kontaktoze/odwiert-powyzej-100-m']]}};
function check(country,depth){if(!profiles[country]||!Number.isFinite(depth))throw Error('jurisdiction');const flags=['localReview'];if(country==='INT')flags.push('international');if(country==='DE'&&depth>100)flags.push('de100');if(country==='PL'&&depth>30&&depth<=100)flags.push('pl30');if(country==='PL'&&depth>100)flags.push('pl100');return {status:'not-verified',flags,sources:profiles[country].sources,reviewed:'2026-12-01'};}
const api={profiles,check};if(typeof module!=='undefined')module.exports=api;else root.Rules=api;
})(globalThis);
