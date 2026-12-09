'use strict';
(function(root){
function validate(p){
 if(!p||Object.keys(p).sort().join(',')!=='crs,geometry,id,jurisdiction,name,schema'||p.schema!=='groundsurf.thermal.site.v1'||p.crs!=='EPSG:4326'||typeof p.id!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(p.id)||typeof p.name!=='string'||!p.name.trim()||p.name.length>200||/[\x00-\x1f]/.test(p.name)||!(typeof module!=='undefined'?require('./profiles'):root.Rules).known(p.jurisdiction))throw Error('site contract');
 const g=p.geometry;if(!g||Object.keys(g).sort().join(',')!=='coordinates,type')throw Error('geometry');
 const point=v=>{if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)||Math.abs(v[0])>180||Math.abs(v[1])>90)throw Error('coordinates');};
 if(g.type==='Point')point(g.coordinates);
 else if(g.type==='Polygon'){
 if(!Array.isArray(g.coordinates)||g.coordinates.length<1||g.coordinates.length>32)throw Error('polygon');
 let count=0;for(const ring of g.coordinates){if(!Array.isArray(ring)||ring.length<4||JSON.stringify(ring[0])!==JSON.stringify(ring.at(-1)))throw Error('ring');count+=ring.length;if(count>10000)throw Error('vertices');ring.forEach(point);}
 }else throw Error('geometry type');
 return JSON.parse(JSON.stringify(p));
}
const api={validate};if(typeof module!=='undefined')module.exports=api;else root.SiteLink=api;
})(globalThis);
