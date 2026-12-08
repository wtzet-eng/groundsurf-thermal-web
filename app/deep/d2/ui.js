'use strict';
// Passive local import and explicit interpretation; no automatic reservoir update.
const D2UI=(()=>{
 const copy={
 title:'Well tests|Bohrlochtests|Testy otworowe',
 intro:'Confined reservoir • separate observation wells • fixed density. Positive drawdown means pressure reduction. Synthetic examples are not field measurements.|Gespanntes Reservoir • separate Beobachtungsbrunnen • konstante Dichte. Positive Absenkung bedeutet Druckabnahme. Synthetische Beispiele sind keine Messungen.|Zbiornik naporowy • osobne otwory obserwacyjne • stała gęstość. Dodatnia depresja oznacza spadek ciśnienia. Przykłady syntetyczne nie są pomiarami.',
 demo:'Load synthetic doublet test|Synthetischen Dublettentest laden|Wczytaj syntetyczny test dubletu',
 json:'Import well-test JSON|Bohrlochtest-JSON importieren|Importuj JSON testu',
 csv:'Import CSV with metadata below|CSV mit Metadaten unten importieren|Importuj CSV z metadanymi poniżej',
 meta:'CSV metadata (JSON; review before import)|CSV-Metadaten (JSON; vor Import prüfen)|Metadane CSV (JSON; sprawdź przed importem)',
 fit:'Review and fit Theis superposition|Theis-Superposition prüfen und anpassen|Sprawdź i dopasuj superpozycję Theisa',
 approve:'I reviewed the rate signs, baseline pressure, metric frame, density, observation intervals and model assumptions.|Ich habe Vorzeichen, Druckreferenz, Koordinaten, Dichte, Messintervalle und Modellannahmen geprüft.|Sprawdziłem znaki wydajności, ciśnienie odniesienia, układ współrzędnych, gęstość, przedziały i założenia modelu.',
 from:'Fit from (s)|Anpassung ab (s)|Dopasuj od (s)',
 to:'Fit to (s)|Anpassung bis (s)|Dopasuj do (s)',
 bounds:'T bounds (m²/s), S bounds (dimensionless) — JSON|T-Grenzen (m²/s), S-Grenzen — JSON|Granice T (m²/s) i S — JSON',
 observed:'Observed and modelled pressure reduction (bar)|Beobachtete und modellierte Druckabsenkung (bar)|Obserwowany i modelowany spadek ciśnienia (bar)',
 residual:'Residual: observed minus model (bar)|Residuum: beobachtet minus Modell (bar)|Reszta: obserwacja minus model (bar)',
 rate:'Rate history (m³/h; production +)|Förderverlauf (m³/h; Förderung +)|Historia wydajności (m³/h; produkcja +)',
 derivative:'Pressure derivative dΔp/dln(t) (bar), diagnostic only|Druckableitung dΔp/dln(t) (bar), nur Diagnostik|Pochodna ciśnienia dΔp/dln(t) (bar), tylko diagnostyka',
 notid:'Parameters are poorly constrained or at a bound; do not transfer them as established reservoir properties.|Parameter schlecht bestimmt oder an einer Grenze; nicht als gesicherte Eigenschaften übertragen.|Parametry słabo określone lub na granicy; nie przenoś jako ustalonych właściwości.',
 warning:'Local log-parameter standard errors assume independent known measurement errors and the selected conceptual model. A good fit is not proof of geology. No automatic transfer or safety determination.|Lokale Standardfehler setzen unabhängige bekannte Messfehler und das Modell voraus. Gute Anpassung beweist keine Geologie. Keine automatische Übertragung oder Sicherheitsbewertung.|Lokalne błędy standardowe zakładają niezależne znane błędy i wybrany model. Dobre dopasowanie nie dowodzi geologii. Brak automatycznego transferu i oceny bezpieczeństwa.',
 export:'Export hydraulic interpretation JSON|Hydraulische Interpretation exportieren|Eksportuj interpretację hydrauliczną JSON',
 pipe:'Single-phase pipe friction (constant properties)|Einphasige Rohrreibung (konstante Eigenschaften)|Tarcie w rurze, jedna faza (stałe właściwości)',
 pipeInput:'Length m, signed vertical rise m, diameter m, roughness m, rate m³/h, density kg/m³, viscosity Pa·s, efficiency (fraction). Illustrative values; not wellhead pressure.|Länge m, Durchmesser m, Rauheit m, Rate m³/h, Dichte kg/m³, Viskosität Pa·s, Wirkungsgrad. Beispielwerte; kein Bohrlochkopfdruck.|Długość m, średnica m, chropowatość m, wydajność m³/h, gęstość kg/m³, lepkość Pa·s, sprawność. Wartości przykładowe; nie ciśnienie głowicowe.',
 calc:'Calculate|Berechnen|Oblicz',
 perm:'Convert T to permeability (mD) using reviewed connected thickness (m) and viscosity (Pa·s)|T in Permeabilität (mD) umrechnen mit geprüfter Mächtigkeit (m) und Viskosität (Pa·s)|Przelicz T na przepuszczalność (mD) przy sprawdzonej miąższości (m) i lepkości (Pa·s)',
 unknown:'Unknown|Unbekannt|Nieznane',
 fitdata:'Test observations|Testmessungen|Obserwacje testu',
 model:'Model|Modell|Model', excluded:'Excluded from fit|Nicht angepasst|Wyłączone z dopasowania',
 map:'Analytical pressure-change plan (bar) — not measured|Analytische Druckänderung (bar) — nicht gemessen|Analityczna mapa zmian ciśnienia (bar) — nie pomiar',
 legend:'Orange = pressure reduction; blue = increase; grey = near-well exclusion. Relative scale for selected time.|Orange = Druckabnahme; blau = Druckanstieg; grau = Ausschlusszone. Relative Skala für gewählte Zeit.|Pomarańczowy = spadek ciśnienia; niebieski = wzrost; szary = strefa wyłączona. Skala względna dla wybranego czasu.',
 time:'Map elapsed time (s)|Kartenzeit (s)|Czas mapy (s)',
 mask:'Near-well exclusion radius (m)|Ausschlussradius (m)|Promień wyłączenia (m)',
 step:'Reviewed step / injectivity pressure-loss assessment|Geprüfte Stufen-/Injektivitätsanalyse|Sprawdzona analiza stopniowa / chłonności',
 stepNote:'Enter positive rate magnitude, observed loss dp, separately reviewed transient reservoir loss reservoirDp, and sigma, in m³/h and bar. Fit residual BQ + CQⁿ (fixed n); no automatic transient correction or safe-rate estimate.|Positive Beträge für Rate, beobachteten Verlust dp, separat geprüften Reservoirverlust reservoirDp und sigma eingeben. Keine automatische Korrektur oder sichere Rate.|Wprowadź dodatnią wydajność, stratę dp, niezależnie sprawdzoną stratę złożową reservoirDp i sigma. Brak automatycznej korekty ani bezpiecznej wydajności.',
 eos:'Use D1 NaCl properties at one reviewed reference state (MPa absolute, °C, g/kg)|D1-NaCl-Eigenschaften für einen geprüften Referenzzustand|Właściwości NaCl D1 w sprawdzonym stanie odniesienia',
 saveEvidence:'Save interpretation separately; no scalar properties are overwritten.|Interpretation separat speichern; keine skalaren Werte überschrieben.|Zapisz interpretację oddzielnie; wartości nie są nadpisywane.'
 };
 const tr=(key,l)=>(copy[key]??key).split('|')[l]??key;
 function render(parent,project,language,changed){
  const l=Math.max(0,['en','de','pl'].indexOf(language)),t=k=>I18N.pick('d2',k,language,tr(k,l));
  const el=(tag,txt)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;return a};
  const b=(key,fn)=>{const a=el('button',t(key));a.type='button';a.onclick=fn;return a};
  const box=el('section');parent.append(box);box.append(el('h2',t('title')),el('p',t('intro')));
  let q=project.d2?.test??null,fit=null;
  const output=el('div'),status=el('p');status.setAttribute('role','status');
  const safe=fn=>{try{fn();status.textContent=''}catch(e){status.textContent=e.message}};
  const label=(title,input)=>{const a=el('label',t(title));a.append(input);return a};
  const meta=el('textarea');meta.rows=8;meta.style.width='100%';
  meta.value=JSON.stringify({id:'',source:'',classification:'measured',crs:'',datum:'',pressureReference:'',rho:null,densitySource:''},null,2);
  const load=(record)=>{D2.validate(record);if(q&&!confirm(I18N.pick('d2','replace',language,['Replace the current well-test record? Save the project first to retain it.','Aktuellen Bohrlochtest ersetzen? Zuerst Projekt speichern.','Zastąpić bieżący test? Najpierw zapisz projekt.'][l])))return;q=structuredClone(record);project.d2={test:q,settings:null};changed();review.checked=false;fit=null;show()};
  const file=(key,read)=>{const f=el('input');f.type='file';f.accept=key==='csv'?'.csv':'.json';f.onchange=async()=>{try{const a=f.files[0];if(!a)return;if(a.size>500000)throw Error('File limit');const raw=await a.text();read(raw);status.textContent=''}catch(e){status.textContent=e.message}finally{f.value=''}};return label(key,f)};
  box.append(b('demo',()=>safe(()=>load(D2.demo()))),file('json',raw=>load(JSON.parse(raw))),file('csv',raw=>load(D2.csv(raw,JSON.parse(meta.value)))));
  const metadata=el('details');metadata.append(el('summary',t('meta')),meta);box.append(metadata,status);
  const fields=el('div');fields.className='deep-grid';
  const from=el('input'),to=el('input'),bounds=el('textarea');
  for(const a of [from,to]){a.type='number';a.min='0';a.step='any'}
  from.value=project.d2?.settings?.from??0;to.value=project.d2?.settings?.to??1e10;
  bounds.value=JSON.stringify(project.d2?.settings?.bounds??[[1e-6,.1],[1e-7,.1]]);bounds.rows=2;
  fields.append(label('from',from),label('to',to),label('bounds',bounds));
  const review=el('input');review.type='checkbox';const go=b('fit',()=>safe(()=>{
   if(!q||!review.checked)throw Error('Review required');
   if(!from.value.trim()||!to.value.trim())throw Error('Interpretation interval required');
   const settings={from:Number(from.value),to:Number(to.value),bounds:JSON.parse(bounds.value)};
   fit=D2.fit(q,settings);project.d2={test:q,settings:fit.settings};changed();show();
  }));
  function invalidate(){fit=null;review.checked=false;if(project.d2){project.d2.settings=null;changed()}show()}
  for(const a of [from,to,bounds])a.oninput=invalidate;
  review.onchange=()=>{go.disabled=!q||!review.checked};box.append(fields,label('approve',review),go,output);
  const ns='http://www.w3.org/2000/svg';
  function chart(title,series,excluded=[]){
   const fig=el('figure');fig.append(el('figcaption',title+' · x: log10(t / s)'));
   const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 200');svg.setAttribute('role','img');svg.setAttribute('aria-label',title);svg.style.width='100%';svg.style.maxHeight='290px';
   const flat=series.flatMap(s=>s.points).filter(p=>p[0]>0&&Number.isFinite(p[0])&&Number.isFinite(p[1]));
   if(!flat.length)return fig;
   const xs=flat.map(p=>Math.log10(p[0])),ys=flat.map(p=>p[1]),lo=Math.min(...ys,0),hi=Math.max(...ys,0),xmin=Math.min(...xs),xmax=Math.max(...xs);
   const X=x=>50+565*(Math.log10(x)-xmin)/(xmax-xmin||1),Y=y=>175-155*(y-lo)/(hi-lo||1);
   const shape=(tag,attrs,txt)=>{const a=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>a.setAttribute(k,v));if(txt!==undefined)a.textContent=txt;svg.append(a)};
   shape('path',{d:'M50 20 V175 H615',fill:'none',stroke:'currentColor'});
   shape('text',{x:3,y:25,fill:'currentColor','font-size':11},hi.toPrecision(3));shape('text',{x:3,y:175,fill:'currentColor','font-size':11},lo.toPrecision(3));
   shape('text',{x:50,y:193,fill:'currentColor','font-size':11},'10^'+xmin.toFixed(1));shape('text',{x:565,y:193,fill:'currentColor','font-size':11},'10^'+xmax.toFixed(1));
   for(const s of series){const pts=s.points.filter(p=>p[0]>0&&Number.isFinite(p[0])&&Number.isFinite(p[1]));if(s.line&&pts.length)shape('polyline',{points:pts.map(p=>X(p[0])+','+Y(p[1])).join(' '),fill:'none',stroke:s.color,'stroke-width':1.6});if(!s.line)pts.forEach(p=>shape('circle',{cx:X(p[0]),cy:Y(p[1]),r:2.5,fill:s.color,opacity:p[2]===false?.25:1}));}
   fig.append(svg,el('p',series.map(s=>s.name).join(' · ')));return fig;
  }
  function show(){
   go.disabled=!q||!review.checked;output.replaceChildren();if(!q)return;
   output.append(el('h3',q.id+' · '+q.classification),el('p',q.source+' · '+q.crs+' · '+q.datum+' · '+q.pressureReference+' · ρ = '+q.rho+' kg/m³'));
   const ids=[...new Set(q.observations.map(o=>o.well))],colors=['#54b4d3','#e6a34f','#9ca4e5','#5bc99b'];
   const data=ids.map((id,j)=>({name:id+' • '+t('fitdata'),color:colors[j%4],points:q.observations.flatMap((o,i)=>o.well===id?[[o.t,o.dp,fit?fit.used.includes(i):true]]:[])}));
   // Strip the optional display flag only for bounds; chart handles it below.
   const observed=data;
   if(fit)ids.forEach((id,j)=>observed.push({name:id+' — '+t('model'),color:colors[j%4],line:true,points:q.observations.flatMap((o,i)=>o.well===id?[[o.t,fit.predicted[i]]]:[])}));
   output.append(chart(t('observed'),observed));if(fit&&fit.used.length<q.observations.length)output.append(el('p',t('excluded')+' · '+(q.observations.length-fit.used.length)+' (faded)'));
   const rateTable=el('pre');rateTable.style.whiteSpace='pre-wrap';rateTable.textContent=q.events.map(e=>e.well+' · '+e.t+' s · '+e.rate+' m³/h').join('\n');
   output.append(el('h3',t('rate')),rateTable);
   const deriv=D2.derivative(q);
   output.append(chart(t('derivative'),ids.map((id,j)=>({name:id,color:colors[j%4],points:deriv.filter(o=>o.well===id).map(o=>[o.t,o.dpdlnT])}))));
   if(!fit)return;
   const fmt=v=>Number.isFinite(v)?v.toPrecision(5):t('unknown');
   output.append(el('p','T = '+fmt(fit.T)+' m²/s  ·  S = '+fmt(fit.S)+'  ·  D = '+fmt(fit.diffusivity)+' m²/s  ·  χ² = '+fmt(fit.chiSquared)+'  ·  n = '+fit.used.length+' / '+q.observations.length));
   output.append(el('p',fit.identifiable?'σ ln(T), σ ln(S) = '+fit.localLogSigma.map(fmt).join(', ')+' · r = '+fmt(fit.correlation):t('notid')),el('p',t('warning')));
   output.append(chart(t('residual'),ids.map((id,j)=>({name:id,color:colors[j%4],points:q.observations.flatMap((o,i)=>o.well===id?[[o.t,fit.residuals[i]]]:[])}))));
   const map=el('div'),time=el('input'),mask=el('input');
   time.type=mask.type='number';time.step=mask.step='any';time.value=Math.max(...q.observations.map(o=>o.t));mask.value=10;
   function drawMap(){
    if(!time.value.trim()||!mask.value.trim())throw Error('Map parameters required');
    const p=D2.pressurePlan(q,fit.T,fit.S,Number(time.value),Number(mask.value)),svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 400 400');svg.setAttribute('role','img');svg.setAttribute('aria-label',t('map'));svg.style.width='100%';svg.style.maxWidth='450px';
    const max=Math.max(1e-12,...p.cells.map(c=>Math.abs(c.dp??0))),scale=360/(p.dx*p.n);
    function shape(tag,attrs,txt){const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(txt!==undefined)n.textContent=txt;svg.append(n)}
    for(const c of p.cells){const opacity=c.dp===null?1:.15+.85*Math.abs(c.dp)/max;shape('rect',{x:20+(c.x-p.x0-p.dx/2)*scale,y:20+360-(c.y-p.y0+p.dx/2)*scale,width:p.dx*scale,height:p.dx*scale,fill:c.dp===null?'#666':c.dp>=0?'#d78550':'#498cbf',opacity})}
    for(const w of p.wells){const x=20+(w.x-p.x0)*scale,y=20+360-(w.y-p.y0)*scale;shape('circle',{cx:x,cy:y,r:4,fill:'#fff',stroke:'#222'});shape('text',{x:x+6,y:y-6,fill:'#fff',stroke:'#222','stroke-width':.4,'font-size':11},w.id)}
    shape('text',{x:20,y:395,fill:'currentColor','font-size':10},'±'+max.toPrecision(3)+' bar  ·  '+(p.dx*p.n).toFixed(0)+' m × '+(p.dx*p.n).toFixed(0)+' m');
    map.replaceChildren(svg);
   }
   output.append(el('h3',t('map')),el('p',t('legend')),label('time',time),label('mask',mask),b('calc',()=>safe(drawMap)),map);drawMap();
   const thickness=el('input'),viscosity=el('input'),converted=el('p');thickness.type=viscosity.type='number';thickness.step=viscosity.step='any';thickness.placeholder='m';viscosity.placeholder='Pa·s';
   output.append(el('p',t('perm')),thickness,viscosity,b('calc',()=>safe(()=>{if(!fit.identifiable)throw Error(t('notid'));converted.textContent=fmt(D2.permeability(fit.T,Number(thickness.value),q.rho,Number(viscosity.value)))+' mD'})),converted);
   output.append(el('p',t('saveEvidence')),b('export',()=>safe(()=>{const report={schema:D2.resultSchema,association:{projectId:project.id,investigationId:project.evidence?.id??null,modelId:project.evidence?.modelId??null,revision:project.evidence?.revision??null},source:q,fit,limitations:t('warning')};const u=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'})),a=el('a');a.href=u;a.download='groundsurf-hydraulic-interpretation.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)})));
  }
  const steps=el('details'),rows=el('textarea'),exponent=el('input'),stepResult=el('p'),stepReview=el('input');rows.rows=8;rows.style.width='100%';rows.placeholder='[{"rate":100,"dp":3,"reservoirDp":1,"sigma":0.1}, …]';exponent.type='number';exponent.step='.1';exponent.value='2';stepReview.type='checkbox';
  steps.append(el('summary',t('step')),el('p',t('stepNote')),rows,label('n',exponent),label('approve',stepReview),b('calc',()=>safe(()=>{if(!stepReview.checked)throw Error('Review required');const r=D2.stepLoss(JSON.parse(rows.value),Number(exponent.value));stepResult.textContent='B = '+r.B.toPrecision(5)+' bar/(m³/h) · C = '+r.C.toPrecision(5)+' bar/(m³/h)^n · χ² = '+r.chiSquared.toPrecision(5)+' · '+r.limitation})),stepResult);box.append(steps);
  const p=el('details'),input=el('textarea'),result=el('p');input.rows=5;input.style.width='100%';input.value=JSON.stringify({length:1950,verticalRise:1950,diameter:.2,roughness:.0001,rate:200,rho:1050,mu:.0006,efficiency:.75},null,2);
  const state=el('input');state.type='text';state.placeholder='20,72.5,120';
  p.append(el('summary',t('pipe')),el('p',t('pipeInput')),input,label('eos',state),b('eos',()=>safe(()=>{const a=state.value.split(',');if(a.length!==3||a.some(x=>!x.trim()))throw Error('Enter three values');const f=DeepModel.fluid(...a.map(Number));if(!f)throw Error('Outside D1 fluid domain');const v=JSON.parse(input.value);v.rho=f.rho;v.mu=f.mu;input.value=JSON.stringify(v,null,2);result.textContent='ρ = '+f.rho.toPrecision(6)+' kg/m³; μ = '+f.mu.toPrecision(6)+' Pa·s'})),b('calc',()=>safe(()=>{const r=D2.pipe(JSON.parse(input.value));result.textContent='v = '+r.velocity.toFixed(3)+' m/s · Re = '+r.Re.toFixed(0)+' · f = '+r.friction.toFixed(5)+' · Δp = '+r.lossBar.toFixed(3)+' bar · ρgL = '+r.hydrostaticBar.toFixed(3)+' bar · P = '+r.pumpKW.toFixed(3)+' kW'})),result);box.append(p);show();
 }
 return {render};
})();
