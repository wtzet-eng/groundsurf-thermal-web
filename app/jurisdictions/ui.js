'use strict';
const JurisdictionUI=(()=>{
 const text=(key,lang)=>JurisdictionCopy[key]?.[lang]??JurisdictionCopy[key]?.en??key;
 const name=(code,lang)=>text(code,lang);
 function render(parent,record,lang){
  const node=(tag,value)=>{const a=document.createElement(tag);a.textContent=value;return a;};
  const box=node('div','');box.className='jurisdiction-advice';
  box.append(node('p',text('notice',lang)));
  if(record.country==='GB-ENG')box.append(node('p',text('engScope',lang)));
  if(record.guidance)box.append(node('p',text(record.guidance,lang)));
  if(record.authority)box.append(node('p',text('authority',lang)+': '+record.authority));
  else box.append(node('p',text('missing',lang)));
  if(record.reviewed)box.append(node('small',text('reviewed',lang)+': '+record.reviewed+' · '+record.registryVersion));
  const ul=node('ul','');for(const [title,url] of record.sources){const li=node('li',''),a=node('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';li.append(a);ul.append(li);}
  box.append(ul);parent.append(box);
 }
 return {text,name,render};
})();
