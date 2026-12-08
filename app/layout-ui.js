'use strict';
(function(root){
let ready=false,transform=null;
const defaults={enabled:false,raw:Layout.header+'\n',crs:'LOCAL_METRES',source:''};
function state(){return {enabled:$('layout-enabled').checked,raw:$('layout-raw').value,crs:$('layout-crs').value,source:$('layout-source').value}}
function validateState(v){if(v===undefined)return;if(!v||typeof v.enabled!=='boolean'||typeof v.raw!=='string'||v.raw.length>20000||typeof v.crs!=='string'||v.crs.length>60||typeof v.source!=='string'||v.source.length>500)throw Error('layout draft')}
function restore(v){validateState(v);const x=v||defaults;$('layout-enabled').checked=x.enabled;for(const k of ['raw','crs','source'])$('layout-'+k).value=x[k];refresh();}
function geometry(){const v=state();return v.enabled?Layout.parse(v.raw,v.crs,v.source,$('fls-burial').valueAsNumber):FieldUI.state().geometry}
function sn(tag,attrs,txt){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;return e}
function refresh(){
 if(!ready)return;const svg=$('layout-plan');svg.replaceChildren();transform=null;$('layout-export').disabled=true;$('layout-summary').textContent='';
 const v=state();$('layout-controls').hidden=!v.enabled;
 if(!v.enabled)return;
 let f;try{f=geometry()}catch{$('layout-summary').textContent=t('layoutInvalid');return}
 $('layout-export').disabled=false;
 const b=f.boreholes,xx=b.map(a=>a.x),yy=b.map(a=>a.y),xmin=Math.min(...xx),xmax=Math.max(...xx),ymin=Math.min(...yy),ymax=Math.max(...yy),span=Math.max(10,xmax-xmin,ymax-ymin),pad=span*.25;
 const scale=Math.min(560/(xmax-xmin+2*pad),220/(ymax-ymin+2*pad)),cx=(xmin+xmax)/2,cy=(ymin+ymax)/2;
 const x=a=>320+(a-cx)*scale,y=a=>145-(a-cy)*scale;transform={cx,cy,scale};
 svg.append(sn('rect',{x:1,y:1,width:638,height:288,fill:'none',stroke:'#777'}));
 for(const a of b){svg.append(sn('circle',{cx:x(a.x),cy:y(a.y),r:5,fill:'#91b6d3',stroke:'#444'}),sn('text',{x:x(a.x)+8,y:y(a.y)-7,fill:'currentColor','font-size':12},a.id));}
 const bar=Math.pow(10,Math.floor(Math.log10(span/3)));svg.append(sn('line',{x1:20,x2:20+bar*scale,y1:270,y2:270,stroke:'currentColor','stroke-width':2}),sn('text',{x:20,y:262,fill:'currentColor','font-size':12},bar+' m'));
 let min=Infinity;for(let i=0;i<b.length;i++)for(let j=0;j<i;j++)min=Math.min(min,Math.hypot(b[i].x-b[j].x,b[i].y-b[j].y));
 const q=Layout.lengths({},f);$('layout-summary').textContent=t('layoutCount')+': '+q.count+' · '+t('layoutActive')+': '+fmt(q.active,1)+' · '+t('layoutDrilled')+': '+fmt(q.drilled,1)+' · '+t('layoutMin')+': '+(Number.isFinite(min)?fmt(min,2):'—');
}
function change(){refresh();FLSUI.refresh()}
function init(){
 ready=true;restore();
 for(const k of ['enabled','raw','crs','source'])$('layout-'+k).addEventListener('input',change);
 $('layout-seed').addEventListener('click',()=>{try{const g=project().inputs,f=FieldUI.state().geometry,holes=[];for(let i=0;i<f.rows;i++)for(let j=0;j<f.cols;j++)holes.push({id:'B'+(holes.length+1),x:j*f.spacing,y:i*f.spacing,depth:g.depth,drilledDepth:g.drilledDepth});$('layout-crs').value='LOCAL_METRES';$('layout-source').value='User-edited rectangular starting layout';$('layout-raw').value=Layout.csv({schema:Layout.schema,kind:'explicit',crs:'LOCAL_METRES',source:$('layout-source').value,boreholes:holes});change()}catch{ $('layout-summary').textContent=t('layoutInvalid')}});
 $('layout-file').addEventListener('change',async()=>{try{const f=$('layout-file').files[0];if(!f||f.size>20000)throw Error();const raw=await f.text();$('layout-raw').value=raw;$('layout-source').value=f.name.slice(0,500);change()}catch{$('layout-summary').textContent=t('layoutInvalid')}finally{$('layout-file').value=''}});
 $('layout-export').addEventListener('click',()=>{try{const blob=new Blob([Layout.csv(geometry())],{type:'text/csv'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='groundsurf-borefield-layout.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch{}});
 $('layout-plan').addEventListener('click',e=>{if(!transform)return;try{const f=geometry(),b=f.boreholes,svg=$('layout-plan'),p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const s=p.matrixTransform(svg.getScreenCTM().inverse()),g=project().inputs,{cx,cy,scale}=transform;let id=1;while(b.some(a=>a.id==='B'+id))id++;
 b.push({id:'B'+id,x:Math.round((cx+(s.x-320)/scale)*100)/100,y:Math.round((cy-(s.y-145)/scale)*100)/100,depth:g.depth,drilledDepth:g.drilledDepth});const v=Layout.validate(f,$('fls-burial').valueAsNumber);$('layout-raw').value=Layout.csv(v);change()}catch{$('layout-summary').textContent=t('layoutInvalid')}});
}
root.LayoutUI={state,validateState,restore,geometry,refresh,init};
})(globalThis);
