'use strict';
(function(root){
const HEADER='borehole_id,x_m,y_m,collar_z_m,from_depth_m,to_depth_m,unit,source,crs,vertical_datum';
function csv(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>2*1024*1024)throw Error('csv size');
 const rows=[];let row=[],field='',quoted=false,closed=false;
 function push(){row.push(field);field='';closed=false}
 function line(){push();if(row.some(v=>v.trim()))rows.push(row);row=[];if(rows.length>2501)throw Error('rows')}
 text=text.replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){field+='"';i++}else if(ch==='"'){quoted=false;closed=true}else field+=ch;continue}
 if(ch===',')push();else if(ch==='\r'||ch==='\n'){line();if(ch==='\r'&&text[i+1]==='\n')i++}else if(ch==='"'&&!field&&!closed)quoted=true;else{if(closed||ch==='"')throw Error('quote');field+=ch}}
 if(quoted)throw Error('quote');if(row.length||field||closed)line();
 const keys=(rows.shift()||[]).map(x=>x.trim().toLowerCase()),required=HEADER.split(',');
 if(keys.length!==required.length||new Set(keys).size!==keys.length||required.some(k=>!keys.includes(k))||!rows.length)throw Error('header');
 const logs=new Map();let crs,datum;
 const num=x=>{if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(x.trim()))throw Error('number');const n=Number(x);if(!Number.isFinite(n)||Math.abs(n)>1e8)throw Error('number');return n};
 const str=(v,max)=>{v=v.trim();if(!v||v.length>max||/[\x00-\x1f]/.test(v))throw Error('text');return v};
 for(const row of rows){if(row.length!==keys.length)throw Error('columns');const v=Object.fromEntries(keys.map((k,i)=>[k,row[i]])),id=str(v.borehole_id,100),x=num(v.x_m),y=num(v.y_m),z=num(v.collar_z_m),from=num(v.from_depth_m),to=num(v.to_depth_m),unit=str(v.unit,100),source=str(v.source,500),c=str(v.crs,120),d=str(v.vertical_datum,120);
 if(from<0||to<=from||to>15000)throw Error('depth');if(crs&&(c!==crs||d!==datum))throw Error('mixed datum');crs=c;datum=d;
 if(!logs.has(id)){if(logs.size>=100)throw Error('logs');logs.set(id,{id,x,y,z,intervals:[]})}const log=logs.get(id);if(log.x!==x||log.y!==y||log.z!==z)throw Error('collar');log.intervals.push({from,to,unit,source})}
 for(const log of logs.values()){log.intervals.sort((a,b)=>a.from-b.from||a.to-b.to);for(let i=1;i<log.intervals.length;i++)if(log.intervals[i].from<log.intervals[i-1].to)throw Error('overlap')}
 return {crs,datum,logs:[...logs.values()]};
}
function effective(log,assignments,depth){
 if(!log||!Array.isArray(assignments)||assignments.length!==log.intervals.length||!Number.isFinite(depth)||depth<=0)throw Error('profile');
 let cursor=0,k=0,c=0,inv=0;
 for(let i=0;i<log.intervals.length;i++){const l=log.intervals[i];if(l.from>=depth)break;const end=Math.min(l.to,depth);if(l.from!==cursor)throw Error('gap');const a=assignments[i];if(!a||!Number.isFinite(a.k)||a.k<.2||a.k>8||!Number.isFinite(a.c)||a.c<.5||a.c>5||!['assumed','interpreted','measured'].includes(a.status)||typeof a.reference!=='string'||!a.reference.trim()||a.reference.length>500)throw Error('properties');
 const h=end-l.from;k+=h*a.k;c+=h*a.c;inv+=h/a.k;cursor=end;
 }if(cursor!==depth)throw Error('coverage');
 return {k:k/depth,c:c/depth,harmonicK:depth/inv};
}
const api={HEADER,csv,effective};if(typeof module!=='undefined')module.exports=api;else root.Geology=api;
})(globalThis);
