'use strict';
const D31UI=(()=>{
 function render(parent,project,language,changed){
  const t=k=>I18N.pick('d31',k,language,D31Copy[k]?.[Math.max(0,['en','de','pl'].indexOf(language))]||k);
  const el=(n,text)=>{const a=document.createElement(n);if(text!==undefined)a.textContent=text;return a;};
  const panel=el('section');panel.className='geopanel';panel.id='d31';parent.prepend(panel);
  const note=el('output'),review=el('input');review.type='checkbox';note.setAttribute('role','status');
  const label=(title,a)=>{const l=el('label',title);l.append(a);return l;};
  const handle=fn=>async()=>{try{await fn();}catch(e){note.textContent=t('problem')+' · '+e.message;}};
  const button=(k,fn)=>{const b=el('button',t(k));b.type='button';b.onclick=handle(fn);return b;};
  const save=(name,obj)=>{const a=el('a'),u=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
  const file=(k,ext,fn)=>{const f=el('input');f.type='file';f.accept=ext;f.onchange=handle(async()=>{const v=f.files[0];if(!v)return;if(v.size>10000000)throw Error('size');await fn(await v.text());f.value='';});return label(t(k),f);};
  let q=structuredClone(project.d31?.request||D31Examples.freshwater),r=null,comparison=null,token=null,job=null,timer=null,proposal=null;
  const advanced=el('details'),raw=el('textarea'),csv=el('textarea'),work=el('p'),views=el('div'),tools=el('div');
  csv.rows=5;raw.rows=13;for(const a of [csv,raw])a.style.width='100%';
  function unpack(){const a=JSON.parse(raw.value);return D31.draft({...a,scheduleCsv:csv.value,approved:false});}
  function persist(){q=unpack();project.d31={request:structuredClone(q)};changed();}
  function resetResults(){clearInterval(timer);timer=null;r=null;comparison=null;views.replaceChildren();review.checked=false;}
  function show(x,dirty=true){if(job)throw Error('job running');q=structuredClone(x);q.approved=false;const {scheduleCsv,...rest}=q;
    raw.value=JSON.stringify(rest,null,2);csv.value=scheduleCsv;resetResults();note.textContent='';
    if(dirty)persist();update();}
  function update(){let ok=false;try{const x=unpack(),p=x.reference.parameters;ok=x.salinityGkg===0;
    work.textContent=t('work')+' · '+p.nx+' × '+p.ny+' × '+p.steps;}catch{work.textContent=t('problem');}
    run.disabled=!!job||!review.checked||!ok||!token;exportQ.disabled=!!job||!review.checked||!ok;cancel.disabled=!job;raw.disabled=csv.disabled=review.disabled=!!job;}
  raw.oninput=csv.oninput=()=>{resetResults();proposal=null;try{persist();}catch{note.textContent=t('problem');}update();};
  review.onchange=update;
  async function approved(){const x=unpack();if(!review.checked||x.salinityGkg!==0)throw Error('approval / fluid');await D31.linked(x,project);x.approved=true;x.reference.approved=true;return x;}
  async function api(action,arg){const a=await fetch('/api/d31/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-GroundSurf-Token':token},body:JSON.stringify(arg)});const out=await a.json();if(!a.ok)throw Error(out.error);return out;}
  async function watch(){while(job&&panel.isConnected){const s=await api('status',{id:job});
      note.textContent=t(s.status)+(s.progress?' · '+s.progress.completed+' / '+s.progress.total:'')+(s.error?' · '+s.error:'');
      if(s.status!=='running'){if(s.status==='complete'){const result=D31.result(await api('result',{id:job}));const current=unpack();
          current.approved=true;current.reference.approved=true;
          if(D3.stable(current)===D3.stable(result.request)){r=result;display();}
          else {views.replaceChildren(el('p',t('staleJob')),button('save',()=>save('d31-previous-result.json',result)));}}
        else if(s.progress){const partial=await api('result',{id:job});views.append(button('save',()=>save('d31-incomplete.json',partial)));}
        sessionStorage.removeItem('d31-job');job=null;update();return;}
      await new Promise(resolve=>setTimeout(resolve,700));}}
  const run=button('run',async()=>{const x=await approved();job=(await api('start',x)).id;sessionStorage.setItem('d31-job',job);update();await watch();});
  const cancel=button('cancel',()=>api('cancel',{id:job}));
  const exportQ=button('request',async()=>save('d31-request.json',await approved()));
  panel.append(el('h2',t('title')),el('p',t('scope')),button('fresh',()=>show(D31Examples.freshwater)),button('brine',()=>show(D31Examples.brine)),
    file('load','.json',txt=>show(D31.draft(JSON.parse(txt)))),label(t('schedule'),csv),file('CSV','.csv',txt=>{const x=unpack();x.scheduleCsv=txt;show(D31.draft(x));}));
  advanced.append(el('summary',t('edit')),raw);panel.append(advanced,work,label(t('review'),review),run,cancel,exportQ,note);
  panel.append(file('result','.json',txt=>{if(job)throw Error('job running');r=D31.result(JSON.parse(txt));comparison=null;display();}),views);
  const ops=el('details');ops.append(el('summary',t('prep')));
  if(project.evidence)ops.append(button('geometry',async()=>show(await D31.linkGeometry(unpack(),project))));
  if(project.d2?.settings){const thick=el('input'),visc=el('input'),summary=el('output');thick.type=visc.type='number';thick.step=visc.step='any';
   const apply=button('apply',async()=>{if(!proposal)return;const x=unpack();x.reference.parameters.permeabilityM2=proposal.permeabilityM2;await D31.attach(x,'D2 interpretation',proposal);show(x);proposal=null;apply.disabled=true;});
   apply.disabled=true;thick.oninput=visc.oninput=()=>{proposal=null;apply.disabled=true;summary.textContent='';};
   ops.append(label('D2 · b (m)',thick),label('D2 · μ (Pa·s)',visc),button('fit',async()=>{proposal=await D31.fitProposal(project.d2.test,project.d2.settings,Number(thick.value),Number(visc.value),q.reference.association);
     summary.textContent='k = '+proposal.permeabilityM2.toExponential(5)+' m² · S = '+proposal.interpretation.fit.S.toPrecision(4);apply.disabled=false;}),summary,apply);}
  panel.append(ops);
  function display(){clearInterval(timer);views.replaceChildren();const slider=el('input'),field=el('select'),canvas=el('canvas'),out=el('p'),diag=el('p');
    slider.type='range';slider.min=0;slider.max=r.frames.length-1;slider.value=slider.max;slider.setAttribute('aria-label',t('time'));
    for(const text of ['T (°C)','Δp (bar)','p (MPa)'])field.append(el('option',text));
    canvas.width=r.grid.nx;canvas.height=r.grid.ny;canvas.style.cssText='width:min(100%,640px);height:auto;image-rendering:pixelated';canvas.style.aspectRatio=(r.grid.nx*r.grid.dx)+' / '+(r.grid.ny*r.grid.dy);
    const ctx=canvas.getContext('2d'),limits={};for(const key of ['temperatureC','pressureChangeBar']){let lo=Infinity,hi=-Infinity;for(const f of r.frames)for(const v of f[key]){lo=Math.min(lo,v);hi=Math.max(hi,v);}limits[key]=[lo,hi];}
    function draw(){const f=r.frames[+slider.value],g=r.grid,pi=field.selectedIndex,key=pi?'pressureChangeBar':'temperatureC',[lo,hi]=limits[key],p0=r.request.reference.parameters.initialPressurePa;
      const scale=v=>pi===2?(p0+v*1e5)/1e6:v;for(let i=0;i<f[key].length;i++){const u=(f[key][i]-lo)/(hi-lo||1);
        ctx.fillStyle='hsl('+(230-220*u)+' 78% 53%)';ctx.fillRect(i%g.nx,g.ny-1-Math.floor(i/g.nx),1,1);}
      for(const [w,i] of Object.entries(g.wells)){ctx.fillStyle=w==='producer'?'black':'white';ctx.fillRect(i%g.nx,g.ny-1-Math.floor(i/g.nx),1,1);}
      out.textContent=t('time')+' '+(f.timeS/D3.YEAR).toFixed(2)+' · '+field.value+' '+scale(lo).toFixed(2)+' … '+scale(hi).toFixed(2)+' · '+(g.nx*g.dx)+' × '+(g.ny*g.dy)+' m';}
    slider.oninput=field.onchange=draw;draw();
    const plot=el('canvas');plot.width=760;plot.height=170;plot.style.width='min(100%,760px)';
    const hist=el('select');for(const k of ['producerC','producerBhpPa','injectorBhpPa','grossMW','cumulativeGWh','massKgS','injectionC'])hist.append(el('option',k));
    function graph(){const c=plot.getContext('2d'),series=[r,comparison].filter(Boolean),k=hist.value,ys=series.flatMap(a=>a.history.map(h=>h[k]));
        const lo=Math.min(...ys),hi=Math.max(...ys),end=Math.max(...series.map(a=>a.history.at(-1).timeS));c.clearRect(0,0,760,170);
        c.fillStyle='#8495a8';c.font='13px sans-serif';c.fillText(hi.toPrecision(5),4,16);c.fillText(lo.toPrecision(5),4,145);c.fillText((end/D3.YEAR).toFixed(2)+' a',690,165);
        series.forEach((s,i)=>{c.strokeStyle=i?'#dd8855':'#3aa8b3';c.lineWidth=2;c.beginPath();s.history.forEach((h,j)=>{const x=70+665*h.timeS/end,y=145-130*(h[k]-lo)/(hi-lo||1);if(j)c.lineTo(x,y);else c.moveTo(x,y);});c.stroke();});}
    hist.onchange=graph;graph();const d=r.diagnostics;
    diag.textContent=(d.firstCrossingIntervalS?t('cross')+' '+d.firstCrossingIntervalS.map(v=>(v/D3.YEAR).toFixed(3)).join(' – '):t('none'))+' · '+d.criterionC+' °C · '+r.history.at(-1).cumulativeGWh.toFixed(2)+' GWh';
    views.append(el('h3',t('map')),el('p',r.request.source+' · '+r.requestSha256),field,slider,button('play',()=>{if(timer){clearInterval(timer);timer=null;}else timer=setInterval(()=>{if(!panel.isConnected){clearInterval(timer);return;}slider.value=(+slider.value+1)%r.frames.length;draw();},400);}),out,canvas,diag,el('h3',t('history')),hist,plot,
     file('compare','.json',txt=>{comparison=D31.result(JSON.parse(txt));graph();}),button('save',()=>save('d31-result.json',r)),
     button('return',async()=>{await D31.linked(r.request,project);const payload=JSON.stringify(r);save('d31-studio-return.json',{schema:'groundsurf.thermal.field-return.v1',sha256:await D31.digest(payload),payload});}));}
  show(q,false);
  if(location.protocol==='http:'&&location.hostname==='127.0.0.1')fetch('/api/session').then(a=>a.json()).then(async a=>{if(a.htAvailable)token=a.token;job=sessionStorage.getItem('d31-job');update();if(job)try{await watch();}catch{job=null;sessionStorage.removeItem('d31-job');update();}}).catch(()=>{});
 }
 return {render};
})();
