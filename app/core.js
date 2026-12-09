'use strict';
(function(root){
function number(x,name,min,max){if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw new Error(name);return x;}
function e1(x){if(!(x>0))throw Error('e1');if(x<=1){let s=0,t=1;for(let i=1;i<=80;i++){t*=-x/i;s+=t/i;if(Math.abs(t/i)<1e-16)break;}return -0.5772156649015329-Math.log(x)-s;} // convergent quadrature in log-space
let n=800,h=(Math.log(x+50)-Math.log(x))/n,a=Math.log(x),s=0;for(let i=0;i<=n;i++)s+=(i===0||i===n?1:i%2?4:2)*Math.exp(-Math.exp(a+i*h));return s*h/3;}
function calculate(p){
 const h=number(p.depth,'depth',30,200),k=number(p.k,'k',0.2,8),c=number(p.c,'c',0.5,5)*1e6,r=number(p.radius,'radius',0.04,0.2),rb=number(p.rb,'rb',0.02,0.5),t0=number(p.t0,'t0',-5,35),power=number(p.power,'power',0.1,100),cop=number(p.cop,'cop',1.01,10),days=number(p.days,'days',1,180);
 number(p.drilledDepth,'drilledDepth',h,250);
 const alpha=k/c,seconds=days*86400,fo=alpha*seconds/(r*r);
 if(fo<5 || Math.sqrt(4*alpha*seconds)>h/5)throw Error('domain');
 const groundKW=power*(1-1/cop),q=groundKW*1000/h;
 const groundResistance=e1(1/(4*fo))/(4*Math.PI*k);
 return {groundKW,electricKW:power/cop,q,alpha,groundResistance,fluidMean:t0-q*(groundResistance+rb),energyKWh:groundKW*days*24,method:'isolated-ils-pulse-v1',status:'screening-only'};
}
function validateProject(p){if(!p||p.schema!=='groundsurf.thermal.project.v1'||!(typeof module!=='undefined'?require('./profiles'):root.Rules).known(p.jurisdiction)||typeof p.site!=='string'||p.site.length>200||!p.inputs)throw Error('project');calculate(p.inputs);return {schema:p.schema,site:p.site,jurisdiction:p.jurisdiction,inputs:Object.fromEntries(['depth','drilledDepth','k','c','radius','rb','t0','power','cop','days'].map(k=>[k,p.inputs[k]])),evidence:'user-entered-unverified'};}
const api={calculate,e1,validateProject};if(typeof module!=='undefined')module.exports=api;else root.Thermal=api;
})(globalThis);
