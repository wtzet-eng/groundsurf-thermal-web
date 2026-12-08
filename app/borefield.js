'use strict';
(function(root){
const T=typeof module!=='undefined'?require('./core.js'):root.Thermal;
function numeric(v,min,max,label,integer=false){if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isInteger(v)))throw Error(label);return v;}
function geometry(g){
 const rows=numeric(g.rows,1,6,'rows',true),cols=numeric(g.cols,1,6,'cols',true),spacing=numeric(g.spacing,2,30,'spacing');
 const points=[];for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)points.push({id:'B'+(points.length+1),x:j*spacing,y:i*spacing});
 return points;
}
function calculate(p,g){
 const one=T.calculate(p),points=geometry(g),n=points.length,q=one.q/n,t=p.days*86400,a=one.alpha;
 const self=q*one.groundResistance,rb=q*p.rb,isolated=p.t0-self-rb;
 // Equal line extraction rates: superpose contributions from all other sources.
 const wells=points.map(b=>{
   let sum=0;for(const c of points){if(c===b)continue;const d2=(b.x-c.x)**2+(b.y-c.y)**2,x=d2/(4*a*t);sum+=x>700?0:T.e1(x);}
   const interference=q*sum/(4*Math.PI*p.k);
   return {...b,interference,fluidMean:isolated-interference};
 });
 const temps=wells.map(w=>w.fluidMean);
 return {method:'equal-load-ils-borefield-pulse-v1',status:'screening-only',count:n,activeLengthM:n*p.depth,drillingLengthM:n*p.drilledDepth,groundKW:one.groundKW,electricKW:one.electricKW,energyKWh:one.energyKWh,extractionWPerM:q,meanFluidTemperature:temps.reduce((s,v)=>s+v,0)/n,minFluidTemperature:Math.min(...temps),maxFluidTemperature:Math.max(...temps),maxInterference:Math.max(...wells.map(w=>w.interference)),isolatedSameLoad:isolated,singleBoreholeSameTotalLoad:one.fluidMean,wells};
}
const api={geometry,calculate};if(typeof module!=='undefined')module.exports=api;else root.Borefield=api;
})(globalThis);
