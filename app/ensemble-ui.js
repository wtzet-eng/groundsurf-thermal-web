'use strict';
(function(root){
let ensemble=null,report=null,fingerprint=null,epoch=0,running=false,stop=false,initialized=false,progress='',error='';
function state(){return ensemble===null?null:Ensemble.validate(ensemble);}
function validateState(v){if(v!==undefined&&v!==null)Ensemble.validate(v);}
function restore(v){ensemble=v==null?null:Ensemble.validate(v);epoch++;stop=true;report=null;fingerprint=null;error='';$('ens-approve').checked=false;refresh();}
function plan(){if(!ensemble)throw Error('ensemble');return Ensemble.plan(FLSUI.scenario(),ensemble,{low:$('cmp-low').valueAsNumber,high:$('cmp-high').valueAsNumber});}
function sn(tag,attrs,txt){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;return e;}
function plot(annual){
 const svg=$('ens-chart'),w=640,h=220,p=42,lo=Math.min(...annual.map(a=>a.low.min)),hi=Math.max(...annual.map(a=>a.low.max)),range=Math.max(1,hi-lo);
 const x=i=>annual.length===1?w/2:p+i*(w-2*p)/(annual.length-1),y=v=>h-p-(v-lo)/range*(h-2*p);
 for(let i=0;i<5;i++){const v=lo+range*i/4,yy=y(v);svg.append(sn('line',{x1:p,x2:w-p,y1:yy,y2:yy,stroke:'#555'}),sn('text',{x:p-5,y:yy+4,'text-anchor':'end',fill:'#bbb','font-size':11},fmt(v,1)))}
 const points=k=>annual.map((a,i)=>[x(i),y(a.low[k])]);
 const band=[...points('p10'),...points('p90').reverse()].map(v=>v.join(',')).join(' ');
 if(annual.length>1)svg.append(sn('polygon',{points:band,fill:'#91b6d3','fill-opacity':'.25'}),sn('polyline',{points:points('p50').map(v=>v.join(',')).join(' '),fill:'none',stroke:'#c7d9e7','stroke-width':2}));
 else svg.append(sn('line',{x1:x(0),x2:x(0),y1:y(annual[0].low.p10),y2:y(annual[0].low.p90),stroke:'#91b6d3','stroke-width':8}));
 for(let i=0;i<annual.length;i++)svg.append(sn('circle',{cx:x(i),cy:y(annual[i].low.p50),r:3,fill:'#c7d9e7'}));
 for(const i of new Set([0,Math.floor((annual.length-1)/2),annual.length-1]))svg.append(sn('text',{x:x(i),y:h-15,'text-anchor':'middle',fill:'#bbb','font-size':11},annual[i].year));
 svg.setAttribute('aria-label',t('ensPlot'));
}
function draw(){
 const body=$('ens-members'),stats=$('ens-stats');body.replaceChildren();stats.replaceChildren();$('ens-chart').replaceChildren();$('ens-frequency').textContent='';$('ens-sensitivity').textContent='';
 let p;try{p=plan()}catch{return}
 for(const [i,m] of p.requests.entries()){
 const r=report?.outcomes[i],tr=el('tr');
 const vals=[String(i+1),String(m.seed),fmt(m.k,3),fmt(m.c,3),r?.status==='complete'?fmt(r.low,2):'—',r?.status==='complete'?fmt(r.high,2):'—',r?.status==='complete'?t(r.within?'comparePass':'compareFail'):t(r?.status==='failed'?'compareFailed':'compareNotRun')];
 for(const v of vals)tr.append(el('td',v));body.append(tr);
 }
 if(!report?.distribution)return;
 const d=report.distribution;plot(report.annual);
 for(const [name,v] of [['ensLow',d.low],['ensHigh',d.high]]){
 const row=el('tr');for(const x of [t(name),fmt(v.min,2),fmt(v.p10,2),fmt(v.p50,2),fmt(v.p90,2),fmt(v.max,2)])row.append(el('td',x));stats.append(row);
 }
 $('ens-frequency').textContent=t('ensFrequency')+': '+d.withinCount+' / '+d.count+' ('+fmt(100*d.withinFrequency,1)+'%)';
 $('ens-sensitivity').textContent=t('ensSensitivity')+': '+(report.sensitivity.conductivityVsLow===null?'—':fmt(report.sensitivity.conductivityVsLow,3));
}
function refresh(){
 if(!initialized)return;
 let p=null,key=null;try{p=plan();key=FLS.stable(p)}catch{}
 if(key!==fingerprint){if(fingerprint!==null||running||report){epoch++;stop=true;}fingerprint=key;report=null;$('ens-approve').checked=false;}
 if(!p)$('ens-approve').checked=false;
 const ready=!!p&&$('ens-approve').checked;
 if(!ready)report=null;
 $('ens-run').disabled=!ready||running||!FLSUI.hasSession()||FLSUI.isBusy()||CompareUI.isBusy()||!!root.RobustUI?.isBusy();
 $('ens-stop').disabled=!running||stop;$('ens-export').disabled=!ready||running||!report;$('ens-clear').disabled=!ensemble;
 $('ens-source').textContent=ensemble?[t(ensemble.synthetic?'ensSynthetic':'ensUnverified'),ensemble.origin.workspaceId,ensemble.frame.crs,ensemble.frame.verticalDatum,ensemble.borehole.id,ensemble.ensemble.members.length+' · '+ensemble.inputs.depth+' m',ensemble.source.method].join(' · '):t('ensNone');
 $('ens-note').textContent=error?t(error):running?t('ensRunning')+' '+progress:report?t(report.status==='complete'?'ensComplete':'ensPartial'):!ensemble?'':!p?t('ensInvalid'):!FLSUI.hasSession()?t('compareOffline'):!ready?t('ensReady'):'';
 draw();root.RobustUI?.refresh();
}
async function run(){
 if(root.RobustUI?.isBusy()||running||FLSUI.isBusy()||CompareUI.isBusy()||!FLSUI.hasSession()||!$('ens-approve').checked)return;
 let p;try{p=structuredClone(plan())}catch{return}
 const start=epoch;running=true;stop=false;report=null;error='';const entries=p.requests.map(v=>({id:v.id,status:'not-run'}));FLSUI.refresh();
 try{
 for(let i=0;i<p.requests.length;i++){
 if(stop||epoch!==start||!$('ens-approve').checked)break;
 const item=p.requests[i];progress=(i+1)+' / '+p.requests.length;refresh();
 try{const r=await FLSUI.execute(item.request);entries[i]={id:item.id,status:'complete',result:FLS.validateResult(r,item.request)};}
 catch{entries[i]={id:item.id,status:'failed'};}
 if(epoch!==start||!$('ens-approve').checked)break;
 report=Ensemble.report(p,entries);refresh();
 }
 }finally{if(epoch===start&&$('ens-approve').checked)report=Ensemble.report(p,entries);running=false;stop=false;progress='';FLSUI.refresh();$('ens-run').dispatchEvent(new Event('ensemble-complete'));}
}
function init(){
 initialized=true;
 $('ens-file').addEventListener('change',async()=>{try{const f=$('ens-file').files[0];if(!f||f.size>1048576)throw Error();const v=Ensemble.validate(JSON.parse(await f.text()));if(ensemble&&!confirm(t('replace')))return;restore(v);}catch{error='ensImportError';refresh()}finally{$('ens-file').value='';$('ens-file').dispatchEvent(new Event('ensemble-import-complete'))}});
 $('ens-clear').addEventListener('click',()=>restore(null));
 $('ens-approve').addEventListener('change',()=>{error='';if(!$('ens-approve').checked){epoch++;stop=true;report=null}refresh()});
 $('ens-run').addEventListener('click',run);$('ens-stop').addEventListener('click',()=>{stop=true;refresh()});
 $('ens-export').addEventListener('click',()=>{if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='groundsurf-ensemble-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 restore(null);
}
root.EnsembleUI={init,refresh,state,validateState,restore,isBusy:()=>running};
})(globalThis);
