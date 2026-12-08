'use strict';
(function(root){
const F=typeof module!=='undefined'?require('./fls'):root.FLS;
const units={xy:'m',z:'m',depth:'m',drilledDepth:'m',radius:'m',k:'W/(m K)',c:'MJ/(m3 K)',rb:'m K/W',t0:'degC',power:'kW',cop:'1',days:'d'};
function num(x,lo,hi,integer=false){if(typeof x!=='number'||!Number.isFinite(x)||x<lo||x>hi||(integer&&!Number.isInteger(x)))throw Error('number');return x;}
function label(x,max=500){if(typeof x!=='string'||!x.trim()||x.length>max||/[\x00-\x1f]/.test(x))throw Error('text');return x;}
function hash(x){if(typeof x!=='string'||! /^[0-9a-f]{64}$/.test(x))throw Error('digest');return x;}
function validate(p){
 if(!p||new TextEncoder().encode(JSON.stringify(p)).length>1048576||p.schema!=='groundsurf.thermal.ensemble.v1'||p.origin?.application!=='GroundSurf Studio'||typeof p.synthetic!=='boolean'||p.ensemble?.kind!=='fixed-geometry-property'||p.ensemble?.sampling!=='conditional-simulation')throw Error('unsupported ensemble');
 if(JSON.stringify(Object.keys(p.units||{}).sort())!==JSON.stringify(Object.keys(units).sort())||Object.keys(units).some(k=>p.units[k]!==units[k]))throw Error('units');
 const origin={application:p.origin.application,workspaceId:label(p.origin.workspaceId,120)},frame=p.frame;
 if(!/^EPSG:(258(?:2[8-9]|3[0-8])|32[67](?:0[1-9]|[1-5][0-9]|60))$/.test(frame?.crs)||frame.zPositive!=='up'||frame.depthPositive!=='down')throw Error('frame');
 const cleanFrame={crs:frame.crs,verticalDatum:label(frame.verticalDatum,240),zPositive:'up',depthPositive:'down'};
 const b=p.borehole,borehole={id:label(b.id,120),x:num(b.x,-1e8,1e8),y:num(b.y,-1e8,1e8),collarZ:num(b.collarZ,-1e8,1e8)};
 const context=Object.fromEntries(['interfaceLanguage','reportLanguage','sourceLanguage','jurisdiction'].map(k=>[k,label(p.context[k],120)]));
 const bounds={depth:[30,200],drilledDepth:[30,250],radius:[.04,.2],rb:[.02,.5],t0:[-5,35],power:[.1,100],cop:[1.01,10],days:[1,180]};
 const inputs=Object.fromEntries(Object.entries(bounds).map(([k,v])=>[k,num(p.inputs[k],...v)]));
 if(inputs.drilledDepth<inputs.depth)throw Error('drilling depth');
 const evidence=Object.fromEntries(Object.keys(bounds).map(k=>{const e=p.evidence[k];if(!['assumed','interpreted','measured'].includes(e?.origin))throw Error('parameter evidence');return [k,{origin:e.origin,source:label(e.source)}]}));
 const source=Object.fromEntries(['applicationVersion','projectId','ensembleId','method','methodReference'].map(k=>[k,label(p.source[k])]));
 for(const k of ['modelSha256','gridSha256','conditioningSha256'])source[k]=hash(p.source[k]);
 const members=p.ensemble.members;
 if(!Array.isArray(members)||members.length<2||members.length>32)throw Error('member count');
 const ids=new Set(),seeds=new Set();let reference=null;
 const clean=members.map(m=>{
 const id=label(m.id,160),seed=num(m.seed,0,2147483647,true);
 if(ids.has(id)||seeds.has(seed)||!Array.isArray(m.intervals)||!m.intervals.length||m.intervals.length>100)throw Error('member');
 ids.add(id);seeds.add(seed);let cursor=0;
 const intervals=m.intervals.map(i=>{
 const from=num(i.from,0,inputs.depth),to=num(i.to,0,inputs.depth);
 if(from!==cursor||to<=from||i.kOrigin!=='simulated'||!['assumed','measured','interpreted'].includes(i.cOrigin))throw Error('interval');
 cursor=to;return {from,to,unit:label(i.unit,120),k:num(i.k,.2,8),c:num(i.c,.5,5),kOrigin:i.kOrigin,cOrigin:i.cOrigin,kSource:label(i.kSource),cSource:label(i.cSource)};
 });
 if(cursor!==inputs.depth)throw Error('coverage');
 const fixed=F.stable(intervals.map(i=>[i.from,i.to,i.unit,i.c,i.cOrigin,i.cSource]));
 if(reference!==null&&fixed!==reference)throw Error('fixed geometry/capacity mismatch');reference=fixed;
 return {id,seed,intervals};
 });
 return {schema:p.schema,origin,context,frame:cleanFrame,units:{...units},borehole,inputs,evidence,synthetic:p.synthetic,source,ensemble:{kind:p.ensemble.kind,sampling:p.ensemble.sampling,members:clean}};
}
function effective(member,top,length){
 let k=0,c=0,h=0;for(const i of member.intervals){const d=Math.max(0,Math.min(top+length,i.to)-Math.max(top,i.from));k+=d*i.k;c+=d*i.c;h+=d;}
 if(Math.abs(h-length)>1e-8)throw Error('active interval coverage');
 return {k:k/length,c:c/length};
}
function plan(base,raw,criteria){
 if(base.geometry?.kind==='explicit')throw Error('Switch to rectangular geometry for ensembles');
 const b=F.request(base),e=validate(raw);
 const low=num(criteria.low,-20,35),high=num(criteria.high,-10,60);
 if(low>=high)throw Error('limits');
 if(e.context.jurisdiction!==b.jurisdiction)throw Error('jurisdiction mismatch');
 if(b.ground.burialDepthM+b.ground.depth>e.inputs.depth+1e-8)throw Error('exported profile does not cover active exchanger');
 if(b.evidence.origin!=='user-entered-unverified')throw Error('use manual mode with imported ensemble');
 const requests=e.ensemble.members.map(m=>{
 const properties=effective(m,b.ground.burialDepthM,b.ground.depth);
 return {id:m.id,seed:m.seed,...properties,request:F.request({...b,ground:{...b.ground,...properties},evidence:{origin:'studio-ensemble-effective-properties',sharedGroundAssumption:true,reference:{source:e.source,frame:e.frame,borehole:e.borehole,memberId:m.id,seed:m.seed,synthetic:e.synthetic,method:'length-weighted arithmetic effective properties',activeTopM:b.ground.burialDepthM,activeLengthM:b.ground.depth}}})};
 });
 return {schema:'groundsurf.thermal.ensemble-plan.v1',criteria:{low,high},ensemble:e,requests};
}
function quantile(values,p){if(!values.length)throw Error('empty');const a=[...values].sort((a,b)=>a-b),i=(a.length-1)*p,j=Math.floor(i);return a[j]+(a[Math.min(j+1,a.length-1)]-a[j])*(i-j);}
function stats(a){return {min:Math.min(...a),p10:quantile(a,.1),p50:quantile(a,.5),p90:quantile(a,.9),max:Math.max(...a)};}
function ranks(a){return a.map(v=>1+a.filter(x=>x<v).length+(a.filter(x=>x===v).length-1)/2);}
function spearman(a,b){if(a.length<3)return null;const x=ranks(a),y=ranks(b),mean=(a.length+1)/2,dx=x.map(v=>v-mean),dy=y.map(v=>v-mean),d=Math.sqrt(dx.reduce((s,v)=>s+v*v,0)*dy.reduce((s,v)=>s+v*v,0));return d?dx.reduce((s,v,i)=>s+v*dy[i],0)/d:null;}
function report(p,entries){
 if(!Array.isArray(entries)||entries.length!==p.requests.length)throw Error('result count');
 const outcomes=p.requests.map((m,i)=>{
 const r=entries[i];if(!r||r.id!==m.id)throw Error('member order');
 if(['failed','not-run'].includes(r.status))return {id:m.id,seed:m.seed,k:m.k,c:m.c,status:r.status};
 if(r.status!=='complete')throw Error('status');
 const v=F.validateResult(r.result,m.request),temps=v.months.flatMap(x=>x.prePeakFluidMeanC===undefined?[x.fluidMeanC]:[x.fluidMeanC,x.prePeakFluidMeanC]);
 const low=Math.min(...temps),high=Math.max(...temps);
 return {id:m.id,seed:m.seed,k:m.k,c:m.c,status:'complete',low,high,within:low>=p.criteria.low&&high<=p.criteria.high};
 });
 const complete=outcomes.every(v=>v.status==='complete'),n=outcomes.length;
 let distribution=null,annual=null,monthly=null,sensitivity=null;
 if(complete){
 const lows=outcomes.map(v=>v.low),highs=outcomes.map(v=>v.high),within=outcomes.filter(v=>v.within).length;
 distribution={count:n,withinCount:within,outsideCount:n-within,withinFrequency:within/n,low:stats(lows),high:stats(highs)};
 const results=entries.map(e=>e.result);
 monthly=results[0].months.map((m,i)=>({year:m.year,month:m.month,meanFluidC:stats(results.map(r=>r.months[i].fluidMeanC))}));
 annual=results[0].annual.map((a,i)=>({year:a.year,low:stats(results.map(r=>Math.min(...r.months.slice(i*12,i*12+12).flatMap(m=>m.prePeakFluidMeanC===undefined?[m.fluidMeanC]:[m.fluidMeanC,m.prePeakFluidMeanC])))),high:stats(results.map(r=>Math.max(...r.months.slice(i*12,i*12+12).flatMap(m=>m.prePeakFluidMeanC===undefined?[m.fluidMeanC]:[m.fluidMeanC,m.prePeakFluidMeanC]))))}));
 sensitivity={method:'descriptive Spearman rank association, not causal',conductivityVsLow:spearman(outcomes.map(v=>v.k),lows),capacityVsLow:spearman(outcomes.map(v=>v.c),lows)};
 }
 return {schema:'groundsurf.thermal.ensemble-result.v1',status:complete?'complete':'partial',plan:p,outcomes,distribution,monthly,annual,sensitivity,results:entries,limitations:['Empirical equal-member summaries, not calibrated probabilities','Quantiles use linear interpolation at (n-1)p','Only fixed-geometry single-profile conductivity realisations and fixed heat capacity','Effective properties assumed representative across identical boreholes; no heterogeneous 3D heat transport','Simulated step endpoints, not equipment inlet temperatures or guaranteed extremes','No engineering or regulatory approval; source metadata is retained, not authenticated']};
}
const api={validate,effective,plan,quantile,stats,spearman,report};if(typeof module!=='undefined')module.exports=api;else root.Ensemble=api;
})(globalThis);
