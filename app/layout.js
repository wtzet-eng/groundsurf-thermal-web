'use strict';
(function(root){
const schema='groundsurf.thermal.layout.v1',header='borehole_id,x_m,y_m,active_length_m,drilled_depth_m';
const n=(x,a,b)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw Error('layout number');return x};
function validate(v,burial=0){
 if(!v||v.kind!=='explicit'||v.schema!==schema||typeof v.crs!=='string'||!(/^(LOCAL_METRES|EPSG:(258(?:2[8-9]|3[0-8])|32[67](?:0[1-9]|[1-5][0-9]|60)))$/.test(v.crs))||typeof v.source!=='string'||!v.source.trim()||v.source.length>500||/[\x00-\x1f]/.test(v.source)||!Array.isArray(v.boreholes)||v.boreholes.length<1||v.boreholes.length>36)throw Error('layout contract');
 n(burial,0,20);const ids=new Set(),holes=[];
 for(const a of v.boreholes){if(!a||typeof a.id!=='string'||! /^[A-Za-z0-9_-]{1,60}$/.test(a.id)||ids.has(a.id))throw Error('layout ID');ids.add(a.id);
 const b={id:a.id,x:n(a.x,-1e8,1e8),y:n(a.y,-1e8,1e8),depth:n(a.depth,30,200),drilledDepth:n(a.drilledDepth,30,250)};
 if(b.depth+burial>b.drilledDepth+1e-9)throw Error('layout drilling depth');
 for(const c of holes){const d=Math.hypot(b.x-c.x,b.y-c.y);if(d<2||d>1000)throw Error('layout separation');}holes.push(b);}
 return {schema,kind:'explicit',crs:v.crs,source:v.source,boreholes:holes};
}
function parse(raw,crs,source,burial=0){
 if(typeof raw!=='string'||raw.length>20000)throw Error('layout CSV size');
 const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/);if(lines.shift()!==header||lines.length>36)throw Error('layout CSV header');
 const num=s=>{if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s))throw Error('layout CSV number');return Number(s)};
 const boreholes=lines.map(line=>{const a=line.split(',').map(s=>s.trim());if(a.length!==5)throw Error('layout CSV columns');return {id:a[0],x:num(a[1]),y:num(a[2]),depth:num(a[3]),drilledDepth:num(a[4])}});
 return validate({schema,kind:'explicit',crs,source,boreholes},burial);
}
function csv(v){return [header,...validate(v).boreholes.map(b=>[b.id,b.x,b.y,b.depth,b.drilledDepth].join(','))].join('\n')+'\n'}
function lengths(g,f){return f.kind==='explicit'?{count:f.boreholes.length,active:f.boreholes.reduce((s,b)=>s+b.depth,0),drilled:f.boreholes.reduce((s,b)=>s+b.drilledDepth,0)}:{count:f.rows*f.cols,active:g.depth*f.rows*f.cols,drilled:g.drilledDepth*f.rows*f.cols}}
function reference(g,f,e){if(f.kind==='explicit'&&e.origin!=='user-entered-unverified'&&(!f.boreholes.every(b=>b.depth===g.depth)||g.burialDepthM!==0&&e.origin==='user-approved-reference-homogenization'))throw Error('review depth-dependent evidence');}
const api={schema,header,validate,parse,csv,lengths,reference};if(typeof module!=='undefined')module.exports=api;else root.Layout=api;
})(globalThis);
