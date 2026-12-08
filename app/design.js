'use strict';
(function(root){
const layout=typeof module==='object'?require('./layout'):root.Layout;
const fls=typeof module==='object'?require('./fls'):root.FLS;
function check(ok,msg){if(!ok)throw Error(msg)}
const finite=Number.isFinite;
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function polygon(r){
 check(Array.isArray(r)&&r.length>=4&&r.length<=65&&r.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>finite(x)&&Math.abs(x)<=1e8)),'polygon');
 check(r[0].every((x,i)=>x===r.at(-1)[i]),'closed ring');
 const pts=r.slice(0,-1), sign=Math.sign(cross(...pts.slice(0,3)));
 check(sign!==0,'degenerate polygon');
 pts.forEach((a,i)=>{const j=(i+1)%pts.length;pts.forEach((p,k)=>{if(k!==i&&k!==j)check(sign*cross(a,pts[j],p)>0,'simple strictly convex polygons only')})});
 return sign===1?r:[...r].reverse();
}
function regions(fc,crs){
 if(fc==null)return [];
 check(crs.startsWith('EPSG:')&&fc.type==='FeatureCollection'&&fc.coordinateSystem===crs&&!fc.crs&&Array.isArray(fc.features)&&fc.features.length<=25,'projected CRS mismatch');
 let boundaries=0;
 return fc.features.map(f=>{const role=f.properties?.role;
 check(f.type==='Feature'&&['boundary','exclusion'].includes(role)&&f.geometry?.type==='Polygon'&&f.geometry.coordinates.length===1,'polygon role');
 if(role==='boundary')check(++boundaries===1,'one installation boundary');
 return {role,ring:polygon(f.geometry.coordinates[0])};
 });
}
const defaults={minSpacing:2,setback:0,maxDepth:250,maxDrilling:3000,perMetre:null,perHole:null,currency:'EUR',objectives:['drilled','cost','low','interference','spread'],low:null,high:null,fixed:[],site:null};
function rules(v,g){
 check(v&&Object.keys(v).every(k=>Object.hasOwn(defaults,k)),'unknown constraint');
 const r={...defaults,...v};
 for(const k of ['minSpacing','setback','maxDepth','maxDrilling'])check(finite(r[k])&&r[k]>=0&&r[k]<=1e9,k);
 check([r.perMetre,r.perHole].every(x=>x===null||finite(x)&&x>=0&&x<=1e9),'cost rate');
 check(Array.isArray(r.objectives)&&r.objectives.length>0&&r.objectives.length<=6&&r.objectives.every(k=>['drilled','cost','low','high','interference','spread'].includes(k)),'objectives');
 check([r.low,r.high].every(x=>x===null||finite(x))&&(r.low===null||r.high===null||r.low<=r.high),'temperature range');
 check(/^[A-Z]{3}$/.test(r.currency)&&Array.isArray(r.fixed)&&r.fixed.every(id=>g.boreholes.some(b=>b.id===id)),'fixed ID or currency');
 regions(r.site,g.crs);return r;
}
function issues(g,base,r){
 const errors=new Set(),holes=g.boreholes, zones=regions(r.site,base.crs);
 for(const id of r.fixed){
 const a=holes.find(h=>h.id===id),b=base.boreholes.find(h=>h.id===id);
 if(!a||['x','y','depth','drilledDepth'].some(k=>a[k]!==b[k]))errors.add('fixed '+id);
 }
 holes.forEach((h,i)=>{
 if(h.drilledDepth>r.maxDepth)errors.add('maxDepth '+h.id);
 for(const k of holes.slice(0,i))if(Math.hypot(k.x-h.x,k.y-h.y)<r.minSpacing)errors.add('minSpacing '+k.id+' / '+h.id);
 for(const {role,ring} of zones){
 let inside=true,distance=Infinity;
 for(let j=1;j<ring.length;j++){const a=ring[j-1],b=ring[j],dx=b[0]-a[0],dy=b[1]-a[1];
 inside=inside&&cross(a,b,[h.x,h.y])>=0;
 const t=Math.max(0,Math.min(1,((h.x-a[0])*dx+(h.y-a[1])*dy)/(dx*dx+dy*dy)));
 distance=Math.min(distance,Math.hypot(h.x-a[0]-t*dx,h.y-a[1]-t*dy));}
 if((role==='boundary'?!inside:inside)||distance<r.setback)errors.add(role+' '+h.id);
 }
 });
 if(layout.lengths({},g).drilled>r.maxDrilling)errors.add('maxDrilling');
 return [...errors];
}
function generate(base,r){
 const mean=k=>base.boreholes.reduce((s,b)=>s+b[k],0)/base.boreholes.length;
 const free=base.boreholes.filter(b=>!r.fixed.includes(b.id)),meanDepth=free.reduce((s,b)=>s+b.depth,0)/Math.max(1,free.length);
 return ['original','spread','redistribute','shorter'].map(id=>{
 const g=structuredClone(base);
 for(const h of g.boreholes){if(r.fixed.includes(h.id))continue;
 if(id==='spread'){h.x+=(h.x-mean('x'))*.35;h.y+=(h.y-mean('y'))*.35}
 const delta=id==='redistribute'?meanDepth-h.depth:id==='shorter'?-Math.min(10,h.depth-30):0;
 h.depth+=delta;h.drilledDepth+=delta;}
 if(id!=='original')g.source=id+' from '+base.source.slice(0,450);
 return {id,name:id,geometry:g,result:null};
 });
}
function request(study,item){return fls.request({...study.base,geometry:item.geometry,spatialDetails:true})}
function validate(s){
 check(s?.schema==='groundsurf.thermal.design.v1','design schema');
 const base=fls.request(s.base);check(base.spatialDetails===true&&base.geometry.kind==='explicit','individual request');
 s.rules=rules(s.rules,base.geometry);
 check(Array.isArray(s.items)&&s.items.length>=1&&s.items.length<=8&&s.items[0].id==='original'&&fls.stable(s.items[0].geometry)===fls.stable(base.geometry),'original');
 const ids=new Set();
 for(const a of s.items){check(typeof a.name==='string'&&a.name.trim()&&a.name.length<=100&&/^[a-z0-9-]{1,60}$/.test(a.id)&&!ids.has(a.id)&&a.geometry.crs===base.geometry.crs,'candidate');ids.add(a.id);const req=request(s,a);if(a.result)fls.validateResult(a.result,req)}
 return s;
}
function metrics(item,r){
 const series=item.result.spatialResponse.boreholes;
 const cold=series.map(b=>Math.min(...b.fluidC)),low=Math.min(...cold),high=Math.max(...series.map(b=>Math.max(...b.fluidC)));
 const interference=Math.max(...series.map(b=>Math.max(...b.neighbourCoolingK.map(Math.abs))));
 const spread=Math.max(...series[0].fluidC.map((_,i)=>Math.max(...series.map(b=>b.fluidC[i]))-Math.min(...series.map(b=>b.fluidC[i]))));
 const {active,drilled,count}=layout.lengths({},item.geometry);
 return {low,high,interference,spread,active,drilled,cost:r.perMetre===null||r.perHole===null?null:drilled*r.perMetre+count*r.perHole,worst:series[cold.indexOf(low)].id,thermal:(r.low===null||low>=r.low)&&(r.high===null||high<=r.high)};
}
function frontier(rows,objectives=defaults.objectives){
 const valid=rows.filter(v=>v.thermal),axes=objectives.filter(k=>valid.every(v=>Number.isFinite(v[k]))),values=v=>axes.map(k=>k==='low'?-v.low:v[k]);
 return valid.filter(v=>!valid.some(w=>{const a=values(w),b=values(v);return a.every((x,i)=>x<=b[i])&&a.some((x,i)=>x<b[i])})).map(v=>v.id);
}
const api={rules,defaults,generate,issues,regions,metrics,frontier,validate,request};
if(typeof module==='object')module.exports=api;else root.Design=api;
})(globalThis);
