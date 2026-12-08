'use strict';
(function(root){
let fingerprint=null,result=null,initialized=false,invalidated=false,session=null,busy=false;
const modes=['heating','cooling'],peakFields=['month','hours','groundKW'];
function peakSettings(){return modes.map(mode=>({mode,enabled:$('peak-'+mode+'-enabled').checked,...Object.fromEntries(peakFields.map(k=>[k,$('peak-'+mode+'-'+k).valueAsNumber]))}));}
function validatePeakSettings(v){if(v===undefined)return;if(!Array.isArray(v)||v.length!==2)throw Error('peak settings');for(let i=0;i<2;i++){const p=v[i];if(p.mode!==modes[i]||typeof p.enabled!=='boolean'||!Number.isInteger(p.month)||p.month<1||p.month>12||!Number.isInteger(p.hours)||p.hours<1||p.hours>168||!Number.isFinite(p.groundKW)||p.groundKW<.01||p.groundKW>1000)throw Error('peak settings');}}
function restorePeaks(v){const defaults=[{mode:'heating',enabled:false,month:1,hours:48,groundKW:12},{mode:'cooling',enabled:false,month:7,hours:24,groundKW:10}];for(const p of v||defaults){$('peak-'+p.mode+'-enabled').checked=p.enabled;for(const k of peakFields)$('peak-'+p.mode+'-'+k).value=p[k];}}
function download(name,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function connect(){if(location.protocol!=='http:'||location.hostname!=='127.0.0.1')return;try{const r=await fetch('/api/session',{cache:'no-store'});if(!r.ok)return;const x=await r.json();if(typeof x.token==='string'&&x.engine==='pygfunction 2.3.1')session=x;}catch{}refresh();}
async function execute(p){if(!session)throw Error('engine unavailable');const response=await fetch('/api/simulate',{method:'POST',headers:{'Content-Type':'application/json','X-GroundSurf-Token':session.token},body:JSON.stringify(p)});if(!response.ok)throw Error('engine response');return response.json();}
async function runLocal(){if(root.RobustUI?.isBusy()||root.EnsembleUI?.isBusy()||root.CompareUI?.isBusy()||busy||!session||!$('fls-approve').checked)return;let p;try{p=scenario()}catch{return}const key=FLS.stable(p);busy=true;result=null;refresh();let failed=false;try{const v=await execute(p);if($('fls-approve').checked&&FLS.stable(scenario())===key)result=FLS.validateResult(v,p);}catch{failed=true;}finally{busy=false;refresh();if(failed)$('local-note').textContent=t('localError');$('fls-local').dispatchEvent(new Event('fls-local-complete'));}}

function settings(){return {years:$('fls-years').valueAsNumber,burialDepthM:$('fls-burial').valueAsNumber,peaks:peakSettings(),layout:root.LayoutUI.state(),spatialDetails:$('spatial-enabled').checked};}
function validateState(v){if(v===undefined)return;if(!v||!Number.isInteger(v.years)||v.years<1||v.years>50||!Number.isFinite(v.burialDepthM)||v.burialDepthM<0||v.burialDepthM>20)throw Error('simulation settings');validatePeakSettings(v.peaks);root.LayoutUI.validateState(v.layout);if(v.spatialDetails!==undefined&&typeof v.spatialDetails!=='boolean')throw Error('spatial setting');}
function state(){const v=settings();validateState(v);return v;}
function restore(v){const x=v||{years:25,burialDepthM:2};validateState(x);$('fls-years').value=x.years;$('fls-burial').value=x.burialDepthM;restorePeaks(x.peaks);root.LayoutUI.restore(x.layout);$('spatial-enabled').checked=x.spatialDetails===true;fingerprint=null;result=null;invalidated=false;$('fls-approve').checked=false;refresh();}
function scenario(){
 const p=project(),g=p.inputs,setting=settings();
 let evidence=root.TRTUI?.evidence()||{origin:'user-entered-unverified',sharedGroundAssumption:true,reference:null};
 if(profileMode()){
 if(!approved)throw Error('profile');
 const v=Geology.effective(getLog(),getA(),g.depth);g.k=v.k;g.c=v.c;
 evidence={origin:'user-approved-reference-homogenization',sharedGroundAssumption:true,reference:{dataset:filename,crs:data.crs,datum:data.datum,log:getLog(),assignments:getA()}};
 }
 return FLS.request({schema:'groundsurf.thermal.fls-request.v1',site:p.site,jurisdiction:p.jurisdiction,approved:true,years:setting.years,ground:{...g,burialDepthM:setting.burialDepthM},geometry:root.LayoutUI.geometry(),spatialDetails:setting.spatialDetails,profile:SeasonUI.state(),evidence,spatialContext:root.SiteLinkUI?.state(),peaks:setting.peaks.filter(p=>p.enabled).map(({enabled,...p})=>p)});
}
function card(k,v){const d=el('div');d.className='metric';d.append(el('b',fmt(v)+' °C'),el('span',t(k)));$('fls-metrics').append(d);}
function sn(tag,attrs,txt){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;return e;}
function plot(r){
 const svg=$('fls-chart'),w=640,h=210,p=42,lo=Math.min(...r.annual.map(a=>a.minMonthlyEndFluidC)),hi=Math.max(...r.annual.map(a=>a.maxMonthlyEndFluidC)),range=Math.max(1,hi-lo),y=v=>h-p-(v-lo)/range*(h-2*p),x=i=>p+(i/Math.max(1,r.annual.length-1))*(w-2*p);
 for(let i=0;i<5;i++){const v=lo+range*i/4,yy=y(v);svg.append(sn('line',{x1:p,x2:w-p,y1:yy,y2:yy,stroke:'#555'}),sn('text',{x:p-5,y:yy+4,'text-anchor':'end',fill:'#bbb','font-size':11},fmt(v,1)))}
 const pts=k=>r.annual.map((a,i)=>x(i)+','+y(a[k])).join(' ');
 for(const [k,c] of [['minMonthlyEndFluidC','#91b6d3'],['maxMonthlyEndFluidC','#d9b08b']]){svg.append(sn('polyline',{points:pts(k),fill:'none',stroke:c,'stroke-width':2}));for(let i=0;i<r.annual.length;i++)svg.append(sn('circle',{cx:x(i),cy:y(r.annual[i][k]),r:2,fill:c}));}
 for(const i of new Set([0,Math.floor((r.annual.length-1)/2),r.annual.length-1]))svg.append(sn('text',{x:x(i),y:h-15,'text-anchor':'middle',fill:'#bbb','font-size':11},r.annual[i].year));
 const table=el('table'),head=el('thead'),hr=el('tr');for(const k of ['seasonYear','flsLower','flsUpper','seasonNetMonth'])hr.append(el('th',t(k)));head.append(hr);table.append(head);const body=el('tbody');for(const a of r.annual){const row=el('tr');for(const v of [a.year,fmt(a.minMonthlyEndFluidC),fmt(a.maxMonthlyEndFluidC),fmt(a.netExtractionKWh)])row.append(el('td',v));body.append(row)}table.append(body);$('fls-table').append(table);
}
function refresh(){
 if(!initialized)return;
 root.LayoutUI.refresh();
 const enabled=$('spatial-enabled').checked;let allowed=false;try{const f=root.LayoutUI.geometry();allowed=f.kind==='explicit'&&f.boreholes.length<=12&&$('fls-years').valueAsNumber<=25;}catch{}$('spatial-warning').textContent=enabled&&!allowed?t('spatialLimit'):'';
 let p=null,key=null;try{p=scenario();key=FLS.stable(p)}catch{}
 if(key!==fingerprint){if(result||$('fls-approve').checked)invalidated=true;$('fls-approve').checked=false;result=null;}
 fingerprint=key;
 if(!p)$('fls-approve').checked=false;
 const ready=!!p&&$('fls-approve').checked;
 if(!ready)result=null;
 $('fls-request').disabled=!ready;$('fls-import').disabled=!ready||busy;$('fls-local').disabled=!ready||!session||busy||!!root.CompareUI?.isBusy()||!!root.EnsembleUI?.isBusy()||!!root.RobustUI?.isBusy();
 $('fls-save-result').disabled=!result||!ready;
 $('local-note').textContent=busy?t('localBusy'):session?'':t('localOffline');
 $('fls-plot-title').textContent=t(p?.peaks?.length?'peakRange':'flsPlot');
 $('fls-limit').textContent=t(p?.geometry?.kind==='explicit'?'layoutFLS':p?.peaks?.length?'peakLimit':'flsLimit');
 for(const id of ['fls-metrics','fls-chart','fls-table'])$(id).replaceChildren();
 $('fls-cache').textContent='';
 $('fls-note').textContent=invalidated?t('flsStale'):ready?t('flsReady'):t('flsPending');
 if(result&&ready){const cache=result.engine?.responseCache?.status,labels={hit:'diagHit',miss:'diagMiss',disabled:'diagDisabled',bypass:'diagBypass'};$('fls-cache').textContent=t('diagCache')+': '+t(labels[cache]||'diagUnknown');const s=result.summary;card('flsMin',s.minMonthlyEndFluidC);card('flsMax',s.maxMonthlyEndFluidC);card('flsFinal',s.finalMonthlyEndFluidC);plot(result);$('fls-note').textContent=t(result.status==='peak-screening-only'?'peakStatus':'flsStatus')+(s.minMonthlyEndFluidC<0?' · '+t('flsCold'):'');}
 root.SpatialUI.render(ready?result:null);
 if(root.CompareUI)root.CompareUI.refresh();
 if(root.EnsembleUI)root.EnsembleUI.refresh();
 if(root.RobustUI)root.RobustUI.refresh();
}
function init(){
 initialized=true;for(const mode of modes){for(const k of ['enabled',...peakFields])$('peak-'+mode+'-'+k).addEventListener('input',refresh);} $('fls-local').addEventListener('click',runLocal);$('fls-save-result').addEventListener('click',()=>{if(result)download('groundsurf-simulation-result.json',result)});connect();
 for(const id of ['fls-years','fls-burial','spatial-enabled'])$(id).addEventListener('input',refresh);
 $('fls-approve').addEventListener('change',()=>{invalidated=false;refresh()});
 $('fls-request').addEventListener('click',()=>{if(!$('fls-approve').checked)return;try{const p=scenario(),blob=new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='groundsurf-simulation-request.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch{refresh()}});
 $('fls-import').addEventListener('change',async()=>{try{const f=$('fls-import').files[0];if(!f||f.size>2e6||!$('fls-approve').checked)throw Error();const v=JSON.parse(await f.text());if(!$('fls-approve').checked)throw Error();result=FLS.validateResult(v,scenario());refresh();}catch{result=null;refresh();$('fls-note').textContent=t('flsInvalid')}finally{$('fls-import').value='';$('fls-import').dispatchEvent(new Event('fls-import-complete'))}});
}
root.FLSUI={init,refresh,state,validateState,restore,scenario,execute,hasSession:()=>!!session,isBusy:()=>busy};
})(globalThis);
