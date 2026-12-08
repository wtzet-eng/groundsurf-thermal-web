'use strict';
const DeepExchange = (() => {
  const category = {top:'interpretation',base:'interpretation',surface:'interpretation',fault:'interpretation',
    zone:'interpretation',grid:'geometry',porosity:'property',permeability:'property',conductivity:'property',
    heatCapacity:'property',temperature:'property',pressure:'property',realisation:'realisation',
    observation:'evidence',simulation:'result'};
  const units={top:['m'],base:['m'],surface:['m'],fault:['m'],grid:['m'],zone:['1'],porosity:['1'],
    permeability:['mD','D','m²'],conductivity:['W/(m K)'],heatCapacity:['MJ/(m³ K)'],
    temperature:['°C','K'],pressure:['MPa','Pa','bar'],realisation:['1']};
  const text=v=>typeof v==='string' && v.trim().length>0 && v.length<=2400;
  const triple=v=>Array.isArray(v) && v.length===3 && v.every(Number.isFinite);
  function validate(c) {
    if(c?.schema!=='groundsurf.reservoir-evidence.v1' || ![c.id,c.modelId,c.revision,c.crs,c.verticalDatum].every(text) ||
       c.xyUnit!=='m' || c.zUnit!=='m' || !['depth-down','elevation-up'].includes(c.zAxis) ||
       !Array.isArray(c.objects) || c.objects.length>5000) throw Error('contract');
    const seen=new Map();
    for(const o of c.objects) {
      if(!o || !text(o.id) || seen.has(o.id) || !Object.hasOwn(category,o.kind) || category[o.kind]!==o.category ||
        !text(o.unit) || (units[o.kind] && !units[o.kind].includes(o.unit)) ||
        !['measured','regional','interpreted','modelled','assumed','unknown'].includes(o.provenance?.origin) ||
        !text(o.provenance?.source) || !(o.uncertainty===null || text(o.uncertainty)) ||
        !Array.isArray(o.dependsOn) || !o.dependsOn.every(text)) throw Error('object');
      seen.set(o.id,o);
    }
    const seenPath=new Set(),done=new Set();
    function visit(id) {
      if(done.has(id)) return;
      if(seenPath.has(id) || !seen.has(id)) throw Error('dependency');
      seenPath.add(id);seen.get(id).dependsOn.forEach(visit);seenPath.delete(id);done.add(id);
    }
    for(const o of c.objects) {
      visit(o.id);
      if(o.kind==='grid' && !(o.order==='x-fastest' && triple(o.origin) && triple(o.spacing) && o.spacing.every(n=>n>0) &&
          triple(o.cells) && o.cells.every(n=>Number.isSafeInteger(n)&&n>0))) throw Error('grid');
      if(o.kind==='grid' && !(Array.isArray(o.status) && o.status.length===o.cells.reduce((a,b)=>a*b,1) &&
          o.status.every(s=>['active','unsupported','ambiguous','fault-review'].includes(s)))) throw Error('cell status');
      if(o.kind==='observation' && !triple(o.xyz)) throw Error('observed coordinate');
      if(['surface','top','base','fault'].includes(o.kind) &&
        !(Array.isArray(o.vertices) && o.vertices.length>=3 && o.vertices.every(triple) && Array.isArray(o.triangles) &&
          o.triangles.length>0 && o.triangles.every(t=>triple(t)&&new Set(t).size===3&&t.every(i=>Number.isInteger(i)&&i>=0&&i<o.vertices.length)))) throw Error('mesh');
      if(['property','result'].includes(o.category) || o.kind==='zone') {
        const grid=seen.get(o.gridId);
        if(grid?.kind!=='grid' || !o.dependsOn.includes(o.gridId) || !Array.isArray(o.values) ||
          o.values.length!==grid.cells.reduce((a,b)=>a*b,1) || !o.values.every((v,i)=>v===null || (Number.isFinite(v) && grid.status[i]==='active' &&
            (o.kind!=='porosity' || (v>=0 && v<=1)) && (o.kind!=='permeability' || v>=0)))) throw Error('property');
      }
    }
    return c;
  }
  return {validate};
})();
if(typeof module!=='undefined') module.exports=DeepExchange;
