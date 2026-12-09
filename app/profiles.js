'use strict';
(function(root){
const registry=typeof module!=='undefined'?require('./jurisdictions/catalog.js'):JurisdictionRegistry;
const profiles=registry.profiles;
const codes=Object.freeze(Object.keys(profiles));
function known(country){return typeof country==='string'&&Object.hasOwn(profiles,country)}
function advisory(country,mode){
 if(!known(country)||!['closed','shallow-open','deep'].includes(mode))throw Error('jurisdiction');
 const p=profiles[country],r=p.modes[mode];
 return {schema:'groundsurf.jurisdiction-advisory.v1',registryVersion:registry.version,country,mode,status:'not-verified',reviewed:r?.reviewed??null,effective:r?.effective??null,authority:r?.authority??null,guidance:r?.guidance??null,sources:r?.sources??[],coverage:p.coverage,unknowns:['site-location','local-rules','protection-zones','permit-conditions','authority-confirmation']};
}
function check(country,depth){if(!known(country)||!Number.isFinite(depth)||depth<0)throw Error('jurisdiction');const flags=['localReview'];if(country==='INT')flags.push('international');if(country==='DE'&&depth>100)flags.push('de100');if(country==='PL'&&depth>30&&depth<=100)flags.push('pl30');if(country==='PL'&&depth>100)flags.push('pl100');return {...advisory(country,'closed'),flags};}
const api={profiles,codes,known,advisory,check};if(typeof module!=='undefined')module.exports=api;else root.Rules=api;
})(globalThis);
