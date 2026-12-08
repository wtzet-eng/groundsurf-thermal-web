'use strict';
(function(root){
const F=typeof module!=='undefined'?require('./fls'):root.FLS;
function n(x,lo,hi,integer=false){if(typeof x!=='number'||!Number.isFinite(x)||x<lo||x>hi||(integer&&!Number.isInteger(x)))throw Error('comparison input');return x;}
function settings(p){
 if(!p||p.schema!=='groundsurf.thermal.comparison-settings.v1'||!Array.isArray(p.candidates)||p.candidates.length<1||p.candidates.length>4)throw Error('comparison settings');
 const low=n(p.low,-20,35),high=n(p.high,-10,60);if(low>=high)throw Error('temperature limits');
 const currency=p.currency;if(typeof currency!=='string'||! /^[A-Z]{3}$/.test(currency))throw Error('currency');
 const perM=n(p.perM,0,1000000),perHole=n(p.perHole,0,100000000);
 const candidates=p.candidates.map((c,i)=>({id:String(i+1),rows:n(c.rows,1,6,true),cols:n(c.cols,1,6,true),spacing:n(c.spacing,2,30),depth:n(c.depth,30,200),drilledDepth:n(c.drilledDepth,30,250)}));
 return {schema:p.schema,low,high,currency,perM,perHole,candidates};
}
function plan(base,input){
 const b=F.request(base),s=settings(input);if(b.geometry.kind==='explicit')throw Error('Switch to rectangular geometry for comparison');
 const requests=s.candidates.map(c=>{
 if(['user-approved-reference-homogenization','trt-derived-effective-properties'].includes(b.evidence.origin)&&c.depth!==b.ground.depth)throw Error('layered depth');
 return {id:c.id,request:F.request({...b,ground:{...b.ground,depth:c.depth,drilledDepth:c.drilledDepth},geometry:{rows:c.rows,cols:c.cols,spacing:c.spacing}})};
 });
 return {schema:'groundsurf.thermal.comparison-plan.v1',settings:s,requests};
}
function assess(item,s,result){
 const p=item.request;if(p.geometry.kind==='explicit')throw Error('Explicit comparison not supported');const r=F.validateResult(result,p),temps=r.months.flatMap(m=>m.prePeakFluidMeanC===undefined?[m.fluidMeanC]:[m.fluidMeanC,m.prePeakFluidMeanC]);
 if(!temps.every(Number.isFinite))throw Error('temperature');
 const low=Math.min(...temps),high=Math.max(...temps),count=p.geometry.rows*p.geometry.cols,drilledM=count*p.ground.drilledDepth,activeM=count*p.ground.depth;
 return {id:item.id,count,drilledM,activeM,low,high,marginLow:low-s.low,marginHigh:s.high-high,within:low>=s.low&&high<=s.high,cost:drilledM*s.perM+count*s.perHole};
}
function report(p,entries){
 if(!Array.isArray(entries)||entries.length!==p.requests.length)throw Error('comparison result count');
 const outcomes=p.requests.map((item,i)=>{
 const r=entries[i];if(!r||r.id!==item.id)throw Error('comparison order');
 if(r.status==='failed'||r.status==='not-run')return {id:item.id,status:r.status};
 if(r.status!=='complete')throw Error('comparison status');
 return {status:'complete',...assess(item,p.settings,r.result)};
 });
 const complete=outcomes.every(r=>r.status==='complete'),eligible=outcomes.filter(r=>r.status==='complete'&&r.within);
 // No winning configuration is asserted from an incomplete batch.
 const ranked=complete?[...eligible].sort((a,b)=>a.cost-b.cost||a.drilledM-b.drilledM||Number(a.id)-Number(b.id)):[];
 return {schema:'groundsurf.thermal.comparison-result.v1',status:complete?'complete':'partial',plan:p,outcomes,lowestCostAmongTested:ranked[0]?.id??null,lowestDrillingAmongTested:complete?[...eligible].sort((a,b)=>a.drilledM-b.drilledM||a.cost-b.cost||Number(a.id)-Number(b.id))[0]?.id??null:null,results:entries,limitations:['Only tested alternatives, no global optimisation','User-defined limits apply only to simulated step-end field-average mean fluid temperatures','Drilling cost assumptions only; excludes equipment, mobilisation not entered, permits, operation and taxes','No regulatory, site layout, hydraulic or engineering suitability assessment']};
}
function csv(r){
 const s=r.plan.settings,headers=['alternative','rows','columns','spacing_m','active_length_per_borehole_m','drilled_depth_per_borehole_m','total_drilled_m','min_step_end_mean_fluid_degC','max_step_end_mean_fluid_degC','lower_limit_degC','upper_limit_degC','assumed_drilling_cost','currency','status','within_entered_limits'];
 const lines=r.outcomes.map(o=>{const c=s.candidates[Number(o.id)-1];return [o.id,c.rows,c.cols,c.spacing,c.depth,c.drilledDepth,o.drilledM??'',o.low??'',o.high??'',s.low,s.high,o.cost??'',s.currency,o.status,o.within??''].join(',')});
 return [headers.join(','),...lines].join('\n')+'\n';
}
const api={settings,plan,assess,report,csv};if(typeof module!=='undefined')module.exports=api;else root.Compare=api;
})(globalThis);
