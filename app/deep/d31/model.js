'use strict';
const D31 = (() => {
  const assert = (condition,code) => {if (!condition) throw Error(code);};
  const finite = Number.isFinite;
  async function digest(raw) {
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(bytes), x=>x.toString(16).padStart(2,'0')).join('');
  }
  function draft(q) {
    assert(q?.schema==='groundsurf.thermal.d31.request.v1' && typeof q.approved==='boolean','request');
    D3.request(q.reference,false);
    assert(q.fluid==='swEOS-0.2.8-liquid' && q.poreModel==='rigid' && finite(q.salinityGkg) && q.salinityGkg>=0 && q.salinityGkg<=200,'fluid');
    assert(typeof q.source==='string' && q.source.trim() && q.source.length<=2000,'source');
    assert(finite(q.wellRadiusM)&&q.wellRadiusM>=.01&&q.wellRadiusM<=1&&finite(q.skin)&&q.skin>=-2&&q.skin<=30,'well');
    if(q.wellControl!=null)assert(['producer-floor','injector-ceiling'].includes(q.wellControl.mode)&&finite(q.wellControl.targetPa)&&q.wellControl.targetPa>=5e5&&q.wellControl.targetPa<=3e7,'well-control');
    const p=q.reference.parameters, c=q.criterion;
    assert(['drop_C','minimum_C','fraction'].includes(c?.mode)&&finite(c.value)&&c.value>=0&&c.value<=(c.mode==='fraction'?1:105),'criterion');
    if(c.mode==='fraction')assert(finite(c.referenceInjectionC)&&c.referenceInjectionC>=20&&c.referenceInjectionC<p.initialTempC,'criterion');
    assert(Array.isArray(q.dependencies)&&q.dependencies.length<=10&&q.dependencies.every(d=>['D2 interpretation','Studio evidence'].includes(d.role)&&/^[0-9a-f]{64}$/.test(d.sha256)&&typeof d.record==='string'&&d.record.length<=500000),'dependency');
    assert(typeof q.scheduleCsv==='string'&&q.scheduleCsv.length<100000,'schedule');
    const rows=q.scheduleCsv.trim().split(/\r?\n/);assert(rows.shift()==='end_day,mass_kg_s,injection_C'&&rows.length&&rows.length<=1200,'schedule');
    let last=0;
    for(const row of rows){const a=row.split(',');assert(a.length===3&&a.every(v=>v.trim()&&finite(Number(v))),'schedule');
      const [end,rate,temp]=a.map(Number);assert(end>last&&rate>=0&&rate<=120&&temp>=20&&temp<=p.initialTempC,'schedule');last=end;}
    assert(Math.abs(last-p.years*365.25)<1e-7,'schedule-end');
    return q;
  }
  async function linked(q,project) {
    for(const d of q.dependencies){
      assert(await digest(d.record)===d.sha256,'digest');const item=JSON.parse(d.record);
      if(d.role==='Studio evidence')assert(project.evidence&&D3.stable(item)===D3.stable(project.evidence),'stale');
      if(d.role==='D2 interpretation')assert(project.d2?.test&&D3.stable(item.interpretation)===D3.stable(D2.report(project.d2.test,project.d2.settings, item.interpretation.association)),'stale');
    }
  }
  async function attach(q,role,obj){const record=JSON.stringify(obj);q.dependencies=q.dependencies.filter(d=>d.role!==role);
    q.dependencies.push({role,record,sha256:await digest(record)});q.approved=false;}
  async function fitProposal(test,settings,thickness,mu,association) {
    const interpretation=D2.report(test,settings,association);
    assert(interpretation.fit.identifiable&&finite(thickness)&&thickness>0&&finite(mu)&&mu>0,'fit');
    const k=interpretation.fit.T*mu/(test.rho*9.80665*thickness);
    assert(k>=1e-15&&k<=1e-10,'permeability');
    return {interpretation,testThicknessM:thickness,testViscosityPaS:mu,permeabilityM2:k,
      testEffectiveStoragePaInv:interpretation.fit.S/(test.rho*9.80665*thickness)};
  }
  async function linkGeometry(q,project) {
    const e=DeepExchange.validate(project.evidence),g=e.objects.filter(o=>o.kind==='grid'),zones=e.objects.filter(o=>o.kind==='zone');
    assert(g.length===1&&zones.length===1&&zones[0].gridId===g[0].id&&new Set(zones[0].values).size===1&&g[0].status.every(v=>v==='active')&&zones[0].values[0]!=null,'heterogeneous');
    assert(e.objects.length===2,'heterogeneous');
    const [nx,ny,nz]=g[0].cells,[dx,dy,dz]=g[0].spacing;
    const candidate=structuredClone(q),p=candidate.reference.parameters;
    Object.assign(p,{widthM:nx*dx,heightM:ny*dy,thicknessM:nz*dz});
    candidate.reference.association={projectId:project.id,investigationId:e.id,modelId:e.modelId,revision:e.revision};
    await attach(candidate,'Studio evidence',e);return draft(candidate);
  }
  function result(r){
    assert(r?.schema==='groundsurf.thermal.d31.result.v1'&&r.status==='complete'&&r.engine?.FiPy==='4.0.3'&&/^[0-9a-f]{64}$/.test(r.requestSha256??''),'result');
    const q=draft(r.request),p=q.reference.parameters,g=r.grid,n=p.nx*p.ny,d=r.diagnostics;
    assert(q.approved&&q.salinityGkg===0&&g.nx===p.nx&&g.ny===p.ny&&g.dx===p.widthM/p.nx&&g.dy===p.heightM/p.ny&&g.thicknessM===p.thicknessM,'grid');
    for(const w of ['producer','injector'])assert(g.wells[w]===p[w+'I']+p.nx*p[w+'J'],'well');
    assert(Array.isArray(r.frames)&&r.frames.length>=2&&r.frames.length<=14&&Array.isArray(r.history)&&r.history.length>=p.steps&&r.history.length<=1800,'frames');
    let last=-1;
    for(const f of r.frames){assert(finite(f.timeS)&&f.timeS>last&&f.temperatureC.length===n&&f.pressureChangeBar.length===n,'shape');last=f.timeS;
      assert(f.temperatureC.every(v=>finite(v)&&v>=20&&v<=105)&&f.pressureChangeBar.every(v=>finite(v)&&p.initialPressurePa+v*1e5>=5e5&&p.initialPressurePa+v*1e5<=3e7),'domain');}
    assert(r.frames[0].timeS===0&&Math.abs(last-p.years*D3.YEAR)<.1,'duration');
    let prev=0,heat=0;
    for(const h of r.history){assert(Object.values(h).every(finite)&&h.timeS>prev&&h.massKgS>=0&&h.massKgS<=120&&h.producerBhpPa>0&&h.injectorBhpPa>0&&h.producerC>=20&&h.producerC<=105&&h.massResidualKgS>=0&&h.energyResidualW>=0&&h.massResidualKgS<=Math.max(1e-7,h.massKgS*2e-7)&&h.energyResidualW<=Math.max(.25,Math.abs(h.grossMW)*2)&&h.producerBhpPa<=h.producerCellPa&&h.injectorBhpPa>=h.injectorCellPa&&h.iterations>=1&&h.iterations<=20,'history');
      if(q.wellControl&&h.massKgS>1e-7)assert(q.wellControl.mode==='producer-floor'?h.producerBhpPa>=q.wellControl.targetPa-2:h.injectorBhpPa<=q.wellControl.targetPa+2,'well-control-residual');
      heat+=h.grossMW*(h.timeS-prev)/3.6e6;prev=h.timeS;assert(Math.abs(heat-h.cumulativeGWh)<1e-6,'energy');}
    assert(Math.abs(prev-last)<.1&&finite(d.maxCellMassResidualKgS)&&finite(d.maxCellEnergyResidualW)&&Number.isFinite(d.criterionC),'diagnostics');
    assert(['maxMassDriftKg','maxEnergyDriftJ','throughputKg','maxCellMassResidualKgS','maxCellEnergyResidualW'].every(k=>finite(d[k])&&d[k]>=0),'diagnostic-domain');
    assert(d.maxMassDriftKg<=Math.max(.1,d.throughputKg*2e-6)&&d.maxEnergyDriftJ<=Math.max(1e5,r.history.reduce((sum,h,i)=>sum+Math.abs(h.grossMW*1e6)*(h.timeS-(r.history[i-1]?.timeS||0)),0)*2e-6),'conservation');
    return r;
  }
  return {draft,linked,attach,fitProposal,linkGeometry,result,digest};
})();
