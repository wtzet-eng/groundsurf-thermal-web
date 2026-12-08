'use strict';
(function(root){
let raw='',origin='field-import-unverified',result=null,link=null,last=null,initialized=false,invalidated=false;
const keys=['depth','radius','capacity','t0','start','end'];
const defaults={depth:150,radius:.075,capacity:2.4,t0:12,start:24,end:96};
function params(){return {source:$('trt-source').value,origin,...Object.fromEntries(keys.map(k=>[k,$('trt-'+k).valueAsNumber]))};}
function context(){const p=project();return FLS.stable({site:p.site,jurisdiction:p.jurisdiction,...Object.fromEntries(['depth','radius','k','c','rb','t0'].map(k=>[k,p.inputs[k]]))});}
function matches(r){const p=project().inputs;return !profileMode()&&p.depth===r.settings.depth&&p.radius===r.settings.radius;}
function valuesMatch(r){const p=project().inputs;return matches(r)&&p.k===r.fit.k&&p.rb===r.fit.rb&&p.c===r.settings.capacity&&p.t0===r.settings.t0;}
function evidence(){
 if(!initialized||!link||!result?.eligible||!valuesMatch(result)||link!==context())return null;
 const {points,...fit}=result.fit;
 return {origin:'trt-derived-effective-properties',sharedGroundAssumption:true,reference:{schema:result.schema,method:result.method,source:result.settings.source,sourceOrigin:result.settings.origin,settings:result.settings,fit,quality:result.quality,windows:result.windows,reference:result.reference,heatCapacityOrigin:'supplied',initialTemperatureOrigin:'supplied-independent',conductivityOrigin:'test-interpreted',resistanceOrigin:'conditional-test-interpreted'}};
}
function draft(p){
 if(typeof p.source!=='string'||p.source.length>500||!['synthetic','field-import-unverified'].includes(p.origin))throw Error('TRT draft');
 const limits={depth:[30,200],radius:[.04,.2],capacity:[.5,5],t0:[-5,35],start:[1,312],end:[25,336]};
 return {source:p.source,origin:p.origin,...Object.fromEntries(keys.map(k=>{const v=p[k];if(v===null||Number.isNaN(v))return [k,null];if(typeof v!=='number'||!Number.isFinite(v)||v<limits[k][0]||v>limits[k][1])throw Error('TRT draft');return [k,v]}))};
}
function state(){return raw?{schema:'groundsurf.thermal.trt-state.v1',raw,params:draft(params()),link:evidence()?link:null}:null;}
function validateState(v){if(v==null)return;if(v.schema!=='groundsurf.thermal.trt-state.v1'||!(v.link===null||typeof v.link==='string'&&v.link.length<=2000))throw Error('TRT state');TRT.parse(v.raw);draft(v.params);}
function restore(v){validateState(v);raw=v?.raw||'';origin=v?.params.origin||'field-import-unverified';$('trt-source').value=v?.params.source||'';for(const k of keys)$('trt-'+k).value=v?v.params[k]??'':defaults[k];link=null;last=null;result=null;invalidated=!!v?.link;$('trt-approve').checked=false;refresh();if(v?.link&&result?.eligible&&valuesMatch(result)&&v.link===context()){link=v.link;invalidated=false;refresh();}}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function sn(tag,attrs,txt){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;return e;}
function plot(id,series,end){
 const svg=$(id),w=640,h=190,p=43;const vals=series.flatMap(s=>s.points.map(v=>v[1])),lo=Math.min(...vals),hi=Math.max(...vals),range=Math.max(.1,hi-lo),x=v=>p+v/end*(w-2*p),y=v=>h-p-(v-lo)/range*(h-2*p);
 svg.replaceChildren();
 for(let i=0;i<5;i++){const v=lo+range*i/4,yy=y(v);svg.append(sn('line',{x1:p,x2:w-p,y1:yy,y2:yy,stroke:'#555'}),sn('text',{x:p-5,y:yy+4,'text-anchor':'end',fill:'#bbb','font-size':11},fmt(v,2)));const hour=end*i/4;svg.append(sn('text',{x:x(hour),y:h-12,'text-anchor':'middle',fill:'#bbb','font-size':11},fmt(hour,1)));}
 for(const s of series){const stride=Math.max(1,Math.ceil(s.points.length/500)),pts=s.points.filter((_,i)=>i%stride===0||i===s.points.length-1).map(v=>x(v[0])+','+y(v[1])).join(' ');svg.append(sn('polyline',{points:pts,fill:'none',stroke:s.color,'stroke-width':s.fit?2.5:1.2,'stroke-dasharray':s.fit?'5 3':'none'}));}
}
function draw(){
 const metrics=$('trt-metrics'),windows=$('trt-windows');metrics.replaceChildren();windows.replaceChildren();
 $('trt-temp-chart').replaceChildren();$('trt-power-chart').replaceChildren();
 $('trt-meta').textContent=raw?t(origin==='synthetic'?'trtSynthetic':'trtField'):'';
 $('trt-note').textContent=!raw?t('trtPending'):!result?t('trtInvalid'):t(result.eligible?'trtReview':'trtBlocked')+(!matches(result)?' · '+t('trtMatch'):'');
 $('trt-link').textContent=evidence()?t('trtLinked'):invalidated?t('trtUnlinked'):'';
 $('trt-apply').disabled=!result?.eligible||!matches(result)||!$('trt-approve').checked;
 $('trt-detach').disabled=!link;$('trt-export').disabled=!result;
 if(raw){
 const rows=TRT.parse(raw),end=rows.at(-1).hour;
 const series=[{color:'#d9b08b',points:rows.map(r=>[r.hour,r.inlet])},{color:'#91b6d3',points:rows.map(r=>[r.hour,r.outlet])}];
 if(result)series.push({color:'#ddd',fit:true,points:result.fit.points.map(r=>[r.hour,r.predicted])});
 plot('trt-temp-chart',series,end);plot('trt-power-chart',[{color:'#91b6d3',points:rows.map(r=>[r.hour,r.power])}],end);
 }
 if(!result)return;
 const f=result.fit,q=result.quality;
 for(const [key,value,unit] of [['trtK',f.k,'W/m·K'],['trtRb',f.rb,'m·K/W'],['trtR2',f.r2,''],['trtRMSE',f.rmse,'K'],['trtPower',q.meanPowerKW,'kW'],['trtVariation',q.maxPowerDeviation*100,'%'],['trtDomain',f.fo,'']]){const d=el('div');d.className='metric';d.append(el('b',fmt(value,3)+' '+unit),el('span',t(key)));metrics.append(d);}
 for(const w of result.windows){const tr=el('tr');for(const v of [fmt(w.start)+'–'+fmt(w.end),fmt(w.k,3),fmt(w.rb,3),fmt(w.r2,4),t(w.valid?'trtReview':'trtBlocked')])tr.append(el('td',v));windows.append(tr);}
}
function refresh(){
 if(!initialized)return;
 const key=raw?JSON.stringify(params()):null;
 if(key!==last){if(link)invalidated=true;link=null;$('trt-approve').checked=false;last=key;result=null;if(raw)try{result=TRT.analyze(raw,params())}catch{}}
 if(link&&!evidence()){link=null;invalidated=true;$('trt-approve').checked=false;}
 if(result&&!matches(result))$('trt-approve').checked=false;
 draw();
}
function load(text,source,isSynthetic){
 const rows=TRT.parse(text);raw=text;origin=isSynthetic?'synthetic':'field-import-unverified';$('trt-source').value=source;
 // Imported test parameters are intentionally blank rather than inferred from the current model.
 for(const k of keys)$('trt-'+k).value=isSynthetic?defaults[k]:(k==='start'?24:k==='end'?rows.at(-1).hour:'');
 if(link)invalidated=true;link=null;last=null;refresh();render();
}
function init(){
 initialized=true;restore(null);
 $('trt-file').addEventListener('change',async()=>{try{const f=$('trt-file').files[0];if(!f||f.size>1000000)throw Error();const txt=await f.text();TRT.parse(txt);if(raw&&!confirm(t('replace')))return;load(txt,f.name,false)}catch{alert(t('trtInvalid'))}finally{$('trt-file').value='';$('trt-file').dispatchEvent(new Event('trt-import-complete'))}});
 $('trt-example').addEventListener('click',()=>{if(!raw||confirm(t('replace')))load(TRT.example(),'Synthetic ILS test; not field measurements',true)});
 $('trt-template').addEventListener('click',()=>download('groundsurf-trt-template.csv',TRT.header+'\n','text/csv'));
 $('trt-clear').addEventListener('click',()=>{if(!raw||confirm(t('replace'))){const was=!!link;restore(null);invalidated=was;render()}});
 for(const id of ['source',...keys])$('trt-'+id).addEventListener('input',()=>{refresh();render()});
 $('trt-approve').addEventListener('change',draw);
 $('trt-apply').addEventListener('click',()=>{if(!result?.eligible||!matches(result)||!$('trt-approve').checked)return;
 const r=result;for(const [k,v] of Object.entries({k:r.fit.k,c:r.settings.capacity,rb:r.fit.rb,t0:r.settings.t0}))$(k).value=v;
 manual.k=$('k').value;manual.c=$('c').value;link=context();invalidated=false;$('trt-approve').checked=false;render();
 });
 $('trt-detach').addEventListener('click',()=>{link=null;invalidated=true;render()});
 $('trt-export').addEventListener('click',()=>{if(result)download('groundsurf-trt-analysis.json',JSON.stringify({...result,rawCSV:raw,linked:evidence()},null,2),'application/json')});
}
root.TRTUI={init,refresh,state,validateState,restore,evidence};
})(globalThis);
