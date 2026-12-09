'use strict';
(() => {
  const byId=id=>document.getElementById(id);
  const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
  const page=byId('deep'), stages=['site','reservoir','wells','production','results','wellTests','reservoirSimulation'];
  let project=DeepModel.empty(), stage='site', open=false, dirty=false;
  const language=()=>byId('lang').value;
  const lang=()=>Math.max(0,['en','de','pl'].indexOf(language()));
  const t=k=>I18N.pick('deep',k,language(),DeepCopy[k]?.split('|')[lang()]??k);
  const label=k=>I18N.pick('fields',k,language(),DeepFields[k]?.label[lang()]??t(k));
  const fmt=(n,d=3)=>Number.isFinite(n)?n.toLocaleString(byId('lang').value,{maximumFractionDigits:d}):t('unknown');
  const msg=(s)=>{byId('deep-message').textContent=s;};
  function button(key,fn) {const b=el('button',t(key));b.type='button';b.onclick=fn;return b;}
  function details(key) {const d=el('details');d.append(el('summary',t(key)));return d;}
  function option(select,key,name) {const o=el('option',name??t(key));o.value=key;select.append(o);}
  function link(parent,title,url) {const a=el('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';parent.append(a);}
  function file(key,read) {
    const l=el('label',t(key),'file'),input=el('input');input.type='file';input.accept='.json,application/json';
    input.onchange=async()=>{try{const f=input.files[0];if(!f)return;if(f.size>4000000)throw Error('size');
      const value=JSON.parse(await f.text());if(read(value)!==false)render();}catch(e){msg(t('invalid')+' · '+e.message);}finally{input.value='';}};
    l.append(input);return l;
  }
  function checkProject(p) {
    DeepModel.validate(p);if(p.d2){D2.validate(p.d2.test);if(p.d2.settings!==null){const s=p.d2.settings;if(!s||!Array.isArray(s.bounds)||!Number.isFinite(s.from)||!Number.isFinite(s.to))throw Error("D2 settings");}}if(p.d31)D31.draft(p.d31.request);if(p.d3)D3.request(p.d3.request,false);if(p.evidence!=null)DeepExchange.validate(p.evidence);if(p.external)DeepReference.validate(p.external);return p;
  }
  function replace(p,modified=false) {
    checkProject(p);
    if(dirty && !confirm(t('swap')))return false;
    project=structuredClone(p);delete project.calculation;stage='site';dirty=modified;render();
  }
  const inputRecords=new Map();
  function commit() {
    const next=structuredClone(project);
    for(const [k,{input,origin,source,units}] of inputRecords) {
      if(!input.checkValidity()){input.reportValidity();return false;}
      const val=input.value.trim();
      if(!val){
        if(source.value.trim() || project.fields[k]?.origin==='unknown') next.fields[k]={value:null,origin:'unknown',source:source.value.trim()};
        else delete next.fields[k];
        continue;
      }
      const value=units && units.value!=='mD'?DeepModel.permeability(Number(val),units.value)/DeepModel.permeability(1,'mD'):DeepFields[k].unit?Number(val):val;
      if(origin.value==='unknown' || !DeepModel.checkValue(k,value) ||
        (origin.value!=='assumed' && !source.value.trim())) {
        msg(t('error')+' · '+label(k));source.closest('details').open=true;input.focus();return false;
      }
      next.fields[k]={value,origin:origin.value,source:source.value.trim()};
    }
    try{checkProject(next);project=next;return true;}catch(e){msg(t('error')+' · '+e.message);return false;}
  }
  function fieldControl(k) {
    const f=DeepFields[k],record=project.fields[k],wrap=el('div',undefined,'deep-field');
    const l=el('label',label(k)+(f.unit?' ('+f.unit+')':'')), input=el(f.options?'select':'input');input.id='deep-'+k;
    if(f.options){option(input,'',t('unknown'));for(const o of f.options)option(input,o,k==='country'?JurisdictionUI.name(o,language()):undefined);}
    else if(f.unit){input.type='number';input.step='any';if(f.min!==null)input.min=f.min;if(f.max!==null)input.max=f.max;}
    else input.maxLength=1200;
    input.value=record?.value??'';input.placeholder=t('unknown');l.append(input);wrap.append(l);
    let units=null;
    if(k==='kh'||k==='kv'){
      units=el('select');units.setAttribute('aria-label',label(k)+' · mD / D / m²');
      for(const unit of ['mD','D','m²'])option(units,unit,unit);
      let previous='mD';
      units.onchange=()=>{
        const factor=DeepModel.permeability(1,previous)/DeepModel.permeability(1,units.value);
        if(input.value!=='' && Number(input.value)>0)input.value=Number((Number(input.value)*factor).toPrecision(14));
        input.min=f.min*DeepModel.permeability(1,'mD')/DeepModel.permeability(1,units.value);
        l.firstChild.textContent=label(k)+' ('+units.value+')';
        previous=units.value;
      };
      wrap.append(units);
    }
    const more=el('details'), summary=el('summary',t(record?.origin??'unknown'));
    more.append(summary);const origin=el('select');origin.setAttribute('aria-label',t('source'));
    for(const o of DeepModel.origins)option(origin,o);origin.value=record?.origin??'unknown';
    const srcLabel=el('label',t('source')),source=el('input');source.value=record?.source??'';source.maxLength=2400;
    srcLabel.append(source);more.append(origin,srcLabel);wrap.append(more);
    function status(){summary.textContent=t(origin.value);summary.dataset.origin=origin.value;}
    status();
    input.oninput=()=>{dirty=true;origin.value=input.value===''?'unknown':'assumed';source.value='';status();if(k==='country'){const old=page.querySelector('[data-jurisdiction-guide]');if(old)guidance(old.parentElement,input.value,old);}};
    origin.onchange=()=>{dirty=true;if(origin.value==='unknown'){input.value='';source.value='';}status();if(k==='country'){const old=page.querySelector('[data-jurisdiction-guide]');if(old)guidance(old.parentElement,input.value,old);}};
    source.oninput=()=>dirty=true;inputRecords.set(k,{input,origin,source,units});return wrap;
  }
  function save() {
    if(!commit())return;
    const report={...project,calculation:{method:'D1.1-steady-doublet',fluid:'pyswEOS-0.2.8-table-v1',results:DeepModel.evaluate(DeepModel.values(project)),units:metricUnits}};
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
    const a=el('a');a.href=url;a.download='groundsurf-open-loop.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);dirty=false;
  }
  function guidance(parent,country=project.fields.country?.value,previous=null) {
    const d=details('guidance');d.dataset.jurisdictionGuide='true';if(previous)d.open=previous.open;
    d.append(el('p',t('safeguards')));
    const code=Rules.known(country)?country:'INT';
    JurisdictionUI.render(d,Rules.advisory(code,'deep'),language());
    const shallow=el('details');shallow.append(el('summary',JurisdictionUI.text('shallow',language())));
    JurisdictionUI.render(shallow,Rules.advisory(code,'shallow-open'),language());d.append(shallow);if(previous)previous.replaceWith(d);else parent.append(d);
  }
  function geometry(parent,v) {
    const dist=DeepModel.distance(v),box=el('div',undefined,'deep-geometry');
    const svgNS='http://www.w3.org/2000/svg';
    function panel(title) {const fig=el('figure');fig.append(el('figcaption',t(title)));
      const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 360 150');svg.setAttribute('role','img');svg.setAttribute('aria-label',t(title));fig.append(svg);box.append(fig);return svg;}
    function shape(svg,tag,attributes,txt) {const node=document.createElementNS(svgNS,tag);for(const [k,x] of Object.entries(attributes))node.setAttribute(k,x);if(txt!==undefined)node.textContent=txt;svg.append(node);}
    const plan=panel('plan');
    if(dist>0){const dx=v.injX-v.prodX,dy=v.injY-v.prodY,scale=Math.min(250/(Math.abs(dx)||1),80/(Math.abs(dy)||1));
      const ax=180-dx*scale/2,ay=64+dy*scale/2,bx=180+dx*scale/2,by=64-dy*scale/2;
      shape(plan,'line',{x1:ax,y1:ay,x2:bx,y2:by,stroke:'currentColor'});
      for(const [x,y,id,col] of [[ax,ay,v.prodId,'#d58d60'],[bx,by,v.injId,'#74a8cc']]){
        shape(plan,'circle',{cx:x,cy:y,r:6,fill:col});shape(plan,'text',{x,y:y-10,'text-anchor':'middle'},id??'');}
      shape(plan,'text',{x:180,y:140,'text-anchor':'middle'},fmt(dist)+' m');
    }else shape(plan,'text',{x:15,y:75},t('unknown'));
    const section=panel('section');
    if(Number.isFinite(v.top)&&Number.isFinite(v.gross)){shape(section,'rect',{x:15,y:79,width:330,height:39,fill:'#a7825d',opacity:.55});
      shape(section,'path',{d:'M15 22 H345 M15 79 H345 M15 118 H345',stroke:'currentColor',fill:'none'});
      for(const [x,depth,col] of [[60,v.prodDepth,'#d58d60'],[300,v.injDepth,'#74a8cc']])if(Number.isFinite(depth))
        shape(section,'line',{x1:x,x2:x,y1:14,y2:79+39*Math.min(depth/v.gross,1.4),stroke:col,'stroke-width':5});
      shape(section,'text',{x:180,y:72,'text-anchor':'middle'},fmt(v.top)+' m');
      shape(section,'text',{x:180,y:139,'text-anchor':'middle'},fmt(v.top+v.gross)+' m');
    }else shape(section,'text',{x:15,y:75},t('unknown'));
    parent.append(box);
  }
  const metricUnits={grossMW:'MWth',usefulMW:'MWth',annualGross:'GWhth/yr',annualUseful:'GWhth/yr',
    pumpKW:'kWe',annualElectric:'MWhe/yr',productionBar:'bar',injectionBar:'bar',pi:'m³/(h bar)',ii:'m³/(h bar)',
    transmissivity:'m²/s',mass:'kg/s',returnFlow:'m³/h',deltaH:'kJ/kg',rho:'kg/m³',mu:'Pa s',constantMW:'MWth',
    separation:'m',ntg:'1',anisotropy:'1',travel:'yr',front:'yr',lift:'K',hpOutletMW:'MWth',hpElectricMW:'MWe'};
  function metrics(parent,r,keys) {const list=el('dl',undefined,'deep-metrics');
    for(const k of keys){const tile=el('div');tile.append(el('dt',t(k)),el('dd',fmt(r[k],['mu','transmissivity'].includes(k)?7:3)+(Number.isFinite(r[k])?' '+metricUnits[k]:'')));list.append(tile);}parent.append(list);}
  function ranges(parent,v) {
    const d=details('ranges'),inputs=[];
    for(const k of DeepModel.keys){
      const l=el('div',undefined,'deep-range');l.append(el('span',label(k)+' ('+(DeepFields[k]?.unit??'m')+')'));
      const pair=[0,1].map(n=>{const i=el('input');i.type='number';i.step='any';i.value=project.sensitivity[k]?.[n]??'';
        i.placeholder=t(n?'high':'low');i.setAttribute('aria-label',label(k)+' '+i.placeholder);l.append(i);return i;});
      inputs.push([k,pair]);d.append(l);
    }
    d.append(button('apply',()=>{try{const next={...project,sensitivity:{}};
      for(const [k,[a,b]] of inputs){if(!a.value&&!b.value)continue;if(!a.value||!b.value)throw Error(label(k));
        next.sensitivity[k]=[Number(a.value),Number(b.value)];}
      checkProject(next);project=next;dirty=true;render();}catch(e){msg(t('error')+' · '+e.message);}}));parent.append(d);
  }
  function sensitivity(parent,v) {
    const d=details('sensitivity');d.open=true;ranges(d,v);
    const selector=el('select');for(const k of ['grossMW','pumpKW','annualUseful','injectionBar','front'])option(selector,k);
    selector.setAttribute('aria-label',t('results'));d.append(selector);
    const area=el('div',undefined,'tablewrap');d.append(area);parent.append(d);
    function draw(){area.replaceChildren();const out=selector.value,items=DeepModel.sensitivity(project).map(s=>{
      const vals=[s.lowResult[out],s.referenceResult[out],s.highResult[out]];
      return {...s,vals,span:vals.every(Number.isFinite)?Math.max(...vals)-Math.min(...vals):null};}).sort((a,b)=>(b.span??-1)-(a.span??-1));
      const table=el('table'),head=el('tr');for(const key of ['variable','low','ref','high','spread'])head.append(el('th',t(key)));table.append(head);
      const maximum=Math.max(0,...items.map(s=>s.span??0));
      for(const s of items){const row=el('tr');row.append(el('td',label(s.key)));for(const [i,x] of [s.low,s.reference,s.high].entries())row.append(el('td',fmt(x)+' → '+fmt(s.vals[i])));
        const cell=el('td',fmt(s.span)+' '+metricUnits[out]);if(Number.isFinite(s.span)){const bar=el('meter');bar.min=0;bar.max=maximum||1;bar.value=s.span;cell.append(bar);}row.append(cell);table.append(row);}
      area.append(table);
    }selector.onchange=draw;draw();
  }
  function external(parent) {
    const d=details('gx');d.append(el('p',t('gxInfo')));
    d.append(file('gxLoad',data=>{project.external=DeepReference.validate(data);dirty=true;}));
    const gx=project.external?.outputs;
    if(gx){d.open=true;d.append(el('p',t('gxMetrics')+' · '+fmt(gx.initialMW)+' MW / '+fmt(gx.annualGWh)+' GWh / '+fmt(gx.pumpMW)+' MW'));}parent.append(d);
  }
  function results(parent) {const v=DeepModel.values(project),r=DeepModel.evaluate(v);
    parent.append(el('h2',t('analytical')),el('p',r.issue?t(r.issue):t('missing'),'muted'));
    metrics(parent,r,['grossMW','annualUseful','pumpKW','productionBar','injectionBar','usefulMW']);
    geometry(parent,v);metrics(parent,r,['annualGross','annualElectric','mass','returnFlow','deltaH','rho','mu','constantMW','transmissivity','pi','ii','ntg','anisotropy','travel','front','lift','hpOutletMW','hpElectricMW']);
    const summary=details('summary'),scroll=el('div',undefined,'tablewrap'),table=el('table'),head=el('tr');
    for(const k of ['variable','value','source'])head.append(el('th',t(k)));table.append(head);
    for(const [k,f] of Object.entries(DeepFields))if(f.group==='reservoir'){
      const record=project.fields[k],row=el('tr'),value=record?.value;
      row.append(el('td',label(k)),el('td',value==null?t('unknown'):typeof value==='number'?fmt(value)+' '+f.unit:t(value)),
        el('td',t(record?.origin??'unknown')+(record?.source?' · '+record.source:'')));table.append(row);
    }
    scroll.append(table);summary.append(scroll);parent.append(summary);
    parent.append(el('p',t('methodology')),el('p',t('heatNote')),el('p',t('limit')));sensitivity(parent,v);external(parent);
  }
  function render() {
    byId('d1-closed').textContent=t('closed');byId('d1-open').textContent=t('open');
    byId('d1-closed').setAttribute('aria-pressed',String(!open));byId('d1-open').setAttribute('aria-pressed',String(open));
    byId('d1-theme').setAttribute('aria-label',t('theme'));for(const o of byId('d1-theme').options)o.textContent=t(o.value);
    if(!open)return;
    page.replaceChildren();inputRecords.clear();
    const header=el('div',undefined,'deep-title');header.append(el('h1',t('title')));
    const actions=el('div',undefined,'deep-actions');actions.append(button('save',save),file('load',p=>replace(p)),button('fresh',()=>replace(DeepModel.empty())));header.append(actions);page.append(header);
    const nav=el('nav',undefined,'deep-steps');for(const s of stages){const b=button(s,()=>{if(commit()){stage=s;render();}});if(s==='wellTests')b.textContent=I18N.pick('deep',s,language(),['Well tests','Bohrlochtests','Testy otworowe'][lang()]);if(s==='reservoirSimulation')b.textContent=I18N.pick('deep',s,language(),['Reservoir simulation','Reservoirsimulation','Symulacja zbiornika'][lang()]);b.dataset.stage=s;b.setAttribute('aria-current',s===stage?'step':'false');nav.append(b);}page.append(nav);
    const message=el('p');message.id='deep-message';message.setAttribute('role','status');page.append(message);
    const content=el('div',undefined,'deep-content');page.append(content);
    if(stage==='results'){results(content);return;}
    if(stage==='reservoirSimulation'){D3UI.render(content,project,byId('lang').value,()=>{dirty=true;});D31UI.render(content,project,byId('lang').value,()=>{dirty=true;});return;}
    if(stage==='wellTests'){D2UI.render(content,project,byId('lang').value,()=>{dirty=true;});return;}
    content.append(el('h2',t(stage)));
    if(stage==='site'){content.append(button('demo',()=>replace(DeepDemo.create(),true)));
      if(project.id==='dabie-synthetic-d1'){content.append(el('p',t('dabieNote')));link(content,t('official'),DeepDemo.municipal);}}
    const grid=el('div',undefined,'deep-grid'),extra=details('advanced'),extraGrid=el('div',undefined,'deep-grid');extra.append(extraGrid);
    const advanced=['viscosityFactor','fraction','extent','kv','conductivity','rockC','phi','chemistry','labRho','labMu','prodRadius','injRadius','prodSkin','injSkin','prodDepth','injDepth','cp','supply','approach','cop','pi','ii'];
    for(const [k,f] of Object.entries(DeepFields))if(f.group===stage)(advanced.includes(k)?extraGrid:grid).append(fieldControl(k));
    content.append(grid);if(extraGrid.childElementCount)content.append(extra);
    if(stage==='site'){content.append(file('file',c=>{DeepExchange.validate(c);if(!commit())throw Error('project');project.evidence=c;dirty=true;}));
      if(project.evidence)content.append(el('p',t('attached')+' · '+project.evidence.modelId+' · '+project.evidence.objects.length));guidance(content);}
    if(stage==='reservoir')content.append(el('p',t('methodology')));
    if(stage==='wells')geometry(content,DeepModel.values(project));if(stage==='production')content.append(el('p',t('heatNote')));
    const next=stages[stages.indexOf(stage)+1];const b=button(next,()=>{if(commit()){stage=next;render();}});b.className='deep-next';content.append(b);
  }
  function switchMode(value){if(open && !commit())return;open=value;document.body.classList.toggle('d1-open',open);page.hidden=!open;render();}
  byId('d1-open').onclick=()=>switchMode(true);byId('d1-closed').onclick=()=>switchMode(false);
  byId('lang').addEventListener('change',()=>{if(!open || commit())render();});
  const theme=byId('d1-theme');
  const systemTheme=matchMedia('(prefers-color-scheme: light)');
  function setTheme(){document.body.dataset.d1Theme=theme.value==='auto'?(systemTheme.matches?'light':'dark'):theme.value;}
  systemTheme.addEventListener('change',setTheme);
  try{theme.value=localStorage.getItem('gs-thermal-theme')||'auto';}catch{}
  theme.onchange=()=>{setTheme();try{localStorage.setItem('gs-thermal-theme',theme.value);}catch{}};
  setTheme();render();
})();
