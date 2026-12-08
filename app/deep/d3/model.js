'use strict';
const D3=(()=>{
 const SCHEMA='groundsurf.thermal.ht-request.v1',RESULT='groundsurf.thermal.ht-result.v1',YEAR=31557600,ENGINE='FiPy 4.0.3 / SciPy';
 const bounds={widthM:[200,20000],heightM:[200,20000],thicknessM:[5,500],nx:[12,100],ny:[12,100],permeabilityM2:[1e-15,1e-10],storagePaInv:[1e-12,1e-7],porosity:[.01,.5],fluidDensity:[900,1100],fluidViscosityPaS:[.0001,.003],fluidCp:[3500,5000],fluidK:[.1,1],rockDensity:[1800,3500],rockCp:[500,1500],rockK:[.5,6],initialPressurePa:[1e6,50e6],initialTempC:[25,100],injectionTempC:[20,100],rateM3H:[0,400],years:[1/365.25,50],steps:[12,600],producerI:[1,99],producerJ:[1,99],injectorI:[1,99],injectorJ:[1,99]};
 const ints=['nx','ny','steps','producerI','producerJ','injectorI','injectorJ'];
 const check=(v,m)=>{if(!v)throw Error(m)};
 const finite=Number.isFinite,exact=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===ks.slice().sort().join('|');
 const stable=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
 function request(q,approved=true){
  check(exact(q,['schema','approved','source','association','fluid','frame','parameters'])&&q.schema===SCHEMA&&typeof q.approved==='boolean'&&(!approved||q.approved),'Request/approval');
  check(q.fluid==='constant-freshwater'&&stable(q.frame)===stable({crs:'LOCAL_METRES',datum:'Horizontal reservoir plane, local x/y metres'}),'Restricted freshwater local metric frame');
  check(typeof q.source==='string'&&q.source.trim()&&q.source.length<=2000,'Source');
  check(q.association===null||exact(q.association,['projectId','investigationId','modelId','revision'])&&Object.values(q.association).every(v=>v===null||typeof v==='string'&&v.length>=1&&v.length<=240),'Association');
  const p=q.parameters;check(exact(p,Object.keys(bounds)),'Physical parameters');
  for(const [k,[a,b]] of Object.entries(bounds))check(finite(p[k])&&p[k]>=a&&p[k]<=b&&(!ints.includes(k)||Number.isInteger(p[k])),k);
  for(const w of ['producer','injector'])check(p[w+'I']<p.nx&&p[w+'J']<p.ny,'Well index');
  check(p.producerI!==p.injectorI||p.producerJ!==p.injectorJ,'Distinct cells');check(p.injectionTempC<=p.initialTempC&&(p.rateM3H!==0||p.injectionTempC===p.initialTempC),'Injection temperature');
  return q;
 }
 function result(r,expected=null){
  check(r?.schema===RESULT&&r.engine===ENGINE&&r.status==='screening-complete'&&/^[a-f0-9]{64}$/.test(r.requestSha256??''),'Result type');
  const q=request(r.request),p=q.parameters,n=p.nx*p.ny,d=r.diagnostics,g=r.grid;
  if(expected)check(stable(expected)===stable(q),'Result belongs to another request');
  check(g?.nx===p.nx&&g.ny===p.ny&&g.dx===p.widthM/p.nx&&g.dy===p.heightM/p.ny&&g.ordering==='x-fastest cells; centres at half increments; positive-y north','Grid');
  check(g.wells?.producer===p.producerJ*p.nx+p.producerI&&g.wells?.injector===p.injectorJ*p.nx+p.injectorI,'Well cells');
  check(d?.steps===p.steps&&d.netPrescribedRateM3H===0&&finite(d.relativeEnergyResidual)&&d.relativeEnergyResidual>=0&&d.relativeEnergyResidual<=1e-6&&finite(d.maxLocalVolumeResidualM3S)&&d.maxLocalVolumeResidualM3S>=0&&d.maxLocalVolumeResidualM3S<=Math.max(1e-12,p.rateM3H/3600*1e-7)&&finite(d.maxIntegratedStorageResidualM3)&&d.maxIntegratedStorageResidualM3>=0&&d.maxIntegratedStorageResidualM3<=Math.max(1e-5,p.rateM3H/3600*p.years*YEAR*1e-8),'Conservation diagnostics');
  check(Array.isArray(r.frames)&&r.frames.length>=2&&r.frames.length<=26,'Frame count');
  let last=-1,energy=-1;
  const near=(a,b)=>finite(a)&&Math.abs(a-b)<=1e-7*Math.max(1,Math.abs(b));
  for(const f of r.frames){
   check(finite(f.timeS)&&f.timeS>last&&f.timeS<=p.years*YEAR+.1,'Time sequence');last=f.timeS;
   check(Array.isArray(f.temperatureC)&&f.temperatureC.length===n&&f.temperatureC.every(v=>finite(v)&&v>=p.injectionTempC-1e-6&&v<=p.initialTempC+1e-6),'Temperature field');
   check(Array.isArray(f.pressureChangeBar)&&f.pressureChangeBar.length===n&&f.pressureChangeBar.every(v=>finite(v)&&p.initialPressurePa+v*1e5>0),'Pressure field');
   check(near(f.producerCellTempC,f.temperatureC[g.wells.producer])&&near(f.producerCellPressurePa,p.initialPressurePa+f.pressureChangeBar[g.wells.producer]*1e5)&&near(f.injectorCellPressurePa,p.initialPressurePa+f.pressureChangeBar[g.wells.injector]*1e5),'Cell value');
   check(near(f.minTempC,Math.min(...f.temperatureC))&&near(f.maxTempC,Math.max(...f.temperatureC))&&near(f.grossHeatProxyMW,p.fluidDensity*p.fluidCp*p.rateM3H/3600*(f.producerCellTempC-p.injectionTempC)/1e6),'Field summary');
   check(finite(f.cumulativeHeatProxyJ)&&f.cumulativeHeatProxyJ>=energy,'Energy series');energy=f.cumulativeHeatProxyJ;
  }
  check(r.frames[0].timeS===0&&Math.abs(last-p.years*YEAR)<=.1&&near(energy,d.cumulativeHeatProxyJ),'Complete history');
  return r;
 }
 const example=()=>({schema:SCHEMA,approved:false,source:'Synthetic homogeneous freshwater teaching assumptions; not Szczecin field data',association:null,fluid:'constant-freshwater',frame:{crs:'LOCAL_METRES',datum:'Horizontal reservoir plane, local x/y metres'},parameters:{widthM:3000,heightM:2400,thicknessM:50,nx:40,ny:32,permeabilityM2:2e-13,storagePaInv:1.2e-9,porosity:.2,fluidDensity:1000,fluidViscosityPaS:.0006,fluidCp:4182,fluidK:.6,rockDensity:2650,rockCp:850,rockK:2.5,initialPressurePa:20e6,initialTempC:75,injectionTempC:35,rateM3H:200,years:25,steps:300,producerI:26,producerJ:16,injectorI:14,injectorJ:16}});
 return {SCHEMA,RESULT,YEAR,ENGINE,bounds,ints,stable,request,result,example};
})();
if(typeof module!=='undefined')module.exports=D3;
