'use strict';
(function(root){
const F=typeof module!=='undefined'?require('./fls'):root.FLS;
const E=typeof module!=='undefined'?require('./ensemble'):root.Ensemble;
const C=typeof module!=='undefined'?require('./compare'):root.Compare;
const D=typeof module!=='undefined'?require('./diagnostics'):root.Diagnostics;
function settings(p){
 if(!p||p.schema!=='groundsurf.thermal.robust-settings.v1'||!Number.isInteger(p.requiredPercent)||p.requiredPercent<0||p.requiredPercent>100)throw Error('robust criterion');
 return {schema:p.schema,requiredPercent:p.requiredPercent};
}
function plan(base,raw,comparison,criterion){
 const c=C.plan(base,comparison),e=E.validate(raw),s=settings(criterion);
 if(c.requests.length<2)throw Error('at least two alternatives');
 const designs=c.requests.map(d=>({id:d.id,plan:E.plan(d.request,e,c.settings)}));
 const jobs=designs.flatMap(d=>d.plan.requests.map(m=>({id:d.id+'/'+m.id,designId:d.id,memberId:m.id,request:m.request})));
 return {schema:'groundsurf.thermal.robust-plan.v1',settings:s,comparison:c.settings,ensemble:e,designs,jobs};
}
function prefix(outcomes){
 const rows=[];
 for(let n=2;n<=outcomes.length;n++){
 const a=outcomes.slice(0,n),v=a.map(x=>x.low),count=a.filter(x=>x.within).length;
 rows.push({members:n,withinCount:count,withinFrequency:count/n,p10: E.quantile(v,.1),p50:E.quantile(v,.5),p90:E.quantile(v,.9)});
 }return rows;
}
function report(p,entries){
 if(!Array.isArray(entries)||entries.length!==p.jobs.length)throw Error('job count');
 const byId=new Map();
 p.jobs.forEach((j,i)=>{const r=entries[i];if(!r||r.id!==j.id||!['complete','failed','not-run'].includes(r.status))throw Error('job order/status');byId.set(j.id,r);});
 const outcomes=p.designs.map(d=>{
 const c=p.comparison.candidates[Number(d.id)-1],count=c.rows*c.cols,drilledM=count*c.drilledDepth,cost=drilledM*p.comparison.perM+count*p.comparison.perHole;
 const results=d.plan.requests.map(m=>{const r=byId.get(d.id+'/'+m.id);return {id:m.id,status:r.status,...(r.status==='complete'?{result:r.result}:{})};});
 const r=E.report(d.plan,results),v=r.distribution;
 return {id:d.id,count,drilledM,cost,status:r.status,completed:r.outcomes.filter(m=>m.status==='complete').length,total:r.outcomes.length,distribution:v,sensitivity:r.sensitivity,eligible:v?100*v.withinCount>=p.settings.requiredPercent*v.count:null,convergence:v?prefix(r.outcomes):null,members:r.outcomes};
 });
 const complete=outcomes.every(v=>v.status==='complete');
 const eligible=complete?outcomes.filter(v=>v.eligible):[];
 const ranked=[...eligible].sort((a,b)=>a.cost-b.cost||b.distribution.withinFrequency-a.distribution.withinFrequency||a.drilledM-b.drilledM||Number(a.id)-Number(b.id));
 const frontier=complete?outcomes.filter(a=>!outcomes.some(b=>b.cost<=a.cost&&b.distribution.withinFrequency>=a.distribution.withinFrequency&&(b.cost<a.cost||b.distribution.withinFrequency>a.distribution.withinFrequency))).map(a=>a.id):null;
 const cacheCounts={hit:0,miss:0,disabled:0,bypass:0,unknown:0};
 for(const e of entries){if(e.status!=='complete')continue;const s=e.result.engine?.responseCache?.status;cacheCounts[Object.hasOwn(cacheCounts,s)?s:'unknown']++;}
 return {schema:'groundsurf.thermal.robust-result.v1',status:complete?'complete':'partial',diagnostics:D.summarize(outcomes,p.comparison,complete),cacheCounts,plan:p,outcomes,lowestCostAmongEligible:ranked[0]?.id??null,costFrequencyFrontier:frontier,results:entries,limitations:['Only tested alternatives, no global optimisation','Equal-member empirical frequencies are not calibrated probabilities','Ordered prefix convergence is descriptive and order-dependent, not a statistical convergence guarantee','Cost/frequency frontier considers only assumed drilling cost and empirical within-limit frequency','Homogeneous effective properties from one fixed-geometry profile; no site-specific engineering approval']};
}
function csv(r){
 const s=r.plan.comparison,header=['alternative','status','boreholes','total_drilled_m','cost','currency','completed','members','within_count','within_frequency','required_percent','p10_min_C','p50_min_C','p90_min_C','eligible','cost_frequency_frontier'];
 return [header.join(','),...r.outcomes.map(o=>[o.id,o.status,o.count,o.drilledM,o.cost,s.currency,o.completed,o.total,o.distribution?.withinCount??'',o.distribution?.withinFrequency??'',r.plan.settings.requiredPercent,o.distribution?.low.p10??'',o.distribution?.low.p50??'',o.distribution?.low.p90??'',o.eligible??'',r.costFrequencyFrontier===null?'':r.costFrequencyFrontier.includes(o.id)].join(','))].join('\n')+'\n';
}
const api={settings,plan,prefix,report,csv};if(typeof module!=='undefined')module.exports=api;else root.Robust=api;
})(globalThis);
