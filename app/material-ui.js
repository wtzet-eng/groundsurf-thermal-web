'use strict';
(function(root){
let logId=null, index='',material='',scenario='typ';
function refresh(){
 const log=getLog();
 if(logId!==log){logId=log;index='';material='';scenario='typ'}
 const i=$('lib-interval'),m=$('lib-material'),s=$('lib-scenario');
 i.replaceChildren(option('',t('libSelect')));if(log)log.intervals.forEach((v,j)=>i.append(option(String(j),fmt(v.from)+'–'+fmt(v.to)+' m · '+v.unit)));
 m.replaceChildren(option('',t('libSelect')));for(const v of Materials.entries)m.append(option(v.id,t(v.id)));
 s.replaceChildren(option('min',t('libMin')),option('typ',t('libTyp')),option('max',t('libMax')));
 i.value=index;m.value=material;s.value=scenario;
 preview();
}
function preview(){
 const v=Materials.entries.find(x=>x.id===material);
 $('lib-preview').textContent=v?t('libRange')+': '+fmt(v.min,3)+'–'+fmt(v.max,3)+' W/m·K; k = '+fmt(v[scenario],3)+' W/m·K; '+t('libC')+': '+fmt(v.c,3)+' MJ/m³·K':'';
 $('lib-apply').disabled=!getLog()||index===''||!v||!profileMode();
}
function invalidate(a,editedKey){if(a.reference.includes('library=1')&&editedKey!=='reference'){a.reference='';if(editedKey!=='status')a.status='assumed'}approved=false;$('approve').checked=false;}
function init(){
 $('lib-interval').addEventListener('change',()=>{index=$('lib-interval').value;preview()});
 $('lib-material').addEventListener('change',()=>{material=$('lib-material').value;preview()});
 $('lib-scenario').addEventListener('change',()=>{scenario=$('lib-scenario').value;preview()});
 $('lib-apply').addEventListener('click',()=>{const log=getLog();if(!profileMode()||!log||index===''||!log.intervals[Number(index)]||!material)return;if(!confirm(t('libConfirm')))return;
 getA()[Number(index)]=Materials.assign(material,scenario);approved=false;$('approve').checked=false;renderTable();render();$('lib-message').textContent=t('libApplied');
 });
}
root.LibraryUI={refresh,preview,init,invalidate};
})(globalThis);
