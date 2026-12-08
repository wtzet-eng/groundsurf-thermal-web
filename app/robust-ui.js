'use strict';
(function(root){
let fingerprint=null,epoch=0,running=false,stop=false,report=null,progress='',initialized=false;
function state(){return Robust.settings({schema:'groundsurf.thermal.robust-settings.v1',requiredPercent:$('rob-required').valueAsNumber});}
function validateState(v){if(v!==undefined)Robust.settings(v);}
function restore(v){$('rob-required').value=(v===undefined?{requiredPercent:100}:Robust.settings(v)).requiredPercent;epoch++;stop=true;report=null;fingerprint=null;$('rob-approve').checked=false;refresh();}
function plan(){return Robust.plan(FLSUI.scenario(),EnsembleUI.state(),CompareUI.state(),state());}
function otherBusy(){return FLSUI.isBusy()||CompareUI.isBusy()||EnsembleUI.isBusy();}
function draw(){
 const body=$('rob-results'),conv=$('rob-convergence');body.replaceChildren();conv.replaceChildren();$('rob-ranking').textContent='';$('rob-cache').textContent='';$('diag-pairs').replaceChildren();$('diag-review').replaceChildren();
 if(!report)return;
 const labels={hit:'diagHit',miss:'diagMiss',disabled:'diagDisabled',bypass:'diagBypass',unknown:'diagUnknown'};
 $('rob-cache').textContent=t('diagCache')+': '+Object.entries(report.cacheCounts).map(([k,v])=>t(labels[k])+' '+v).join(' · ');
 if(report.diagnostics){
 const add=(id,vals)=>{const tr=el('tr');for(const v of vals)tr.append(el('td',v));$(id).append(tr)};
 const range=(v,scale=1,suffix='')=>v?fmt(v.min*scale,2)+'–'+fmt(v.max*scale,2)+suffix:'—';
 for(const p of report.diagnostics.pairs)add('diag-pairs',[p.a+' → '+p.b,fmt(p.deltaLow.p50,2),p.bothWithin,p.onlyA,p.onlyB,p.neither]);
 for(const d of report.diagnostics.designs)add('diag-review',[d.id,range(d.leaveOneOut?.frequency,100,'%'),range(d.leaveOneOut?.p50Low),fmt(d.review.closestOrWorst.margin,2),range(d.review.failingConductivity)]);
 }
 for(const o of report.outcomes){
 const row=el('tr'),d=o.distribution;
 const vals=[o.id,fmt(o.drilledM),fmt(o.cost,2)+' '+report.plan.comparison.currency,o.completed+'/'+o.total,d?d.withinCount+'/'+d.count+' ('+fmt(100*d.withinFrequency,1)+'%)':'—',d?fmt(d.low.p10,2):'—',d?fmt(d.low.p50,2):'—',d?fmt(d.low.p90,2):'—',d?t(o.eligible?'robEligible':'robIneligible'):t('comparePartial')];
 for(const v of vals)row.append(el('td',v));body.append(row);
 for(const c of o.convergence||[]){const r=el('tr');for(const v of [o.id,c.members,fmt(c.p50,2),fmt(100*c.withinFrequency,1)+'%'])r.append(el('td',v));conv.append(r);}
 }
 $('rob-ranking').textContent=report.status!=='complete'?t('comparePartial'):(report.lowestCostAmongEligible===null?t('robNone'):t('robBest')+': '+report.lowestCostAmongEligible)+' · '+t('robFrontier')+': '+report.costFrequencyFrontier.join(', ');
}
function refresh(){
 if(!initialized)return;
 let p=null,key=null;try{p=plan();key=FLS.stable(p)}catch{}
 if(key!==fingerprint){epoch++;stop=true;report=null;$('rob-approve').checked=false;fingerprint=key;}
 if(!p)$('rob-approve').checked=false;
 const ready=!!p&&$('rob-approve').checked;
 if(!ready)report=null;
 $('rob-run').disabled=!ready||running||otherBusy()||!FLSUI.hasSession();
 $('rob-stop').disabled=!running||stop;
 $('rob-export').disabled=!ready||running||!report;$('rob-csv').disabled=$('rob-export').disabled;
 $('rob-note').textContent=running?t('robProgress')+' '+progress:!p||!ready?t('robPending'):!FLSUI.hasSession()?t('compareOffline'):p.jobs.length+' × '+p.jobs[0].request.years+' '+t('flsYears');
 draw();
}
async function run(){
 if(running||otherBusy()||!FLSUI.hasSession()||!$('rob-approve').checked)return;
 let p;try{p=structuredClone(plan())}catch{return}
 const start=epoch;running=true;stop=false;report=null;const entries=p.jobs.map(j=>({id:j.id,status:'not-run'}));FLSUI.refresh();
 try{
 for(let i=0;i<p.jobs.length;i++){
 if(stop||epoch!==start||!$('rob-approve').checked)break;
 const j=p.jobs[i];progress=(i+1)+' / '+p.jobs.length;refresh();
 try{const r=await FLSUI.execute(j.request);entries[i]={id:j.id,status:'complete',result:FLS.validateResult(r,j.request)};}catch{entries[i]={id:j.id,status:'failed'};}
 if(epoch!==start||!$('rob-approve').checked)break;
 // Recompute aggregate only at a design boundary, rather than after every solver call.
 if((i+1)%p.ensemble.ensemble.members.length===0){report=Robust.report(p,entries);refresh();}
 }
 }finally{if(epoch===start&&$('rob-approve').checked)report=Robust.report(p,entries);running=false;stop=false;progress='';FLSUI.refresh();$('rob-run').dispatchEvent(new Event('robust-complete'));}
}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function init(){
 initialized=true;$('rob-required').addEventListener('input',refresh);
 $('rob-approve').addEventListener('change',()=>{if(!$('rob-approve').checked){epoch++;stop=true;report=null}refresh()});
 $('rob-run').addEventListener('click',run);$('rob-stop').addEventListener('click',()=>{stop=true;refresh()});
 $('rob-export').addEventListener('click',()=>{if(report)download('groundsurf-robust-comparison.json',JSON.stringify(report,null,2),'application/json')});
 $('rob-csv').addEventListener('click',()=>{if(report)download('groundsurf-robust-comparison.csv',Robust.csv(report),'text/csv')});restore();
}
root.RobustUI={init,refresh,state,validateState,restore,isBusy:()=>running};
})(globalThis);
