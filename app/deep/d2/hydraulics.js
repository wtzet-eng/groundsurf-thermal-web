'use strict';
// Confined, infinite, fully penetrating, homogeneous radial flow; constant density.
const D2 = (() => {
 const schema='groundsurf.thermal.well-test.v1', resultSchema='groundsurf.thermal.hydraulic-interpretation.v1';
 const gamma=0.5772156649015329,g=9.80665;
 const num=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
 const str=(x,n=240)=>typeof x==='string'&&x.trim().length>0&&x.length<=n&&!/[\x00-\x1f]/.test(x);
 const require=(ok,msg)=>{if(!ok)throw Error(msg)};
 function e1(u){
  require(Number.isFinite(u)&&u>0,'E1 requires u > 0');
  if(u>745)return 0;
  if(u<=1){let sum=0,term=1;for(let n=1;n<100;n++){term*=-u/n;const a=term/n;sum+=a;if(Math.abs(a)<1e-16)break}return -gamma-Math.log(u)-sum}
  // Lentz continued fraction of E1, equivalent to incomplete gamma at a=0.
  let b=u+1,c=1e300,d=1/b,h=d;
  for(let i=1;i<=200;i++){const a=-i*i;b+=2;d=1/(a*d+b);c=b+a/c;const z=c*d;h*=z;if(Math.abs(z-1)<2e-15)return Math.exp(-u)*h}
  throw Error('E1 convergence');
 }
 function theis(rate,t,r,T,S,rho=1000){
  require(num(rate,-1e5,1e5)&&num(t,0,1e12)&&num(r,0.01,1e7)&&num(T,1e-9,100)&&num(S,1e-10,1)&&num(rho,500,2000),'Theis domain');
  if(!rate||!t)return 0;
  const u=r*r*S/(4*T*t);
  return rho*g*(rate/3600)/(4*Math.PI*T)*e1(u)/1e5; // bar of drawdown, production positive.
 }
 function cooperJacob(rate,t,r,T,S,rho=1000){
  theis(rate,t,r,T,S,rho);
  require(t>0,'Cooper–Jacob time must be positive');
  const u=r*r*S/(4*T*t);require(u<=.01,'Cooper–Jacob requires u ≤ 0.01');
  return rho*g*(rate/3600)/(4*Math.PI*T)*(-gamma-Math.log(u))/1e5;
 }
 function validate(q){
  require(q && JSON.stringify(q).length<=500000,'Well-test record size');
  require(q?.schema===schema&&str(q.id)&&str(q.source,1200)&&['synthetic','measured'].includes(q.classification),'Test identity/source');
  require(str(q.crs)&&/^(LOCAL_METRES|EPSG:(258(?:2[8-9]|3[0-8])|32[67](?:0[1-9]|[1-5][0-9]|60)))$/.test(q.crs)&&str(q.datum)&&str(q.pressureReference,1200),'Metric frame and pressure reference required');
  require(num(q.rho,500,2000)&&str(q.densitySource,1200),'Reviewed constant density required');
  require(Array.isArray(q.wells)&&q.wells.length>=2&&q.wells.length<=12,'Well inventory');
  const wells=new Map();
  for(const w of q.wells){require(str(w.id,80)&&!wells.has(w.id)&&num(w.x,-1e8,1e8)&&num(w.y,-1e8,1e8),'Well identity/coordinates');wells.set(w.id,w)}
  require(Array.isArray(q.events)&&q.events.length>0&&q.events.length<=64,'Rate history (1–64 events)');
  const last=new Map(),active=new Set();
  for(const e of q.events){require(wells.has(e.well)&&num(e.t,0,1e10)&&num(e.rate,-10000,10000)&&e.t>(last.get(e.well)??-1),'Rate history must increase within each well');last.set(e.well,e.t);active.add(e.well)}
  require(q.events.some(e=>e.t===0)&&q.events.some(e=>e.rate!==0),'Rate history needs time zero and a nonzero rate');
  require(Array.isArray(q.observations)&&q.observations.length>=4&&q.observations.length<=256,'4–256 observations required');
  const times=new Map();
  for(const o of q.observations){
   require(wells.has(o.well)&&!active.has(o.well)&&num(o.t,0,1e10)&&o.t>(times.get(o.well)??-1)&&num(o.dp,-1e4,1e4)&&num(o.sigma,1e-6,1e4),'Observation wells must be separate, ordered, with finite pressure change and positive sigma');
   times.set(o.well,o.t);
   for(const id of active)require(Math.hypot(wells.get(id).x-wells.get(o.well).x,wells.get(id).y-wells.get(o.well).y)>=.01,'Coincident observation and rate wells');
  }
  return q;
 }
 function prepare(q){
  validate(q);const w=new Map(q.wells.map(x=>[x.id,x])),prev=new Map();
  const events=q.events.map(e=>{const dq=e.rate-(prev.get(e.well)??0);prev.set(e.well,e.rate);return {...e,dq}});
  return q.observations.map(o=>events.filter(e=>e.t<o.t&&e.dq!==0).map(e=>({dq:e.dq,t:o.t-e.t,r:Math.hypot(w.get(e.well).x-w.get(o.well).x,w.get(e.well).y-w.get(o.well).y)})));
 }
 function predict(q,T,S){return prepare(q).map(terms=>terms.reduce((a,e)=>a+theis(e.dq,e.t,e.r,T,S,q.rho),0))}
 function fit(q,settings={}){
  const terms=prepare(q),obs=q.observations;
  const bounds=settings.bounds??[[1e-6,.1],[1e-7,.1]];
  require(Array.isArray(bounds)&&bounds.length===2&&bounds.every((b,i)=>Array.isArray(b)&&b.length===2&&num(b[0],i?1e-10:1e-9,i?1:100)&&num(b[1],b[0],i?1:100)&&b[1]>b[0]),'Parameter bounds');
  const from=settings.from??0,to=settings.to??1e10;
  require(num(from,0,1e10)&&num(to,from,1e10),'Interpretation interval');
  const used=obs.map((o,i)=>o.t>=from&&o.t<=to?i:-1).filter(i=>i>=0);
  require(used.length>=4&&new Set(used.map(i=>obs[i].t)).size>=3&&used.some(i=>terms[i].length),'Insufficient informative observations');
  const limits=bounds.map(b=>b.map(Math.log)),evalAt=(a,b,indices=used)=>indices.map(i=>terms[i].reduce((z,e)=>z+theis(e.dq,e.t,e.r,Math.max(1e-9,Math.min(100,Math.exp(a))),Math.max(1e-10,Math.min(1,Math.exp(b))),q.rho),0));
  const score=(a,b)=>evalAt(a,b).reduce((s,v,j)=>s+((v-obs[used[j]].dp)/obs[used[j]].sigma)**2,0);
  let seeds=[];
  for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){const a=limits[0][0]+i*(limits[0][1]-limits[0][0])/12,b=limits[1][0]+j*(limits[1][1]-limits[1][0])/12;seeds.push({a,b,f:score(a,b)})}
  seeds.sort((a,b)=>a.f-b.f);
  let best=seeds[0];
  for(let seed of seeds.slice(0,4)){
   let step=limits.map(b=>(b[1]-b[0])/12);
   for(let iteration=0;iteration<120&&Math.max(...step)>1e-7;iteration++){
    let next=seed;
    for(const da of [-1,0,1])for(const db of [-1,0,1]){
     if(!da&&!db)continue;
     const a=Math.max(limits[0][0],Math.min(limits[0][1],seed.a+da*step[0])),b=Math.max(limits[1][0],Math.min(limits[1][1],seed.b+db*step[1]));
     const f=score(a,b);if(f<next.f)next={a,b,f};
    }
    if(next===seed)step=step.map(x=>x/2);else seed=next;
   }
   if(seed.f<best.f)best=seed;
  }
  const {a,b,f}=best,T=Math.exp(a),S=Math.exp(b),predicted=evalAt(a,b,obs.map((_,i)=>i));
  const h=1e-4, slopes=(axis)=>{
   const x=[a,b],lo=[...x],hi=[...x];lo[axis]=Math.max(limits[axis][0],x[axis]-h);hi[axis]=Math.min(limits[axis][1],x[axis]+h);
   const p=evalAt(...hi),m=evalAt(...lo);return p.map((v,i)=>(v-m[i])/((hi[axis]-lo[axis])*obs[used[i]].sigma));
  },j1=slopes(0),j2=slopes(1);
  const dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0),A=dot(j1,j1),B=dot(j1,j2),C=dot(j2,j2),det=A*C-B*B;
  const trace=A+C,disc=Math.hypot(A-C,2*B),largest=(trace+disc)/2,smallest=largest>0?det/largest:0;
  const condition=smallest>0?Math.sqrt(largest/smallest):null;
  const boundary=[a,b].some((v,i)=>Math.min(v-limits[i][0],limits[i][1]-v)<1e-4);
  const identifiable=det>0&&condition!==null&&condition<1e4&&!boundary&&Math.sqrt(A/det)<1&&Math.sqrt(C/det)<1;
  return {method:'theis-superposition-log-bounded-grid-pattern-v1',T,S,diffusivity:T/S,chiSquared:f,used,settings:{bounds,from,to},predicted,residuals:obs.map((o,i)=>o.dp-predicted[i]),
   identifiable,boundary,condition,localLogSigma:identifiable?[Math.sqrt(C/det),Math.sqrt(A/det)]:null,correlation:identifiable?-B/Math.sqrt(A*C):null};
 }
 function permeability(T,thickness,rho,mu){require(num(T,1e-9,100)&&num(thickness,.01,10000)&&num(rho,500,2000)&&num(mu,1e-6,.1),'Permeability inputs');return T*mu/(rho*g*thickness)/9.869233e-16}
 function pipe({length,verticalRise=length,diameter,roughness,rate,rho,mu,efficiency}){
  require(num(length,0,10000)&&num(verticalRise,-length,length)&&num(diameter,.01,2)&&num(roughness,0,diameter*.1)&&num(rate,0,10000)&&num(rho,500,2000)&&num(mu,1e-6,.1)&&num(efficiency,.01,1),'Pipe inputs');
  const velocity=rate/3600/(Math.PI*diameter**2/4),Re=rho*velocity*diameter/mu;
  require(Re<=2300||Re>=4000,'Transitional flow: no friction prediction');
  let friction=0;
  if(Re>0&&Re<=2300)friction=64/Re;
  if(Re>=4000){
   // Solve Colebrook-White in x=1/sqrt(f); avoid explicit approximation range assumptions.
   let x=7;
   for(let j=0;j<100;j++){const next=-2*Math.log10(roughness/(3.7*diameter)+2.51*x/Re);if(Math.abs(next-x)<1e-12){x=next;break}x=next;}
   friction=1/(x*x);
   require(Math.abs(x+2*Math.log10(roughness/(3.7*diameter)+2.51*x/Re))<1e-9,'Friction convergence');
  }
  const lossPa=friction*length/diameter*rho*velocity**2/2;
  return {velocity,Re,friction,lossBar:lossPa/1e5,hydrostaticBar:rho*g*verticalRise/1e5,pumpKW:lossPa*rate/3600/efficiency/1000};
 }
 function pressurePlan(q,T,S,t,mask=10,n=25){
  validate(q);require(num(t,0,1e10)&&num(mask,.01,1e5)&&Number.isInteger(n)&&n>=5&&n<=41,'Pressure plan inputs');
  const w=new Map(q.wells.map(x=>[x.id,x])),prev=new Map(),events=q.events.map(e=>{const dq=e.rate-(prev.get(e.well)??0);prev.set(e.well,e.rate);return {...e,dq}}),sources=q.wells.filter(v=>prev.has(v.id));
  const xs=q.wells.map(v=>v.x),ys=q.wells.map(v=>v.y),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,extent=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys),2*mask)*1.3,dx=extent/n,x0=cx-extent/2,y0=cy-extent/2;
  const cells=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=x0+(i+.5)*dx,y=y0+(j+.5)*dx,masked=sources.some(v=>Math.hypot(x-v.x,y-v.y)<mask+dx/Math.SQRT2);
   const dp=masked?null:events.reduce((a,e)=>{const v=w.get(e.well);return e.t>=t||!e.dq?a:a+theis(e.dq,t-e.t,Math.hypot(x-v.x,y-v.y),T,S,q.rho)},0);
   cells.push({x,y,dp});
  }
  return {x0,y0,dx,n,t,mask,cells,wells:q.wells};
 }
 function stepLoss(rows,exponent=2){
  // Inputs are reviewed pressure residual magnitudes after transient reservoir subtraction.
  require(Array.isArray(rows)&&rows.length>=3&&rows.length<=50&&num(exponent,1.1,3),'Step test domain');
  const rates=new Set();let aa=0,ab=0,bb=0,ay=0,by=0,yy=0;
  for(const r of rows){
   require(num(r.rate,1e-6,10000)&&num(r.dp,-1e4,1e4)&&num(r.reservoirDp,-1e4,1e4)&&num(r.sigma,1e-6,1e4),'Reviewed step correction required');
   rates.add(r.rate);const a=r.rate/r.sigma,b=r.rate**exponent/r.sigma,y=(r.dp-r.reservoirDp)/r.sigma;
   aa+=a*a;ab+=a*b;bb+=b*b;ay+=a*y;by+=b*y;yy+=y*y;
  }
  const det=aa*bb-ab*ab;require(rates.size>=3&&det>aa*bb*1e-8,'Insufficient independent flow rates');
  const unconstrained=[(ay*bb-by*ab)/det,(by*aa-ay*ab)/det];
  const options=[[0,0],[Math.max(0,ay/aa),0],[0,Math.max(0,by/bb)]];
  if(unconstrained.every(x=>x>=0))options.push(unconstrained);
  const score=([B,C])=>rows.reduce((s,r)=>s+((r.dp-r.reservoirDp-B*r.rate-C*r.rate**exponent)/r.sigma)**2,0);
  options.sort((a,b)=>score(a)-score(b));const [B,C]=options[0];
  return {B,C,exponent,chiSquared:score([B,C]),atBound:B===0||C===0,predicted:rows.map(r=>r.reservoirDp+B*r.rate+C*r.rate**exponent),
          limitation:'Conditional on reviewed transient reservoir correction; no unique mechanism or safe rate inferred.'};
 }
 function derivative(q){validate(q);const groups=new Map();q.observations.forEach(o=>{if(!groups.has(o.well))groups.set(o.well,[]);groups.get(o.well).push(o)});const out=[];for(const [well,rows] of groups)for(let i=1;i<rows.length-1;i++){const [l,m,r]=rows.slice(i-1,i+2);if(l.t<=0)continue;const a=Math.log(m.t/l.t),b=Math.log(r.t/m.t);out.push({well,t:m.t,dpdlnT:((m.dp-l.dp)/a*b+(r.dp-m.dp)/b*a)/(a+b)})}return out}
 function csv(raw,meta){
  require(typeof raw==='string'&&raw.length<=250000,'CSV size');
  const rows=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  const header='type,well,x_m,y_m,time_s,rate_m3_h,drawdown_bar,sigma_bar';
  require(rows.shift()===header&&rows.length<=320,'Exact CSV header and row limit required');
  const q={...meta,schema,wells:[],events:[],observations:[]},wells=new Map();
  const number=x=>{require(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(x),'CSV number');return Number(x)};
  for(const row of rows){
   const a=row.split(',');require(a.length===8&&!row.includes('"'),'CSV supports unquoted simple fields only');
   const [type,id,x,y,t,rate,dp,sigma]=a,w={id,x:number(x),y:number(y)},time=number(t);
   if(wells.has(id))require(wells.get(id).x===w.x&&wells.get(id).y===w.y,'Changed well coordinates');else wells.set(id,w);
   if(type==='rate'){require(dp===''&&sigma==='','Rate row has observation values');q.events.push({well:id,t:time,rate:number(rate)})}
   else if(type==='observation'){require(rate==='','Observation row has rate');q.observations.push({well:id,t:time,dp:number(dp),sigma:number(sigma)})}
   else throw Error('Unknown CSV row type');
  }
  q.wells=[...wells.values()];q.originalCSV=raw;return validate(q);
 }
 function report(q,settings,association){const r=fit(q,settings);return {schema:resultSchema,association:association??null,source:structuredClone(q),fit:r,limitations:'Confined homogeneous infinite aquifer; effective parameters, fixed density, no wellbore storage or boundaries. Local linear uncertainty assumes independent known sigma; no field validation.'}}
 function demo(){const q={schema,id:'synthetic-polish-lowlands-d2',source:'Synthetic forward model, not field measurements',classification:'synthetic',crs:'LOCAL_METRES',datum:'Synthetic local metric datum',pressureReference:'Pressure decrease relative to each well pre-test baseline; bar',rho:1050,densitySource:'Assumed constant brine density',wells:[{id:'P',x:0,y:0},{id:'I',x:900,y:0},{id:'O1',x:100,y:0},{id:'O2',x:500,y:100}],events:[{well:'P',t:0,rate:160},{well:'P',t:86400,rate:200},{well:'I',t:172800,rate:-200},{well:'P',t:345600,rate:0},{well:'I',t:345600,rate:0}],observations:[]};
 for(const w of ['O1','O2'])for(let i=0;i<32;i++)q.observations.push({well:w,t:Math.round(600*Math.pow(1000,i/31)),dp:0,sigma:.02});
 const v=predict(q,.0018,.0006);q.observations.forEach((o,i)=>o.dp=v[i]+.014*Math.sin(i*2.399963));return q}
 return {schema,resultSchema,e1,theis,cooperJacob,validate,predict,fit,permeability,pipe,pressurePlan,stepLoss,derivative,csv,report,demo};
})();
if(typeof module!=='undefined')module.exports=D2;
