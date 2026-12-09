'use strict';
(function(root){
const S=typeof module!=='undefined'?require('./seasonal'):root.Seasonal;
const B=typeof module!=='undefined'?require('./borefield'):root.Borefield;
const L=typeof module!=='undefined'?require('./layout'):root.Layout;
const P=typeof module!=='undefined'?require('./spatial'):root.Spatial;
const Site=typeof module!=='undefined'?require('./site-link'):root.SiteLink;
function n(x,min,max,integer=false){if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max||(integer&&!Number.isInteger(x)))throw Error('input');return x;}
function request(p){
 if(!p||p.schema!=='groundsurf.thermal.fls-request.v1'||p.approved!==true||p.evidence?.sharedGroundAssumption!==true||typeof p.site!=='string'||p.site.length>200||!(typeof module!=='undefined'?require('./profiles'):root.Rules).known(p.jurisdiction))throw Error('review');
 const g=p.ground,limits={depth:[30,200],drilledDepth:[30,250],burialDepthM:[0,20],k:[.2,8],c:[.5,5],radius:[.04,.2],rb:[.02,.5],t0:[-5,35]};
 const ground=Object.fromEntries(Object.entries(limits).map(([k,v])=>[k,n(g[k],...v)]));
 if(ground.depth+ground.burialDepthM>ground.drilledDepth+1e-9)throw Error('burial');
 let geometry;if(p.geometry.kind==='explicit'){geometry=L.validate(p.geometry,ground.burialDepthM);L.reference(ground,geometry,p.evidence)}else{if(p.geometry.kind!==undefined)throw Error('geometry kind');B.geometry(p.geometry);geometry={rows:p.geometry.rows,cols:p.geometry.cols,spacing:p.geometry.spacing};}
 const profile=S.validate(p.profile),result={schema:p.schema,site:p.site,jurisdiction:p.jurisdiction,approved:true,years:n(p.years,1,50,true),ground,geometry,profile,evidence:p.evidence};
 if(p.spatialDetails!==undefined){if(typeof p.spatialDetails!=='boolean')throw Error('spatial flag');if(p.spatialDetails){if(geometry.kind!=='explicit'||geometry.boreholes.length>12||result.years>25)throw Error('spatial limit');result.spatialDetails=true;}}
 if(p.spatialContext!=null){const v=Site.validate(p.spatialContext);if(v.name!==p.site||v.jurisdiction!==p.jurisdiction)throw Error('site mismatch');result.spatialContext=v;}
 if(p.peaks!==undefined){if(!Array.isArray(p.peaks)||p.peaks.length>2)throw Error('peaks');const modes=new Set(),months=new Set(),loads=S.calculate(profile).months;
 result.peaks=p.peaks.map(v=>{const mode=v.mode,month=n(v.month,1,12,true),hours=n(v.hours,1,168,true),groundKW=n(v.groundKW,.01,1000);
 if(!['heating','cooling'].includes(mode)||modes.has(mode)||months.has(month))throw Error('peak mode');
 modes.add(mode);months.add(month);const m=loads[month-1],energy=mode==='heating'?m.extractionKWh:m.rejectionKWh;
 // February uses the shortest month over the full horizon.
 let minHours=Infinity;for(let y=profile.year;y<profile.year+result.years;y++)minHours=Math.min(minHours,new Date(Date.UTC(y,month,0)).getUTCDate()*24);
 if(groundKW*hours>energy+1e-8||groundKW<energy/minHours||ground.k/(ground.c*1e6)*hours*3600/ground.radius**2<5)throw Error('peak energy or domain');
 return {mode,month,hours,groundKW};});if(!result.peaks.length)delete result.peaks;}
 return result;
}
function stable(x){if(Array.isArray(x))return '['+x.map(stable).join(',')+']';if(x&&typeof x==='object')return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';return JSON.stringify(x);}
function validateResult(r,p){
 if(!r||r.schema!=='groundsurf.thermal.fls-result.v1'||r.status!==((p.peaks||[]).length?'peak-screening-only':'monthly-screening-only')||r.engine?.name!=='pygfunction'||r.engine?.version!=='2.3.1'||r.engine?.boundary!=='UHTR'||(p.geometry.kind==='explicit'&&r.engine?.method!=='detailed')||stable(request(r.request))!==stable(request(p)))throw Error('result mismatch');
 const len=p.years*12,months=r.months,annual=r.annual;
 if(!Array.isArray(months)||months.length!==len||!Array.isArray(annual)||annual.length!==p.years)throw Error('length');
 const near=(a,b)=>{if(!Number.isFinite(a)||Math.abs(a-b)>1e-7*Math.max(1,Math.abs(b)))throw Error('result consistency')};
 for(let i=0;i<len;i++){
 const m=months[i],year=p.profile.year+Math.floor(i/12),month=i%12+1;
 if(m.year!==year||m.month!==month)throw Error('calendar');
 const h=new Date(Date.UTC(year,month,0)).getUTCDate()*24,load=p.profile.months[month-1],e=p.profile.efficiency;
 const ext=load.spaceHeatingKWh*(1-1/e.heatingCOP)+load.dhwKWh*(1-1/e.dhwCOP),rej=load.coolingKWh*(1+1/e.coolingEER),net=ext-rej,q=net*1000/(h*L.lengths(p.ground,p.geometry).active);
 near(m.hours,h);near(m.extractionKWh,ext);near(m.rejectionKWh,rej);near(m.netExtractionKWh,net);near(m.meanNetGroundKW,net/h);near(m.qWPerM,q);
 if(!Number.isFinite(m.wallMeanC)||!Number.isFinite(m.fluidMeanC))throw Error('temperature');
 const peak=(p.peaks||[]).find(v=>v.month===month);
 const length=L.lengths(p.ground,p.geometry).active;
 let endQ=q;
 if(peak){endQ=peak.groundKW*(peak.mode==='heating'?1:-1)*1000/length;const rem=h-peak.hours,pre=(net*1000-endQ*length*peak.hours)/(rem*length);
 if(m.peakMode!==peak.mode)throw Error('peak mode');near(m.prePeakHours,rem);near(m.prePeakQWPerM,pre);
 if(!Number.isFinite(m.prePeakWallMeanC)||!Number.isFinite(m.prePeakFluidMeanC))throw Error('peak temperature');
 near(m.prePeakFluidMeanC,m.prePeakWallMeanC-pre*p.ground.rb);}
 if((p.peaks||[]).length){near(m.endQWPerM,endQ);if(!peak&&m.peakMode!==null)throw Error('unexpected peak');}
 near(m.fluidMeanC,m.wallMeanC-endQ*p.ground.rb);
 }
 for(let i=0;i<p.years;i++){const a=annual[i],rows=months.slice(12*i,12*(i+1));if(a.year!==p.profile.year+i)throw Error('year');near(a.minMonthlyEndFluidC,Math.min(...rows.map(x=>x.fluidMeanC)));near(a.maxMonthlyEndFluidC,Math.max(...rows.map(x=>x.fluidMeanC)));near(a.netExtractionKWh,rows.reduce((s,x)=>s+x.netExtractionKWh,0))}
 near(r.summary.minMonthlyEndFluidC,Math.min(...months.map(m=>m.fluidMeanC)));near(r.summary.maxMonthlyEndFluidC,Math.max(...months.map(m=>m.fluidMeanC)));near(r.summary.finalMonthlyEndFluidC,months.at(-1).fluidMeanC);
 P.validate(r,p,near);
 return r;
}
const api={request,stable,validateResult};if(typeof module!=='undefined')module.exports=api;else root.FLS=api;
})(globalThis);
