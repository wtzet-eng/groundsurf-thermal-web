'use strict';
(function(root){
const source='Andújar Márquez, Martínez Bohórquez & Gómez Melgar (2016), Sensors 16(3), 306, Table 1, https://doi.org/10.3390/s16030306';
const rows=[
 ['sand-dry',.3,.4,.55,1.6],['sand-saturated',1.7,2.4,5,2.9],
 ['clay-silt-dry',.4,.5,1,1.6],['clay-silt-saturated',.9,1.7,2.3,3.4],
 ['sandstone',1.3,2.3,5.1,2.8],['limestone',2.5,2.8,4,2.4],
 ['granite',2.1,3.4,4.1,3],['peat',.2,.4,.7,3.8]
];
const entries=Object.freeze(rows.map(([id,min,typ,max,c])=>Object.freeze({id,min,typ,max,c})));
function assign(id,scenario){
 const m=entries.find(x=>x.id===id);
 if(!m||!['min','typ','max'].includes(scenario))throw Error('material');
 return {k:m[scenario],c:m.c,status:'assumed',reference:source+'; material='+id+'; conductivity='+scenario+'; heat capacity=tabulated value; library=1'};
}
const api={source,entries,assign};if(typeof module!=='undefined')module.exports=api;else root.Materials=api;
})(globalThis);
