'use strict';
const D3UI=(()=>{
 const labels={
 title:'Reservoir simulation|Reservoirsimulation|Symulacja zbiornika',
 intro:'Numerical screening · homogeneous horizontal freshwater doublet · cell-centred FiPy. Not a calibrated reservoir, brine or wellbore model.|Numerisches Screening · homogene horizontale Süßwasser-Dublette · FiPy. Kein kalibriertes Reservoir-, Sole- oder Bohrlochmodell.|Analiza numeryczna · jednorodny poziomy dublet słodkowodny · FiPy. Nie jest to skalibrowany model złoża, solanki ani otworu.',
 demo:'Load synthetic freshwater case|Synthetischen Süßwasserfall laden|Wczytaj syntetyczny przykład',
 source:'Source / assumptions|Quelle / Annahmen|Źródło / założenia',
 review:'I reviewed the explicit parameters, freshwater approximation, local coordinates and closed reservoir boundaries.|Ich habe Parameter, Süßwasserannahme, lokale Koordinaten und geschlossene Grenzen geprüft.|Sprawdziłem parametry, przybliżenie słodkowodne, lokalne współrzędne i zamknięte granice.',
 run:'Run local simulation|Lokale Simulation starten|Uruchom lokalną symulację',
 request:'Export reviewed request|Geprüfte Anfrage exportieren|Eksportuj sprawdzone żądanie',
 result:'Open saved simulation result|Gespeichertes Ergebnis öffnen|Otwórz zapisany wynik',
 save:'Save result JSON|Ergebnis-JSON speichern|Zapisz wynik JSON',
 temperature:'Temperature (°C)|Temperatur (°C)|Temperatura (°C)',pressure:'Pressure change (bar)|Druckänderung (bar)|Zmiana ciśnienia (bar)',
 time:'Time (years)|Zeit (Jahre)|Czas (lata)',
 note:'Fixed colour range over saved frames. Pressure is change relative to initial pressure. Cell values are not wellhead or bottom-hole observations. Heat is a constant-cp gross proxy, not delivered heat.|Feste Farbskala über alle Zeitbilder. Druckänderung relativ zum Anfangsdruck. Zellwerte sind keine Bohrlochmessungen. Wärme ist ein Brutto-Näherungswert, keine Nutzwärme.|Stała skala kolorów. Zmiana ciśnienia względem początkowego. Wartości komórek nie są pomiarami otworowymi. Ciepło to przybliżona moc brutto, nie ciepło użytkowe.',
 running:'Simulation in progress · local engine|Simulation läuft · lokaler Solver|Trwa symulacja · lokalny silnik',
 offline:'Open the local engine to run. Offline browser can prepare requests and view saved results.|Lokalen Solver öffnen. Offline-Browser kann Anfragen und Ergebnisse anzeigen.|Otwórz lokalny silnik. Przeglądarka offline obsługuje żądania i zapisane wyniki.',
 imported:'Imported passive numerical result; consistency checks are not independent recomputation.|Importiertes passives Ergebnis; Konsistenzprüfung ist keine Neuberechnung.|Zaimportowany wynik pasywny; kontrola spójności nie jest ponownym obliczeniem.',
 d2:'D2 mapping (reviewed test thickness and viscosity)|D2-Umrechnung (geprüfte Mächtigkeit und Viskosität)|Przeliczenie D2 (sprawdzona miąższość i lepkość)',
 mapping:'Calculate proposal (does not change parameters)|Vorschlag berechnen (ändert keine Parameter)|Oblicz propozycję (nie zmienia parametrów)',
 grid:'Grid and geometry|Raster und Geometrie|Siatka i geometria',material:'Material and fluid assumptions|Material- und Fluidannahmen|Założenia materiałowe i płyn',
 op:'Operation|Betrieb|Praca',
 pcell:'Producer cell|Förderzelle|Komórka produkcyjna',icell:'Injector cell|Injektionszelle|Komórka chłonna'
 };
 const fields={widthM:'Width (m)|Breite (m)|Szerokość (m)',heightM:'Height (m)|Höhe (m)|Wysokość (m)',thicknessM:'Connected thickness (m)|Verbundene Mächtigkeit (m)|Miąższość połączona (m)',nx:'Cells X|Zellen X|Komórki X',ny:'Cells Y|Zellen Y|Komórki Y',permeabilityM2:'Intrinsic permeability (m²)|Permeabilität (m²)|Przepuszczalność (m²)',storagePaInv:'Linear storage (Pa⁻¹)|Speicherkoeffizient (Pa⁻¹)|Magazynowanie (Pa⁻¹)',porosity:'Porosity (fraction)|Porosität (Anteil)|Porowatość (ułamek)',fluidDensity:'Fluid density (kg/m³)|Fluiddichte (kg/m³)|Gęstość płynu (kg/m³)',fluidViscosityPaS:'Viscosity (Pa·s)|Viskosität (Pa·s)|Lepkość (Pa·s)',fluidCp:'Fluid heat capacity (J/kg/K)|Fluidwärmekapazität (J/kg/K)|Ciepło właściwe płynu (J/kg/K)',fluidK:'Fluid conductivity (W/m/K)|Fluidwärmeleitfähigkeit (W/m/K)|Przewodność płynu (W/m/K)',rockDensity:'Rock density (kg/m³)|Gesteinsdichte (kg/m³)|Gęstość skały (kg/m³)',rockCp:'Rock heat capacity (J/kg/K)|Gesteinswärmekapazität (J/kg/K)|Ciepło właściwe skały (J/kg/K)',rockK:'Rock conductivity (W/m/K)|Gesteinswärmeleitfähigkeit (W/m/K)|Przewodność skały (W/m/K)',initialPressurePa:'Initial absolute pressure (Pa)|Absoluter Anfangsdruck (Pa)|Ciśnienie początkowe bezwzględne (Pa)',initialTempC:'Initial temperature (°C)|Anfangstemperatur (°C)|Temperatura początkowa (°C)',injectionTempC:'Injection temperature (°C)|Injektionstemperatur (°C)|Temperatura zatłaczania (°C)',rateM3H:'Matched rate per well (m³/h)|Gleiche Rate je Bohrung (m³/h)|Równa wydajność otworów (m³/h)',years:'Duration (years)|Dauer (Jahre)|Czas (lata)',steps:'Fixed timesteps|Feste Zeitschritte|Kroki czasowe',producerI:'Producer X index (0-based)|Förderindex X (ab 0)|Indeks produkcji X (od 0)',producerJ:'Producer Y index (0-based)|Förderindex Y (ab 0)|Indeks produkcji Y (od 0)',injectorI:'Injector X index (0-based)|Injektionsindex X (ab 0)|Indeks zatłaczania X (od 0)',injectorJ:'Injector Y index (0-based)|Injektionsindex Y (ab 0)|Indeks zatłaczania Y (od 0)'};
 function render(parent,project,language,changed){
  const l=Math.max(0,['en','de','pl'].indexOf(language)),t=k=>I18N.pick('d3',k,language,(labels[k]??fields[k]??k).split('|')[l]??k);
  const el=(tag,txt)=>{const a=document.createElement(tag);if(txt!==undefined)a.textContent=txt;return a};
  const b=(key,fn)=>{const a=el('button',t(key));a.type='button';a.onclick=fn;return a};
  const label=(key,input)=>{const a=el('label',t(key));a.append(input);return a};
  const box=el('section');parent.append(box);box.append(el('h2',t('title')),el('p',t('intro')));
  let q=project.d3?.request?structuredClone(project.d3.request):null,r=null,busy=false;
  const status=el('p'),output=el('div'),form=el('div');status.setAttribute('role','status');
  const review=el('input');review.type='checkbox';
  const save=(name,data)=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
  const assoc=()=>({projectId:project.id,investigationId:project.evidence?.id??null,modelId:project.evidence?.modelId??null,revision:project.evidence?.revision??null});
  const safe=fn=>{try{fn();status.textContent=''}catch(e){status.textContent=e.message}};
  function remember(){if(q){q.approved=false;project.d3={request:structuredClone(q)};changed()}}
  function invalidate(){r=null;review.checked=false;remember();output.replaceChildren();update()}
  function drawForm(){
   form.replaceChildren();if(!q){update();return}
   const source=el('textarea');source.rows=2;source.style.width='100%';source.value=q.source;source.oninput=()=>{q.source=source.value;invalidate()};
   form.append(label('source',source));
   for(const [title,keys] of [['grid',['widthM','heightM','thicknessM','nx','ny','producerI','producerJ','injectorI','injectorJ']],['material',['permeabilityM2','storagePaInv','porosity','fluidDensity','fluidViscosityPaS','fluidCp','fluidK','rockDensity','rockCp','rockK']],['op',['initialPressurePa','initialTempC','injectionTempC','rateM3H','years','steps']]]){
    const d=el('details');d.open=title!=='material';d.append(el('summary',t(title)));const grid=el('div');grid.className='deep-grid';
    for(const k of keys){const a=el('input');a.type='number';a.step=D3.ints.includes(k)?'1':'any';a.min=D3.bounds[k][0];a.max=D3.bounds[k][1];a.value=q.parameters[k]??'';a.oninput=()=>{q.parameters[k]=a.value===''?null:Number(a.value);invalidate()};grid.append(label(k,a))}
    d.append(grid);form.append(d);
   }
   update();
  }
  const exportRequest=b('request',()=>safe(()=>{const a=approved();save('groundsurf-ht-request.json',a)}));
  const run=b('run',async()=>{
   let a;try{a=approved()}catch(e){status.textContent=e.message;return}
   busy=true;update();status.textContent=t('running');
   try{
    if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(location.origin))throw Error(t('offline'));
    const session=await fetch('/api/session').then(x=>x.json());if(!session.htAvailable)throw Error(t('offline'));
    const response=await fetch('/api/ht-simulate',{method:'POST',headers:{'Content-Type':'application/json','X-GroundSurf-Token':session.token},body:JSON.stringify(a)});
    if(!response.ok)throw Error('Local engine '+response.status+' · '+(await response.json()).error);
    const v=D3.result(await response.json(),a);
    if(!box.isConnected||!review.checked||D3.stable({...q,approved:true})!==D3.stable(a))return;
    r=v;showResult(false);status.textContent='';
   }catch(e){status.textContent=e.message}finally{busy=false;update()}
  });
  function approved(){if(!review.checked||!q)throw Error('Review required');return D3.request({...q,approved:true})}
  function update(){run.disabled=exportRequest.disabled=busy||!q||!review.checked;review.disabled=busy||!q;}
  review.onchange=update;
  const load=el('input');load.type='file';load.accept='.json';load.onchange=async()=>{try{const f=load.files[0];if(!f)return;if(f.size>8000000)throw Error('Result size limit');r=D3.result(JSON.parse(await f.text()));showResult(true);status.textContent=t('imported')}catch(e){status.textContent=e.message}finally{load.value=''}};
  box.append(b('demo',()=>safe(()=>{if(busy)return;q=D3.example();q.association=assoc();invalidate();drawForm()})),label('result',load),form,label('review',review),run,exportRequest,status,output);
  if(project.d2?.test&&project.d2?.settings){
   const d=el('details'),h=el('input'),mu=el('input'),message=el('p');h.type=mu.type='number';h.step=mu.step='any';h.placeholder='m';mu.placeholder='Pa·s';
   d.append(el('summary',t('d2')),label('thicknessM',h),label('fluidViscosityPaS',mu),b('mapping',()=>safe(()=>{const fit=D2.fit(project.d2.test,project.d2.settings),rho=project.d2.test.rho,b=Number(h.value),v=Number(mu.value);if(!fit.identifiable||!(b>0&&v>0))throw Error('Reviewed identifiable fit, thickness and viscosity required');message.textContent='k = '+(fit.T*v/(rho*9.80665*b)).toExponential(6)+' m² · storage = '+(fit.S/(rho*9.80665*b)).toExponential(6)+' Pa⁻¹ · '+project.d2.test.id+' (review and copy manually)'})),message);box.append(d);
  }
  function showResult(imported){
   output.replaceChildren();const p=r.request.parameters,frames=r.frames,mode=el('select'),slider=el('input'),canvas=el('canvas'),info=el('p'),history=el('canvas');
   for(const k of ['temperature','pressure']){const o=el('option',t(k));o.value=k;mode.append(o)}
   slider.type='range';slider.min=0;slider.max=frames.length-1;slider.value=frames.length-1;slider.setAttribute('aria-label',t('time'));
   canvas.width=800;canvas.height=600;canvas.style.width='100%';canvas.style.maxWidth='800px';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Reservoir field');
   history.width=800;history.height=220;history.style.width='100%';history.style.maxWidth='800px';history.setAttribute('role','img');history.setAttribute('aria-label','Producer cell temperature history');
   const maxP=Math.max(.001,...frames.map(f=>Math.max(...f.pressureChangeBar.map(Math.abs))));
   function draw(){
    const f=frames[Number(slider.value)],c=canvas.getContext('2d'),v=mode.value==='temperature'?f.temperatureC:f.pressureChangeBar;
    const w=760,h=520,scale=Math.min(w/p.widthM,h/p.heightM),dx=r.grid.dx*scale,dy=r.grid.dy*scale,x0=20,y0=20;
    c.fillStyle='#212121';c.fillRect(0,0,800,600);
    const lo=mode.value==='temperature'?p.injectionTempC:-maxP,hi=mode.value==='temperature'?p.initialTempC:maxP;
    for(let j=0;j<p.ny;j++)for(let i=0;i<p.nx;i++){const a=Math.max(0,Math.min(1,(v[j*p.nx+i]-lo)/(hi-lo||1)));c.fillStyle='hsl('+Math.round(220*(1-a))+' 68% 48%)';c.fillRect(x0+i*dx,y0+(p.ny-1-j)*dy,dx+.5,dy+.5)}
    c.font='15px system-ui';c.fillStyle='#fff';for(const [id,name] of [[r.grid.wells.producer,'P'],[r.grid.wells.injector,'I']]){const x=x0+(id%p.nx+.5)*dx,y=y0+(p.ny-.5-Math.floor(id/p.nx))*dy;c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill();c.fillText(name,x+8,y-7)}
    c.fillText(t(mode.value)+' · '+lo.toFixed(2)+' → '+hi.toFixed(2)+' · '+p.widthM+' × '+p.heightM+' m',20,570);
    info.textContent=t('time')+' '+(f.timeS/D3.YEAR).toFixed(2)+' · '+t('pcell')+' '+f.producerCellTempC.toFixed(3)+' °C · Δp '+((f.producerCellPressurePa-p.initialPressurePa)/1e5).toFixed(2)+' bar · '+t('icell')+' Δp '+((f.injectorCellPressurePa-p.initialPressurePa)/1e5).toFixed(2)+' bar · '+f.grossHeatProxyMW.toFixed(3)+' MW';
   }
   const c=history.getContext('2d');c.fillStyle='#212121';c.fillRect(0,0,800,220);c.strokeStyle='#7faed0';c.lineWidth=2;c.beginPath();
   frames.forEach((f,i)=>{const x=50+710*f.timeS/(p.years*D3.YEAR),y=180-145*(f.producerCellTempC-p.injectionTempC)/(p.initialTempC-p.injectionTempC||1);if(i)c.lineTo(x,y);else c.moveTo(x,y)});c.stroke();c.fillStyle='#fff';c.font='13px system-ui';c.fillText(p.initialTempC+' °C',5,35);c.fillText(p.injectionTempC+' °C',5,180);c.fillText('0 → '+p.years+' yr · '+t('pcell'),50,210);
   slider.oninput=mode.onchange=draw;
   output.append(el('h3',r.engine+' · '+r.status),el('p',t('note')),el('p',r.request.source),mode,slider,info,canvas,history,
    el('p','ΔE / E = '+r.diagnostics.relativeEnergyResidual.toExponential(3)+' · ΔQ local = '+r.diagnostics.maxLocalVolumeResidualM3S.toExponential(3)+' m³/s · '+(r.diagnostics.cumulativeHeatProxyJ/3.6e12).toFixed(2)+' GWh gross proxy'),
    el('p',r.limitations.join(' ')),b('save',()=>save('groundsurf-ht-result.json',r)));
   if(imported)output.append(el('p',t('imported')));draw();
  }
  drawForm();
 }
 return {render};
})();
