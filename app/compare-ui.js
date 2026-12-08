'use strict';
(function(root){
let candidates=[],fingerprint=null,report=null,running=false,stop=false,epoch=0,progress='',initialized=false;
const keys=['rows','cols','spacing','depth','drilledDepth'];
const defaults=()=>[{rows:2,cols:2,spacing:6,depth:150,drilledDepth:155},{rows:1,cols:3,spacing:6,depth:150,drilledDepth:155}];
const defaultState=()=>({schema:'groundsurf.thermal.comparison-settings.v1',low:0,high:25,currency:'EUR',perM:60,perHole:0,candidates:defaults()});
function state(){return Compare.settings({schema:'groundsurf.thermal.comparison-settings.v1',low:$('cmp-low').valueAsNumber,high:$('cmp-high').valueAsNumber,currency:$('cmp-currency').value,perM:$('cmp-metre').valueAsNumber,perHole:$('cmp-hole').valueAsNumber,candidates});}
function validateState(v){if(v!==undefined)Compare.settings(v);}
function rows(){
 const body=$('cmp-candidates');body.replaceChildren();
 candidates.forEach((c,i)=>{
 const tr=el('tr');tr.append(el('th',String(i+1)));
 keys.forEach((k,j)=>{const td=el('td'),input=el('input');input.type='number';input.step=j<2?'1':'any';input.min=[1,1,2,30,30][j];input.max=[6,6,30,200,250][j];input.value=Number.isFinite(c[k])?c[k]:'';input.setAttribute('aria-label',String(i+1)+' · '+t(['rows','cols','spacing','compareDepth','compareDrilled'][j]));input.addEventListener('input',()=>{c[k]=input.valueAsNumber;refresh()});td.append(input);tr.append(td)});
 const td=el('td'),b=el('button',t('compareRemove'));b.type='button';b.dataset.remove='1';b.disabled=candidates.length<=1;b.addEventListener('click',()=>{if(candidates.length>1){candidates.splice(i,1);rows();refresh()}});td.append(b);tr.append(td);body.append(tr);
 });
}
function restore(v){const s=Compare.settings(v||defaultState());candidates=s.candidates.map(c=>({...c}));$('cmp-low').value=s.low;$('cmp-high').value=s.high;$('cmp-currency').value=s.currency;$('cmp-metre').value=s.perM;$('cmp-hole').value=s.perHole;epoch++;stop=true;report=null;fingerprint=null;$('cmp-approve').checked=false;rows();refresh();}
function plan(){return Compare.plan(FLSUI.scenario(),state());}
function draw(){
 const body=$('cmp-results');body.replaceChildren();$('cmp-ranking').textContent='';
 if(!report)return;
 for(const r of report.outcomes){
 const tr=el('tr');const s=report.plan.settings;const c=s.candidates[Number(r.id)-1];
 const v=r.status==='complete'?[r.id,c.rows+' × '+c.cols,fmt(c.depth),fmt(c.spacing),fmt(r.drilledM),fmt(r.low,2),fmt(r.high,2),fmt(r.cost,2)+' '+s.currency,t(r.within?'comparePass':'compareFail')]:[r.id,c.rows+' × '+c.cols,fmt(c.depth),fmt(c.spacing),'—','—','—','—',t(r.status==='failed'?'compareFailed':'compareNotRun')];
 for(const x of v)tr.append(el('td',x));body.append(tr);
 }
 const message=report.status!=='complete'?t('comparePartial'):report.lowestCostAmongTested===null?t('compareNone'):t('compareBest')+': '+report.lowestCostAmongTested+' · '+t('compareShortest')+': '+report.lowestDrillingAmongTested;
 $('cmp-ranking').textContent=message;
}
function refresh(){
 if(!initialized)return;
 let p=null,key=null;try{p=plan();key=FLS.stable(p)}catch{}
 if(key!==fingerprint){if(fingerprint!==null||report||running){epoch++;stop=true;progress='';}report=null;$('cmp-approve').checked=false;fingerprint=key;}
 if(!p)$('cmp-approve').checked=false;
 const ready=!!p&&$('cmp-approve').checked;
 if(!ready)report=null;
 $('cmp-run').disabled=!ready||running||!FLSUI.hasSession()||FLSUI.isBusy()||!!root.EnsembleUI?.isBusy()||!!root.RobustUI?.isBusy();
 $('cmp-stop').disabled=!running||stop;
 $('cmp-export').disabled=!report||running||!ready;$('cmp-csv').disabled=$('cmp-export').disabled;
 $('cmp-add').disabled=candidates.length>=4;
 for(const b of $('cmp-candidates').querySelectorAll('[data-remove]'))b.textContent=t('compareRemove');
 $('cmp-note').textContent=running?t('compareRunning')+' '+progress:!p?t('compareInvalid'):!FLSUI.hasSession()?t('compareOffline'):!ready?t('comparePending'):'';
 draw();root.RobustUI?.refresh();
}
async function run(){
 if(root.RobustUI?.isBusy()||root.EnsembleUI?.isBusy()||running||FLSUI.isBusy()||!FLSUI.hasSession()||!$('cmp-approve').checked)return;
 let p;try{p=structuredClone(plan())}catch{return}
 const start=epoch;running=true;stop=false;report=null;const entries=p.requests.map(v=>({id:v.id,status:'not-run'}));
 FLSUI.refresh();
 try{
 for(let i=0;i<p.requests.length;i++){
 if(stop||epoch!==start||!$('cmp-approve').checked)break;
 const item=p.requests[i];progress=(i+1)+' / '+p.requests.length;refresh();
 try{const r=await FLSUI.execute(item.request);entries[i]={id:item.id,status:'complete',result:FLS.validateResult(r,item.request)};}
 catch{entries[i]={id:item.id,status:'failed'};}
 if(epoch!==start||!$('cmp-approve').checked)break;
 report=Compare.report(p,entries);refresh();
 }
 }finally{if(epoch===start&&$('cmp-approve').checked)report=Compare.report(p,entries);running=false;stop=false;progress='';FLSUI.refresh();$('cmp-run').dispatchEvent(new Event('comparison-complete'));}
}
function init(){
 initialized=true;
 for(const id of ['cmp-low','cmp-high','cmp-currency','cmp-metre','cmp-hole'])$(id).addEventListener('input',()=>{refresh();root.EnsembleUI?.refresh()});
 $('cmp-approve').addEventListener('change',()=>{if(!$('cmp-approve').checked){epoch++;stop=true;report=null}refresh()});
 $('cmp-add').addEventListener('click',()=>{if(candidates.length>=4)return;let p,g;try{p=project().inputs;g=FieldUI.state().geometry}catch{return}candidates.push({...g,depth:p.depth,drilledDepth:p.drilledDepth});rows();refresh()});
 $('cmp-run').addEventListener('click',run);
 $('cmp-stop').addEventListener('click',()=>{stop=true;refresh()});
 $('cmp-export').addEventListener('click',()=>{if(!report)return;const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='groundsurf-borefield-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 $('cmp-csv').addEventListener('click',()=>{if(!report)return;const url=URL.createObjectURL(new Blob([Compare.csv(report)],{type:'text/csv'})),a=el('a');a.href=url;a.download='groundsurf-borefield-comparison.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 restore();
}
root.CompareUI={init,refresh,state,validateState,restore,isBusy:()=>running};
})(globalThis);
