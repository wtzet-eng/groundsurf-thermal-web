'use strict';
(function(root){
let evidence={origin:'manual',source:'',edited:false},record=null;
const ef=['heatingCOP','dhwCOP','coolingEER'],ids=['season-heatcop','season-watercop','season-cooleer'];
const labels=['spaceHeat','hotWater','cooling'];
const monthLabel=i=>new Intl.DateTimeFormat(lang,{month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2020,i-1,1)));
const n=id=>Number.isFinite($(id).valueAsNumber)?$(id).valueAsNumber:null;
function state(){
 return Seasonal.validate({schema:Seasonal.schema,year:n('season-year'),efficiency:Object.fromEntries(ef.map((k,i)=>[k,n(ids[i])])),months:Array.from({length:12},(_,i)=>({month:i+1,...Object.fromEntries(Seasonal.keys.map(k=>[k,n('season-'+(i+1)+'-'+k)]))})),evidence:{...evidence,source:$('season-source').value}},true);
}
function validateState(v){if(v!==undefined)Seasonal.validate(v,true);}
function restore(v){
 const p=v===undefined?Seasonal.blank():Seasonal.validate(v,true);
 $('season-year').value=p.year;ef.forEach((k,i)=>$(ids[i]).value=p.efficiency[k]??'');
 for(const m of p.months)for(const k of Seasonal.keys)$('season-'+m.month+'-'+k).value=m[k]??'';
 evidence={...p.evidence};$('season-source').value=evidence.source;render();
}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function card(key,value,unit){const d=el('div');d.className='metric';d.append(el('b',fmt(value)+' '+unit),el('span',t(key)));$('season-metrics').append(d);}
function localize(){for(let i=1;i<=12;i++){$('season-month-'+i).textContent=monthLabel(i);Seasonal.keys.forEach((k,j)=>$('season-'+i+'-'+k).setAttribute('aria-label',monthLabel(i)+' · '+t(labels[j])))}render();}
function render(){
 record=null;for(const id of ['season-metrics','season-graph','season-result'])$(id).replaceChildren();
 $('season-json').disabled=true;$('season-csv').disabled=true;
 $('season-origin').textContent=t({manual:'seasonManual',csv:'seasonImported',synthetic:'seasonSynthetic'}[evidence.origin])+(evidence.edited?' · '+t('seasonEdited'):'');
 $('season-note').textContent='';
 try{const p=state(),r=Seasonal.calculate(p),a=r.annual;
 for(const [key,value,unit] of [['seasonDelivered',a.spaceHeatingKWh+a.dhwKWh,'kWh'],['seasonCooling',a.coolingKWh,'kWh'],['seasonExtract',a.extractionKWh,'kWh'],['seasonReject',a.rejectionKWh,'kWh'],['seasonNet',a.netExtractionKWh,'kWh'],['seasonElectric',a.electricKWh,'kWh'],['seasonMean',a.averageNetExtractionKW,'kW']])card(key,value,unit);
 const max=Math.max(1,...r.months.flatMap(m=>[m.extractionKWh,m.rejectionKWh]));
 for(const m of r.months){const row=el('div'),left=el('div'),right=el('div'),b1=el('span'),b2=el('span');row.className='season-bar-row';left.className='season-bar-left';right.className='season-bar-right';b1.style.width=100*m.rejectionKWh/max+'%';b2.style.width=100*m.extractionKWh/max+'%';b1.title=fmt(m.rejectionKWh)+' kWh';b2.title=fmt(m.extractionKWh)+' kWh';left.append(b1);right.append(b2);row.append(el('span',monthLabel(m.month)),left,right);$('season-graph').append(row)}
 const table=el('table'),head=el('thead'),hr=el('tr');for(const k of ['seasonMonth','seasonLeft','seasonRight','seasonNetMonth','seasonAvg'])hr.append(el('th',t(k)+(k==='seasonLeft'||k==='seasonRight'?' (kWh)':'')));head.append(hr);table.append(head);const body=el('tbody');for(const m of r.months){const row=el('tr');for(const v of [monthLabel(m.month),fmt(m.rejectionKWh),fmt(m.extractionKWh),fmt(m.netExtractionKWh),fmt(m.averageNetExtractionKW,3)])row.append(el('td',v));body.append(row)}table.append(body);$('season-result').append(table);
 record={schema:'groundsurf.thermal.monthly-energy-result.v1',software:'0.6.0-preview',site:$('site').value,jurisdiction:$('jurisdiction').value,units:{energy:'kWh',power:'kW',efficiency:'W/W'},profile:p,assumptions:['constant effective COP/EER by service','active cooling rejects heat to ground','no heat recovery, separate pumps or auxiliary heating','calendar monthly means, not peak loads','energy balance only; no thermal response or compliance assessment'],result:r};
 $('season-json').disabled=false;$('season-csv').disabled=false;
 }catch{$('season-note').textContent=t('seasonInvalid')}
 if(root.FLSUI)root.FLSUI.refresh();
}
function init(){
 const body=$('season-inputs');
 for(let i=1;i<=12;i++){const tr=el('tr'),month=el('th');month.id='season-month-'+i;month.scope='row';tr.append(month);for(const k of Seasonal.keys){const td=el('td'),input=el('input');Object.assign(input,{id:'season-'+i+'-'+k,type:'number',min:'0',max:'1000000000',step:'any',placeholder:'—'});td.append(input);tr.append(td)}body.append(tr)}
 $('season-editor').addEventListener('input',e=>{if(e.target.type==='number'||e.target.id==='season-source'){evidence.edited=true;render()}});
 $('season-demo').addEventListener('click',()=>{if(confirm(t('seasonReplace')))restore(Seasonal.sample())});
 $('season-reset').addEventListener('click',()=>{if(confirm(t('seasonReplace')))restore(Seasonal.blank())});
 $('season-template').addEventListener('click',()=>download('groundsurf-monthly-template.csv',Seasonal.header+'\n'+Array.from({length:12},(_,i)=>(i+1)+',,,').join('\n')+'\n','text/csv'));
 $('season-import').addEventListener('change',async()=>{try{const f=$('season-import').files[0];if(!f||f.size>65536)throw Error();const months=Seasonal.parseCSV(await f.text());if(!confirm(t('seasonReplace')))return;
 const year=n('season-year'),efficiency=Object.fromEntries(ef.map((k,i)=>[k,n(ids[i])]));const next=Seasonal.validate({schema:Seasonal.schema,year,efficiency,months,evidence:{origin:'csv',source:f.name,edited:false}},true);restore(next);
 }catch{alert(t('seasonCSVError'))}finally{$('season-import').value='';$('season-import').dispatchEvent(new Event('season-import-complete'))}});
 $('season-json').addEventListener('click',()=>{if(record)download('groundsurf-monthly-energy.json',JSON.stringify(record,null,2),'application/json')});
 $('season-csv').addEventListener('click',()=>{if(record)download('groundsurf-monthly-results.csv',Seasonal.resultCSV(record.result),'text/csv')});
}
root.SeasonUI={state,validateState,restore,render,localize,init};
})(globalThis);
