'use strict';
(function(root){
let context=null,initialized=false;
function state(){
 if(!context)return null;
 if($('site').value!==context.name||$('jurisdiction').value!==context.jurisdiction)return null;
 return SiteLink.validate(context);
}
function refresh(){
 if(!initialized)return;
 if(context&&!state())context=null;
 $('qgis-site-info').textContent=context?t('qgisLinked')+' · '+context.name+' · '+context.id:t('qgisNone');
 $('qgis-site-clear').disabled=!context;
}
function validateState(v){if(v!=null)SiteLink.validate(v);}
function restore(v){validateState(v);context=v==null?null:SiteLink.validate(v);refresh();}
function init(){
 initialized=true;refresh();
 $('qgis-site-file').addEventListener('change',async()=>{
 try{const f=$('qgis-site-file').files[0];if(!f||f.size>2000000)throw Error();const v=SiteLink.validate(JSON.parse(await f.text()));
 if(!confirm(t('qgisReview')+'\n'+v.name+' · '+v.jurisdiction+'\n'+v.geometry.type))return;
 // A spatial handoff is not a geological or engineering model. Existing
 // scientific inputs are retained; they must be reviewed for the new site.
 if(TRTUI.evidence())$('trt-detach').click();
 $('site').value=v.name;$('jurisdiction').value=v.jurisdiction;context=v;
 approved=false;$('approve').checked=false;
 for(const id of ['field-approve','fls-approve','cmp-approve','ens-approve','rob-approve','trt-approve'])$(id).checked=false;
 render();
 }catch{alert(t('qgisInvalid'))}finally{$('qgis-site-file').value='';$('qgis-site-file').dispatchEvent(new Event('site-import-complete'))}
 });
 $('qgis-site-clear').addEventListener('click',()=>{context=null;render()});
}
root.SiteLinkUI={state,refresh,validateState,restore,init};
})(globalThis);
