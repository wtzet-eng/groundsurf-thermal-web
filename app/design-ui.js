'use strict';
const DesignUI=(()=>{
let study=null,busy=false,stop=false,epoch=0;
const messages={
 en:['Explore spatial alternatives','Start from reviewed layout','Duplicate','Save layout','Apply constraints','Evaluate feasible designs','Stop after current design','Name','Spatial and cost assumptions','Original and alternatives','Evaluated non-dominated designs','Pending','Study complete','Study incomplete','Import projected site polygons','Mean fluid temperature at the coldest step of each borehole','History of the coldest borehole','Run the local engine and approve an explicit layout first.','Active / drilled (m)','Cost','Cold / hot (°C)','Neighbour / spread (K)','Thermal limits','Keep this comparison and start again?'],
 de:['Räumliche Varianten','Geprüfte Anordnung übernehmen','Duplizieren','Variante speichern','Vorgaben anwenden','Zulässige Varianten berechnen','Nach aktueller Variante stoppen','Name','Räumliche und wirtschaftliche Annahmen','Ausgangslage und Varianten','Nicht dominierte berechnete Varianten','Ausstehend','Vergleich abgeschlossen','Vergleich unvollständig','Projizierte Standortpolygone laden','Mittlere Fluidtemperatur am kältesten Zeitpunkt je Bohrung','Verlauf der kältesten Bohrung','Lokalen Rechenkern starten und einzelne Bohrungen bestätigen.','Aktiv / gebohrt (m)','Kosten','Kalt / warm (°C)','Nachbarn / Streuung (K)','Temperaturgrenzen','Diesen Vergleich ersetzen?'],
 pl:['Warianty rozmieszczenia','Użyj zatwierdzonego układu','Powiel','Zapisz wariant','Zastosuj ograniczenia','Oblicz dopuszczalne warianty','Zatrzymaj po tym wariancie','Nazwa','Założenia przestrzenne i kosztowe','Układ pierwotny i warianty','Niezdominowane obliczone warianty','Oczekuje','Porównanie zakończone','Porównanie niepełne','Wczytaj poligony w układzie metrycznym','Średnia temperatura płynu w najzimniejszym kroku każdego otworu','Przebieg temperatury najzimniejszego otworu','Uruchom lokalny silnik i zatwierdź układ otworów.','Aktywna / wiercona (m)','Koszt','Min. / maks. (°C)','Sąsiedzi / rozrzut (K)','Limity temperatury','Zastąpić to porównanie?']};
messages.en[23]='Replace this comparison?';
messages.en.push('Open design investigation','Regenerate alternatives from original','Captured assumptions');
messages.de.push('Variantenstudie öffnen','Varianten aus Ausgangslage neu erzeugen','Gespeicherte Annahmen');
messages.pl.push('Otwórz analizę wariantów','Wygeneruj ponownie z układu pierwotnego','Zapisane założenia');
const labels=()=>{const l=document.documentElement.dataset.locale||document.documentElement.lang;return messages[l]||messages.en.map((v,i)=>I18N.pick('design',String(i),l,v));};
const q=id=>document.getElementById('ds-'+id);
const note=s=>{q('status').textContent=s};
const selected=()=>study.items.find(a=>a.id===q('select').value)||study.items[0];
function edit(){if(!study)return;const a=selected();q('name').value=a.name;q('csv').value=Layout.csv(a.geometry);
 q('csv').readOnly=a.id==='original';q('save').disabled=a.id==='original';}
function svg(tag,attrs){const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node}
function charts(rows){
 const chart=q('charts');chart.replaceChildren();if(!rows.length)return;
 const regs=Design.regions(study.rules.site,study.base.geometry.crs),coords=rows.flatMap(row=>row.item.geometry.boreholes.map(b=>[b.x,b.y])).concat(regs.flatMap(z=>z.ring));
 const xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]),left=Math.min(...xs),bottom=Math.min(...ys);
 const scale=145/Math.max(1,Math.max(...xs)-left,Math.max(...ys)-bottom);
 const xy=p=>[12+(p[0]-left)*scale,164-(p[1]-bottom)*scale];
 const lo=Math.min(...rows.map(r=>r.low)),hi=Math.max(...rows.map(r=>r.high));
 for(const row of rows){const cap=document.createElement('p');cap.textContent=row.item.name+' · '+labels()[15]+' ('+lo.toFixed(2)+' … '+hi.toFixed(2)+' °C)';chart.append(cap);
 const plan=svg('svg',{viewBox:'0 0 360 180',width:'100%','aria-label':labels()[15]});
 for(const z of regs)plan.append(svg('polygon',{points:z.ring.map(p=>xy(p).join(',')).join(' '),fill:z.role==='boundary'?'none':'#aaa6',stroke:'currentColor'}));
 const series=row.item.result.spatialResponse.boreholes;
 row.item.geometry.boreholes.forEach((b,i)=>{const [cx,cy]=xy([b.x,b.y]),t=Math.min(...series[i].fluidC);
 const colour='hsl('+Math.round(230*(1-(t-lo)/Math.max(.000001,hi-lo)))+' 72% 54%)';
 plan.append(svg('circle',{cx,cy,r:4,fill:colour}));const id=svg('text',{x:cx+5,y:cy,'font-size':7,fill:'currentColor'});id.textContent=b.id;plan.append(id)});
 const h=series.find(b=>b.id===row.worst),points=h.fluidC.map((v,i)=>[197+150*i/Math.max(1,h.fluidC.length-1),160-135*(v-lo)/Math.max(.000001,hi-lo)]);
 plan.append(svg('polyline',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:'currentColor'}));
 chart.append(plan);const legend=document.createElement('small');legend.textContent=labels()[16]+' · '+row.worst+' · 1–'+points.length+' ('+study.base.years+' y)';chart.append(legend);
 }}
