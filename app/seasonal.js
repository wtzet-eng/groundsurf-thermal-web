'use strict';
(function(root){
const schema='groundsurf.thermal.monthly-demand.v1';
const keys=['spaceHeatingKWh','dhwKWh','coolingKWh'];
const header='month,space_heating_kwh,dhw_kwh,cooling_kwh';
function num(x,min,max,field,nullable=false){
 if(nullable&&x===null)return null;
 if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw Error(field);
 return x;
}
function days(year,month){return new Date(Date.UTC(year,month,0)).getUTCDate();}
function validate(p,allowDraft=false){
 if(!p||p.schema!==schema||!Number.isInteger(p.year)||p.year<1900||p.year>2200||!p.efficiency||!Array.isArray(p.months)||p.months.length!==12||!p.evidence)throw Error('profile');
 const efficiency={heatingCOP:num(p.efficiency.heatingCOP,1.01,10,'heatingCOP',allowDraft),dhwCOP:num(p.efficiency.dhwCOP,1.01,10,'dhwCOP',allowDraft),coolingEER:num(p.efficiency.coolingEER,0.5,20,'coolingEER',allowDraft)};
 const {origin,source,edited}=p.evidence;
 if(!['manual','csv','synthetic'].includes(origin)||typeof source!=='string'||source.length>500||typeof edited!=='boolean')throw Error('evidence');
 const months=p.months.map((m,i)=>{
 if(!m||m.month!==i+1)throw Error('month');
 return {month:i+1,...Object.fromEntries(keys.map(k=>[k,num(m[k],0,1e9,k,allowDraft)]))};
 });
 return {schema,year:p.year,efficiency,months,evidence:{origin,source,edited}};
}
function blank(){return {schema,year:2026,efficiency:{heatingCOP:4,dhwCOP:3,coolingEER:4},months:Array.from({length:12},(_,i)=>({month:i+1,spaceHeatingKWh:null,dhwKWh:null,coolingKWh:null})),evidence:{origin:'manual',source:'',edited:false}};}
function sample(){const p=blank();p.months=[3000,2500,1800,900,300,0,0,0,300,1100,2000,3100].map((h,i)=>({month:i+1,spaceHeatingKWh:h,dhwKWh:200,coolingKWh:[0,0,0,0,100,300,600,500,100,0,0,0][i]}));p.evidence={origin:'synthetic',source:'Synthetic teaching example; not a measured building',edited:false};return p;}
function parseCSV(text){
 if(typeof text!=='string'||text.length>65536)throw Error('csv');
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(lines.length!==13||lines.shift().trim()!==header)throw Error('header');
 const rows=new Map();
 for(const line of lines){const cells=line.split(',').map(s=>s.trim());if(cells.length!==4||!cells.every(s=>/^\d+(?:\.\d+)?$/.test(s)))throw Error('csv number');
 const [month,...vals]=cells.map(Number);if(!Number.isInteger(month)||month<1||month>12||rows.has(month))throw Error('month');
 rows.set(month,{month,...Object.fromEntries(keys.map((k,i)=>[k,num(vals[i],0,1e9,k)]))});}
 return Array.from({length:12},(_,i)=>rows.get(i+1));
}
function inputCSV(p){p=validate(p);return header+'\n'+p.months.map(m=>[m.month,...keys.map(k=>m[k])].join(',')).join('\n')+'\n';}
function calculate(profile){
 const p=validate(profile),{heatingCOP,dhwCOP,coolingEER}=p.efficiency;
 const months=p.months.map(m=>{
 const heatingElectricKWh=m.spaceHeatingKWh/heatingCOP,dhwElectricKWh=m.dhwKWh/dhwCOP,coolingElectricKWh=m.coolingKWh/coolingEER;
 const extractionKWh=m.spaceHeatingKWh-heatingElectricKWh+m.dhwKWh-dhwElectricKWh;
 const rejectionKWh=m.coolingKWh+coolingElectricKWh;
 const netExtractionKWh=extractionKWh-rejectionKWh,daysInMonth=days(p.year,m.month),hours=daysInMonth*24;
 return {...m,daysInMonth,hours,heatingElectricKWh,dhwElectricKWh,coolingElectricKWh,electricKWh:heatingElectricKWh+dhwElectricKWh+coolingElectricKWh,extractionKWh,rejectionKWh,netExtractionKWh,averageExtractionKW:extractionKWh/hours,averageRejectionKW:rejectionKWh/hours,averageNetExtractionKW:netExtractionKWh/hours};
 });
 const totalKeys=[...keys,'hours','heatingElectricKWh','dhwElectricKWh','coolingElectricKWh','electricKWh','extractionKWh','rejectionKWh','netExtractionKWh'];
 const annual=Object.fromEntries(totalKeys.map(k=>[k,months.reduce((s,m)=>s+m[k],0)]));
 annual.averageNetExtractionKW=annual.netExtractionKWh/annual.hours;
 return {method:'monthly-active-heat-pump-energy-balance-v1',status:'energy-balance-only',signConvention:'positive net extraction; negative net heat rejection',months,annual};
}
function resultCSV(result){const fields=['month','daysInMonth',...keys,'heatingElectricKWh','dhwElectricKWh','coolingElectricKWh','electricKWh','extractionKWh','rejectionKWh','netExtractionKWh','averageExtractionKW','averageRejectionKW','averageNetExtractionKW'];return fields.join(',')+'\n'+result.months.map(m=>fields.map(k=>m[k]).join(',')).join('\n')+'\n';}
const api={schema,keys,header,blank,sample,validate,parseCSV,inputCSV,calculate,resultCSV};if(typeof module!=='undefined')module.exports=api;else root.Seasonal=api;
})(globalThis);
