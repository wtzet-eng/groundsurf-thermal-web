'use strict';
(function(root){
const E=typeof module!=='undefined'?require('./ensemble'):root.Ensemble;
function leaveOneOut(members){
 if(members.length<3)return null;
 const rows=members.map((m,i)=>{
 const rest=members.filter((_,j)=>i!==j),count=rest.filter(v=>v.within).length;
 return {omittedId:m.id,seed:m.seed,withinFrequency:count/rest.length,p50Low:E.quantile(rest.map(v=>v.low),.5)};
 });
 const range=k=>({min:Math.min(...rows.map(v=>v[k])),max:Math.max(...rows.map(v=>v[k]))});
 return {method:'leave-one-member-out, descriptive, not confidence interval',members:members.length,frequency:range('withinFrequency'),p50Low:range('p50Low'),omissions:rows};
}
function pair(a,b){
 const byId=new Map(b.members.map(m=>[m.id,m]));
 if(a.members.length!==byId.size||a.members.some(m=>!byId.has(m.id)||byId.get(m.id).seed!==m.seed))throw Error('unpaired ensemble');
 const rows=a.members.map(m=>{const n=byId.get(m.id);return {id:m.id,seed:m.seed,deltaLow:n.low-m.low,deltaHigh:n.high-m.high,aWithin:m.within,bWithin:n.within};});
 return {a:a.id,b:b.id,deltaCost:b.cost-a.cost,deltaDrilledM:b.drilledM-a.drilledM,deltaLow:E.stats(rows.map(r=>r.deltaLow)),deltaHigh:E.stats(rows.map(r=>r.deltaHigh)),bothWithin:rows.filter(r=>r.aWithin&&r.bWithin).length,onlyA:rows.filter(r=>r.aWithin&&!r.bWithin).length,onlyB:rows.filter(r=>!r.aWithin&&r.bWithin).length,neither:rows.filter(r=>!r.aWithin&&!r.bWithin).length,rows};
}
function review(o,criteria){
 const rows=o.members.map(m=>({...m,margin:Math.min(m.low-criteria.low,criteria.high-m.high)})).sort((a,b)=>a.margin-b.margin||a.id.localeCompare(b.id));
 const passes=rows.filter(m=>m.within),fails=rows.filter(m=>!m.within);
 const span=a=>a.length?{min:Math.min(...a.map(m=>m.k)),max:Math.max(...a.map(m=>m.k))}:null;
 return {id:o.id,within:passes.length,outside:fails.length,closestOrWorst:rows[0],passingConductivity:span(passes),failingConductivity:span(fails),conductivityRankAssociation:o.sensitivity?.conductivityVsLow??null,capacityRankAssociation:o.sensitivity?.capacityVsLow??null,reviewFocus:'check provenance, conductivity assumptions, conditioning and profile representativeness; consider site investigation or thermal response testing where justified; no spatial location or value-of-information estimate'};
}
function summarize(outcomes,criteria,complete){
 if(!complete)return null;
 const designs=outcomes.map(o=>({id:o.id,leaveOneOut:leaveOneOut(o.members),review:review(o,criteria)})),pairs=[];
 for(let i=0;i<outcomes.length;i++)for(let j=i+1;j<outcomes.length;j++)pairs.push(pair(outcomes[i],outcomes[j]));
 return {schema:'groundsurf.thermal.diagnostics.v1',designs,pairs,limitations:['Paired differences use matching retained member IDs and seeds','Leave-one-out ranges are order-independent sensitivity diagnostics, not sampling confidence intervals','Investigation review identifies influential assumptions, not optimal sampling locations or a quantified value of information','Constant heat capacity cannot be assessed independently']};
}
const api={leaveOneOut,pair,review,summarize};if(typeof module!=='undefined')module.exports=api;else root.Diagnostics=api;
})(globalThis);
