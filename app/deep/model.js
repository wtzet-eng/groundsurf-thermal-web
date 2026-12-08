'use strict';
const DeepModel = (() => {
  const fields = typeof module === 'undefined' ? DeepFields : require('./fields.js');
  const table = typeof module === 'undefined' ? DeepFluidTable : require('./fluid-table.js');
  const origins = ['unknown','measured','regional','interpreted','modelled','assumed'];
  const keys = ['kh','net','temp','sal','flow','cold','separation','pi','ii','prodSkin','injSkin','viscosityFactor'];
  const schema = 'groundsurf.thermal.open-loop.v1';
  const empty = () => ({schema, id:globalThis.crypto.randomUUID(), fields:{}, sensitivity:{}, evidence:null});
  const finite = Number.isFinite;
  function mdToM2(value) { return value * 9.869233e-16; }
  function permeability(value, unit) {
    if (!finite(value) || value <= 0 || !['D','mD','m²'].includes(unit)) throw Error('permeability');
    return unit === 'D' ? mdToM2(value*1000) : unit === 'mD' ? mdToM2(value) : value;
  }
  function checkValue(key,v) {
    const f=fields[key];
    if (!f || v===null) return false;
    if (f.options) return f.options.includes(v);
    if (!f.unit) return typeof v==='string' && v.trim().length>0 && v.length<=1200;
    return finite(v) && (f.min===null || v>=f.min) && (f.max===null || v<=f.max);
  }
  function validate(p) {
    if (p?.schema!==schema || typeof p.id!=='string' || !p.id.trim() || !p.fields || Array.isArray(p.fields) || typeof p.fields!=='object') throw Error('project');
    for (const [k,v] of Object.entries(p.fields)) {
      if (!Object.hasOwn(fields,k) || !v || !origins.includes(v.origin) || typeof v.source!=='string' ||
          (v.origin==='unknown' ? v.value!==null : !checkValue(k,v.value)) || v.source.length>2400) throw Error(k);
      if (!['unknown','assumed'].includes(v.origin) && !v.source.trim()) throw Error(k);
    }
    if (!p.sensitivity || typeof p.sensitivity!=='object' || Array.isArray(p.sensitivity)) throw Error('sensitivity');
    for (const [k,pair] of Object.entries(p.sensitivity)) {
      if (!keys.includes(k) || !Array.isArray(pair) || pair.length!==2 ||
        !pair.every(v=>k==='separation'?finite(v)&&v>0:checkValue(k,v)) || pair[1]<pair[0]) throw Error(k);
    }
    return p;
  }
  function fluid(p,t,s) {
    const indices=[], weights=[];
    for (const [i,v] of [p,t,s].entries()) {
      const axis=table.axes[i];
      if (!finite(v) || v<axis[0] || v>axis.at(-1)) return null;
      const j=axis.findIndex((x,n)=>n>0 && x>=v)-1;
      indices.push(j); weights.push((v-axis[j])/(axis[j+1]-axis[j]));
    }
    const result=[0,0,0], [,nt,ns]=table.axes.map(a=>a.length);
    for(let i=0;i<2;i++) for(let j=0;j<2;j++) for(let k=0;k<2;k++) {
      const row=table.rows[((indices[0]+i)*nt+indices[1]+j)*ns+indices[2]+k];
      const factor=[i,j,k].reduce((a,b,n)=>a*(b?weights[n]:1-weights[n]),1);
      row.forEach((v,n)=>result[n]+=v*factor);
    }
    return {rho:result[0],h:result[1],mu:result[2]};
  }
  function values(p) {
    validate(p);
    return Object.fromEntries(Object.entries(p.fields).filter(([,v])=>v.origin!=='unknown').map(([k,v])=>[k,v.value]));
  }
  function distance(v) {
    if (v.frame!=='metric' || !v.crs || /4326|CRS.?84|degrees?|stopnie|gradmaß/i.test(v.crs) ||
        ![v.prodX,v.prodY,v.injX,v.injY].every(finite)) return null;
    return Math.hypot(v.prodX-v.injX,v.prodY-v.injY);
  }
  function evaluate(v, spacing=distance(v)) {
    const r={separation:spacing}, known=(...a)=>a.every(finite);
    if(known(v.gross,v.fraction)) {
      if(v.net===undefined) v={...v,net:v.gross*v.fraction};
      else if(Math.abs(v.net/v.gross-v.fraction)>1e-6) {r.issue='thickness';return r;}
    }
    if(known(v.gross,v.net) && v.net<=v.gross) r.ntg=v.net/v.gross;
    if(known(v.kh,v.kv)) r.anisotropy=v.kv/v.kh;
    if (known(v.gross,v.net) && v.net>v.gross) {r.issue='thickness';return r;}
    if (known(v.temp,v.cold) && v.cold>v.temp) {r.issue='temperature';return r;}
    const get=(p,t)=>v.fluid==='NaCl'?fluid(p,t,v.sal):null;
    const hot=get(v.pressure,v.temp), surfaceHot=get(v.surfaceP,v.temp), surfaceCold=get(v.surfaceP,v.cold);
    const mean=get(v.pressure,(v.temp+v.cold)/2);
    if(hot) {r.rho=hot.rho;r.mu=hot.mu;}
    if(known(v.flow) && hot) r.mass=v.flow*hot.rho/3600;
    if(surfaceHot && surfaceCold) r.deltaH=(surfaceHot.h-surfaceCold.h)/1000;
    if(hot && surfaceCold && known(r.mass)) r.returnFlow=r.mass/surfaceCold.rho*3600;
    if(known(v.temp,v.approach,v.supply)) r.lift=Math.max(0,v.supply-(v.temp-v.approach));
    if(known(r.mass,r.deltaH)) r.grossMW=r.mass*r.deltaH/1000;
    if(known(r.mass,v.cp,v.temp,v.cold)) r.constantMW=r.mass*v.cp*(v.temp-v.cold)/1000;
    if(known(r.grossMW,v.hx)) r.usefulMW=r.grossMW*v.hx;
    if(r.lift>0 && known(r.usefulMW,v.cop)) {
      r.hpElectricMW=r.usefulMW/(v.cop-1);
      r.hpOutletMW=r.usefulMW+r.hpElectricMW;
    }
    const hours=8760*v.availability*v.util;
    if(known(hours,r.grossMW)) r.annualGross=r.grossMW*hours/1000;
    if(known(hours,r.usefulMW)) r.annualUseful=r.usefulMW*hours/1000;
    const kh=mdToM2(v.kh)*v.net;
    const hydraulicMu=mean?mean.mu*(v.viscosityFactor??1):null;
    if(mean && finite(kh)) r.transmissivity=kh*mean.rho*9.80665/hydraulicMu;
    const doublet=v.completion==='full' && v.boundary==='infinite' && known(v.net,v.prodDepth,v.injDepth,v.gross) &&
      Math.min(v.prodDepth,v.injDepth)>=v.gross && v.prodId && v.injId && v.prodId!==v.injId;
    if(v.hydraulics==='indices') {r.pi=v.pi;r.ii=v.ii;}
    if(v.hydraulics==='radial' && doublet && mean && finite(kh) && known(spacing,v.prodRadius,v.injRadius) && spacing>=20*Math.max(v.prodRadius,v.injRadius)) {
      for(const [role,id] of [['prod','pi'],['inj','ii']]) {
        const resistance=Math.log(spacing/v[role+'Radius'])+v[role+'Skin'];
        if(resistance>0) r[id]=2*Math.PI*kh*3600*1e5/(hydraulicMu*resistance);
      }
    }
    if(known(r.pi,v.flow)) r.productionBar=-v.flow/r.pi;
    if(known(v.pressure,r.productionBar) && v.pressure+r.productionBar/10<=0) r.issue='pressureLimit';
    if(known(r.ii,v.flow)) r.injectionBar=v.flow/r.ii;
    if(known(r.productionBar,r.injectionBar,v.flow,v.eff)) r.pumpKW=(r.injectionBar-r.productionBar)*1e5*v.flow/3600/v.eff/1000;
    if(known(r.pumpKW,hours)) r.annualElectric=r.pumpKW*hours/1000;
    if(doublet && v.hydraulics==='radial' && known(r.pi,r.ii,v.phi,v.rockC,v.flow) && v.flow>0 && mean && surfaceHot && surfaceCold && v.temp>v.cold) {
      const capacity=mean.rho*(surfaceHot.h-surfaceCold.h)/(v.temp-v.cold);
      const volume=Math.PI*spacing**2*v.net/3;
      r.travel=volume*v.phi/v.flow/8760;
      r.front=volume*(v.phi+(1-v.phi)*v.rockC*1e6/capacity)/v.flow/8760;
    }
    return r;
  }
  function sensitivity(p) {
    const v=values(p), ref=evaluate(v);
    return Object.entries(p.sensitivity).map(([key,[low,high]])=>{
      const indexTrial=key==='pi'||key==='ii';
      const reference=indexTrial?ref[key]:key==='separation'?ref.separation:key==='viscosityFactor'?(v.viscosityFactor??1):v[key];
      function run(x) {
        if(indexTrial) return evaluate({...v,hydraulics:'indices',pi:ref.pi,ii:ref.ii,[key]:x});
        return key==='separation'?evaluate(v,x):evaluate({...v,[key]:x});
      }
      return {key,low,reference,high,referenceResult:ref,lowResult:run(low),highResult:run(high)};
    });
  }
  return {empty,origins,keys,schema,validate,checkValue,values,evaluate,fluid,permeability,sensitivity,distance};
})();
if (typeof module!=='undefined') module.exports=DeepModel;
