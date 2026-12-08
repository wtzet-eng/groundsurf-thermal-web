'use strict';
(function(root){
function validate(r,p,near){
 const v=r.spatialResponse;
 if(!p.spatialDetails){if(v!==undefined)throw Error('unexpected spatial response');return}
 if(!v||v.schema!=='groundsurf.thermal.spatial-response.v1'||r.engine?.spatialMethod!=='pairwise-finite-line-source-reciprocity'||!Array.isArray(v.steps)||!Array.isArray(v.boreholes))throw Error('spatial response missing');
 const holes=p.geometry.boreholes,steps=[];
 for(const m of r.months){if(m.prePeakHours!==undefined)steps.push({year:m.year,month:m.month,kind:'pre-peak',hours:m.prePeakHours,q:m.prePeakQWPerM,field:m.prePeakFluidMeanC});steps.push({year:m.year,month:m.month,kind:m.peakMode||'monthly',hours:m.hours-(m.prePeakHours||0),q:m.endQWPerM??m.qWPerM,field:m.fluidMeanC});}
 if(v.steps.length!==steps.length||v.boreholes.length!==holes.length)throw Error('spatial dimensions');
 const length=holes.reduce((s,b)=>s+b.depth,0),mean=new Array(steps.length).fill(0);
 for(let i=0;i<steps.length;i++){const a=v.steps[i],b=steps[i];if(a.year!==b.year||a.month!==b.month||a.kind!==b.kind)throw Error('spatial step');near(a.hours,b.hours);near(a.qWPerM,b.q);}
 for(let j=0;j<holes.length;j++){const h=v.boreholes[j];if(h.id!==holes[j].id)throw Error('spatial identity');
 for(const k of ['selfCoolingK','neighbourCoolingK','fluidC'])if(!Array.isArray(h[k])||h[k].length!==steps.length||!h[k].every(Number.isFinite))throw Error('spatial values');
 for(let i=0;i<steps.length;i++){near(h.fluidC[i],p.ground.t0-h.selfCoolingK[i]-h.neighbourCoolingK[i]-steps[i].q*p.ground.rb);mean[i]+=h.fluidC[i]*holes[j].depth/length;if(holes.length===1)near(h.neighbourCoolingK[i],0);}
 }
 for(let i=0;i<steps.length;i++)near(mean[i],steps[i].field);
}
function summary(r){const v=r.spatialResponse;return v.boreholes.map(h=>{let min=0,max=0;for(let i=1;i<h.fluidC.length;i++){if(h.fluidC[i]<h.fluidC[min])min=i;if(h.fluidC[i]>h.fluidC[max])max=i}return {id:h.id,minC:h.fluidC[min],maxC:h.fluidC[max],minStep:min,maxStep:max,neighbourAtMinK:h.neighbourCoolingK[min],selfAtMinK:h.selfCoolingK[min]}})}
function csv(r){const v=r.spatialResponse,p=r.request,rows=['borehole_id,crs,x_m,y_m,active_length_m,drilled_depth_m,year,month,step,hours,q_W_per_m,self_cooling_K,neighbour_cooling_K,mean_fluid_degC'];for(let j=0;j<v.boreholes.length;j++){const h=v.boreholes[j],b=p.geometry.boreholes[j];for(let i=0;i<v.steps.length;i++){const s=v.steps[i];rows.push([h.id,p.geometry.crs,b.x,b.y,b.depth,b.drilledDepth,s.year,s.month,s.kind,s.hours,s.qWPerM,h.selfCoolingK[i],h.neighbourCoolingK[i],h.fluidC[i]].join(','))}}return rows.join('\n')+'\n'}
const api={validate,summary,csv};if(typeof module!=='undefined')module.exports=api;else root.Spatial=api;
})(globalThis);
