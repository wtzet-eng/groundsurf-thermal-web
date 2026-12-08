'use strict';
(function(root){
let current=null,selected=0,hole=0,initialized=false;
function sn(tag,attrs,txt){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(txt!==undefined)e.textContent=txt;return e}
function stepName(s){const labels={'pre-peak':'spatialPre',heating:'spatialHeat',cooling:'spatialCool',monthly:'spatialMonthly'};return s.year+'-'+String(s.month).padStart(2,'0')+' · '+t(labels[s.kind]);}
function plot(){
 if(!current)return;const r=current,v=r.spatialResponse,pts=r.request.geometry.boreholes,h=v.boreholes[hole],s=v.steps[selected],svg=$('spatial-plan'),chart=$('spatial-history');svg.replaceChildren();chart.replaceChildren();
 const temps=v.boreholes.map(b=>b.fluidC[selected]),lo=Math.min(...temps),hi=Math.max(...temps),xx=pts.map(b=>b.x),yy=pts.map(b=>b.y),xmin=Math.min(...xx),xmax=Math.max(...xx),ymin=Math.min(...yy),ymax=Math.max(...yy),span=Math.max(10,xmax-xmin,ymax-ymin),pad=span*.25,scale=Math.min(560/(xmax-xmin+2*pad),210/(ymax-ymin+2*pad)),cx=(xmin+xmax)/2,cy=(ymin+ymax)/2;
 for(let j=0;j<pts.length;j++){const b=pts[j],val=temps[j],f=hi===lo?.5:(val-lo)/(hi-lo),x=320+(b.x-cx)*scale,y=140-(b.y-cy)*scale,color='rgb('+Math.round(75+160*f)+','+Math.round(155-15*f)+','+Math.round(220-135*f)+')';const g=sn('g',{role:'button',tabindex:'0','aria-label':b.id+' '+fmt(val)+' °C'});g.append(sn('circle',{cx:x,cy:y,r:8,fill:color,stroke:j===hole?'currentColor':'#555','stroke-width':j===hole?3:1}),sn('text',{x:x+12,y:y-8,fill:'currentColor','font-size':12},b.id+' '+fmt(val)+'°C'));const pick=()=>{hole=j;$('spatial-hole').value=j;plot()};g.addEventListener('click',pick);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});svg.append(g)}
 const bar=10**Math.floor(Math.log10(span/3));svg.append(sn('line',{x1:20,x2:20+bar*scale,y1:263,y2:263,stroke:'currentColor','stroke-width':2}),sn('text',{x:20,y:255,fill:'currentColor','font-size':12},bar+' m'));
 $('spatial-range').textContent=t('spatialRange')+' '+fmt(lo)+' – '+fmt(hi)+' °C';
 $('spatial-current').textContent=h.id+' · '+stepName(s)+' · '+t('spatialFluid')+': '+fmt(h.fluidC[selected])+' · '+t('spatialSelf')+': '+fmt(h.selfCoolingK[selected])+' · '+t('spatialNeighbour')+': '+fmt(h.neighbourCoolingK[selected]);
 const w=640,height=200,p=40,low=Math.min(...h.fluidC),high=Math.max(...h.fluidC),range=Math.max(.5,high-low),ends=[];let elapsed=0;for(const step of v.steps){elapsed+=step.hours;ends.push(elapsed)}const x=i=>p+ends[i]/elapsed*(w-2*p),y=v=>height-p-(v-low)/range*(height-2*p);
 for(let i=0;i<5;i++){const value=low+i*range/4,yy=y(value);chart.append(sn('line',{x1:p,x2:w-p,y1:yy,y2:yy,stroke:'#777','stroke-opacity':.4}),sn('text',{x:p-5,y:yy+4,'text-anchor':'end',fill:'currentColor','font-size':10},fmt(value,1)))}
 chart.append(sn('polyline',{points:h.fluidC.map((a,i)=>x(i)+','+y(a)).join(' '),fill:'none',stroke:'#91b6d3','stroke-width':2}),sn('line',{x1:x(selected),x2:x(selected),y1:p,y2:height-p,stroke:'currentColor','stroke-dasharray':'4 4'}),sn('circle',{cx:x(selected),cy:y(h.fluidC[selected]),r:4,fill:'#d9b08b'}));
 for(const i of new Set([0,Math.floor((v.steps.length-1)/2),v.steps.length-1]))chart.append(sn('text',{x:x(i),y:height-10,'text-anchor':'middle',fill:'currentColor','font-size':11},v.steps[i].year+'-'+String(v.steps[i].month).padStart(2,'0')));
}
function render(r){
 if(!initialized)return;
 $('spatial-results').hidden=!r?.spatialResponse;
 if(!r?.spatialResponse){current=null;$('spatial-plan').replaceChildren();$('spatial-history').replaceChildren();$('spatial-table').replaceChildren();return;}
 const changed=current!==r;current=r;const v=r.spatialResponse,summary=Spatial.summary(r),worst=summary.reduce((a,b)=>a.minC<=b.minC?a:b);
 if(changed){selected=worst.minStep;hole=v.boreholes.findIndex(b=>b.id===worst.id);}
 const step=$('spatial-step'),holes=$('spatial-hole');step.replaceChildren();holes.replaceChildren();v.steps.forEach((s,i)=>{const a=el('option',stepName(s));a.value=i;step.append(a)});v.boreholes.forEach((b,i)=>{const a=el('option',b.id);a.value=i;holes.append(a)});step.value=selected;holes.value=hole;
 $('spatial-worst').textContent=t('spatialWorst')+': '+worst.id+' · '+fmt(worst.minC)+' °C · '+stepName(v.steps[worst.minStep]);
 const tbody=$('spatial-table');tbody.replaceChildren();for(const b of summary){const row=el('tr');for(const value of [b.id,fmt(b.minC),fmt(b.maxC),fmt(b.neighbourAtMinK),stepName(v.steps[b.minStep])])row.append(el('td',value));tbody.append(row)}plot();
}
function init(){initialized=true;$('spatial-step').addEventListener('change',()=>{selected=Number($('spatial-step').value);plot()});$('spatial-hole').addEventListener('change',()=>{hole=Number($('spatial-hole').value);plot()});$('spatial-csv').addEventListener('click',()=>{if(!current)return;const url=URL.createObjectURL(new Blob([Spatial.csv(current)],{type:'text/csv'})),a=el('a');a.href=url;a.download='groundsurf-individual-boreholes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});}
root.SpatialUI={init,render};
})(globalThis);
