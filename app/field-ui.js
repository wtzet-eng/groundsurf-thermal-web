'use strict';
(function(root){
let record=null,lastGround=null;
const keys=['rows','cols','spacing'];
function geometry(){return Object.fromEntries(keys.map(k=>[k,$('field-'+k).valueAsNumber]));}
function state(){const g=geometry();Borefield.geometry(g);return {geometry:g};}
function validateState(v){if(v!==undefined)Borefield.geometry(v.geometry);}
function restore(v){const g=v?.geometry||{rows:2,cols:2,spacing:6};Borefield.geometry(g);for(const k of keys)$('field-'+k).value=g[k];$('field-approve').checked=false;lastGround=null;}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function card(key,n,unit){const d=el('div');d.className='metric';d.append(el('b',fmt(n)+' '+unit),el('span',t(key)));$('field-metrics').append(d);}
function sn(tag,attrs,text){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text)e.textContent=text;return e;}
function plan(r){const svg=$('field-plan'),span=Math.max(1,...r.wells.flatMap(w=>[w.x,w.y])),scale=200/span;for(const w of r.wells){const x=35+w.x*scale,y=35+w.y*scale;const g=sn('g',{});g.append(sn('title',{},w.id+' · '+fmt(w.fluidMean)+' °C'),sn('circle',{cx:x,cy:y,r:8,fill:Math.abs(w.fluidMean-r.minFluidTemperature)<1e-8?'#d9b08b':'#91b6d3'}),sn('text',{x,y:y+19,'text-anchor':'middle',fill:'#ddd','font-size':11},w.id));svg.append(g)}}
function render(p,valid){
 const fingerprint=JSON.stringify([profileMode(),selected,p.inputs.depth,p.inputs.k,p.inputs.c,p.inputs.rb,p.inputs.t0,root.TRTUI?.evidence(),profileMode()?getA():null]);
 if(lastGround!==null&&fingerprint!==lastGround)$('field-approve').checked=false;lastGround=fingerprint;record=null;
 for(const id of ['field-metrics','field-plan','field-table'])$(id).replaceChildren();
 $('field-note').textContent='';$('field-json').disabled=true;$('field-csv').disabled=true;
 if(!valid||!$('field-approve').checked){$('field-note').textContent=t('fieldPending');return;}
 try{const g=geometry(),r=Borefield.calculate(p.inputs,g);
 for(const [key,value,unit] of [['fieldCount',r.count,''],['totalDrill',r.drillingLengthM,'m'],['totalActive',r.activeLengthM,'m'],['fieldMean',r.meanFluidTemperature,'°C'],['fieldMin',r.minFluidTemperature,'°C'],['fieldPenalty',r.maxInterference,'K'],['fieldBaseline',r.singleBoreholeSameTotalLoad,'°C'],['fieldIsolated',r.isolatedSameLoad,'°C']])card(key,value,unit);
 plan(r);const table=el('table'),head=el('thead'),hr=el('tr');for(const k of ['fieldBorehole','fieldX','fieldY','fieldTemp','fieldInterference'])hr.append(el('th',t(k)));head.append(hr);table.append(head);const body=el('tbody');for(const w of r.wells){const row=el('tr');for(const v of [w.id,fmt(w.x),fmt(w.y),fmt(w.fluidMean,3),fmt(w.interference,4)])row.append(el('td',v));body.append(row)}table.append(body);$('field-table').append(table);
 if(r.minFluidTemperature<0||r.singleBoreholeSameTotalLoad<0)$('field-note').textContent=t('fieldCold');
 record={schema:'groundsurf.thermal.borefield-result.v1',software:'0.6.0-preview',site:p.site,jurisdiction:p.jurisdiction,regulatoryStatus:'not-verified',geometry:g,inputs:p.inputs,units:{length:'m',conductivity:'W/(m K)',heatCapacity:'MJ/(m3 K)',temperature:'degC',power:'kW',energy:'kWh',interference:'K'},evidence:root.TRTUI?.evidence()||{origin:profileMode()?'user-approved-reference-homogenization':'user-entered-unverified',sharedGroundAssumption:true,reference:profileMode()?{dataset:filename,crs:data.crs,datum:data.datum,log:getLog(),assignments:getA()}:null},assumptions:['constant extraction','identical equal-length vertical boreholes','equal heat extraction per metre','homogeneous conductive ground','local unreferenced geometry','short-duration infinite line-source approximation','no compliance or sizing assessment'],result:r};
 $('field-json').disabled=false;$('field-csv').disabled=false;
 }catch{$('field-note').textContent=t('fieldInvalid')}
}
function init(){for(const k of keys)$('field-'+k).addEventListener('input',()=>root.render());$('field-approve').addEventListener('change',()=>root.render());
 $('field-json').addEventListener('click',()=>{if(record)download('groundsurf-borefield-screening.json',JSON.stringify(record,null,2),'application/json')});
 $('field-csv').addEventListener('click',()=>{if(record)download('groundsurf-borefield-screening.csv','borehole_id,local_x_m,local_y_m,mean_fluid_degC,neighbour_cooling_K\n'+record.result.wells.map(w=>[w.id,w.x,w.y,w.fluidMean,w.interference].join(',')).join('\n')+'\n','text/csv')});}
root.FieldUI={render,state,restore,validateState,init};
})(globalThis);