function render(){
 document.querySelectorAll('[data-ds]').forEach(n=>n.textContent=labels()[Number(n.dataset.ds)]);
 q('body').hidden=!study;if(!study){q('snapshot').textContent='';return;}
 q('snapshot').textContent=labels()[26]+' · '+study.base.site+' · '+study.base.geometry.crs+' · k = '+study.base.ground.k+' W/(m·K) · '+study.base.years+' y';
 const previous=q('select').value;q('select').replaceChildren(...study.items.map(a=>new Option(a.name,a.id)));
 q('select').value=study.items.some(a=>a.id===previous)?previous:study.items[0].id;
 const rows=[],table=q('table');table.replaceChildren();const head=table.insertRow();
 for(const x of [7,18,19,20,21,22])head.insertCell().textContent=labels()[x];
 let pending=0;
 for(const a of study.items){const tr=table.insertRow(),problems=Design.issues(a.geometry,study.base.geometry,study.rules);
 tr.insertCell().textContent=a.name;if(problems.length){tr.insertCell().textContent=problems.join(', ');continue}
 if(!a.result){pending++;tr.insertCell().textContent=labels()[11];continue}
 const m=Design.metrics(a,study.rules);rows.push({...m,id:a.id,item:a});
 for(const val of [m.active.toFixed(1)+' / '+m.drilled.toFixed(1),m.cost===null?'—':m.cost.toFixed(0)+' '+study.rules.currency,m.low.toFixed(3)+' / '+m.high.toFixed(3)+' · '+m.worst,m.interference.toFixed(3)+' / '+m.spread.toFixed(3),m.thermal?'✓':'×'])tr.insertCell().textContent=val;
 }
 const ids=Design.frontier(rows,study.rules.objectives);q('front').textContent=labels()[pending?13:12]+' · '+labels()[10]+': '+rows.filter(r=>ids.includes(r.id)).map(r=>r.item.name).join(', ');
 charts(rows);edit();
}
function restore(v){epoch++;stop=true;study=v||null;render();if(study)q('rules').value=JSON.stringify(study.rules,null,2)}
function bind(id,fn){q(id).onclick=async()=>{try{await fn()}catch(e){note(e.message)}}}
function init(){
 bind('start',()=>{if(busy)return;if(!$('fls-approve').checked)throw Error(labels()[17]);if(study&&!confirm(labels()[23]))return;
 const base=FLS.request({...FLSUI.scenario(),spatialDetails:true}),rules=structuredClone(Design.defaults);
 const items=Design.generate(base.geometry,rules).filter(a=>{try{FLS.request({...base,geometry:a.geometry});return true}catch{return false}});
 restore(Design.validate({schema:'groundsurf.thermal.design.v1',base,rules,items}));note(base.site+' · '+base.geometry.crs)});
 q('load').onchange=async()=>{try{const file=q('load').files[0];if(!file||file.size>24000000)throw Error('24 MB');
 const next=Design.validate(JSON.parse(await file.text()));if(busy||study&&!confirm(labels()[23]))return;restore(next);note('')}catch(e){note(e.message)}finally{q('load').value=''}};
 bind('generate',()=>{if(!confirm(labels()[23]))return;
 const items=Design.generate(study.base.geometry,study.rules).filter(a=>{try{Design.request(study,a);return true}catch{return false}});
 items[0]=study.items[0];study.items=items;render()});
 q('select').onchange=edit;
 bind('dup',()=>{if(study.items.length>=8)throw Error('8 max');const a=structuredClone(selected());let i=1;while(study.items.some(b=>b.id==='copy-'+i))i++;a.id='copy-'+i;a.name=a.id;study.items.push(a);render();q('select').value=a.id;edit()});
 bind('save',()=>{const a=selected();if(a.id==='original')return;const name=q('name').value.trim();if(!name)throw Error(labels()[7]);
 const geometry=Layout.parse(q('csv').value,study.base.geometry.crs,a.geometry.source,study.base.ground.burialDepthM);Design.request(study,{geometry});if(FLS.stable(a.geometry)!==FLS.stable(geometry))a.result=null;Object.assign(a,{geometry,name});render()});
 bind('apply',()=>{study.rules=Design.rules(JSON.parse(q('rules').value),study.base.geometry);render()});
 q('file').onchange=async()=>{try{const f=q('file').files[0];if(!f||f.size>100000)throw Error('100 kB');const s=study;
 const site=JSON.parse(await f.text());if(s!==study||busy)return;const rules=Design.rules({...JSON.parse(q('rules').value),site},s.base.geometry);q('rules').value=JSON.stringify(rules,null,2);study.rules=rules;render()}catch(e){note(e.message)}finally{q('file').value=''}};
 bind('stop',()=>{stop=true});bind('run',async()=>{if(busy||!study)return;if(!FLSUI.hasSession())throw Error(labels()[17]);
 // Reject unapplied criteria before running a potentially costly batch.
 if(FLS.stable(Design.rules(JSON.parse(q('rules').value),study.base.geometry))!==FLS.stable(study.rules))throw Error(labels()[4]);
 const ticket=epoch;busy=true;stop=false;q('controls').disabled=true;q('start').disabled=true;
 try{for(const [i,a] of study.items.entries()){if(stop||ticket!==epoch)break;if(a.result||Design.issues(a.geometry,study.base.geometry,study.rules).length)continue;
 note((i+1)+' / '+study.items.length+' · '+a.name);const req=Design.request(study,a),r=await FLSUI.execute(req);if(ticket!==epoch)break;a.result=FLS.validateResult(r,req);render()}note('')}
 finally{busy=false;q('controls').disabled=false;q('start').disabled=false;render()}});
 render();
}
return {init,render,restore,state:()=>study,validateState:v=>{if(v!=null)Design.validate(v)}};
})();
