'use strict';
const DeepDemo = (() => {
  const municipal='https://wiadomosci.szczecin.eu/artykul/inwestycje/odwiert-geotermalny-w-szczecinie-prawie-2-kilometry-w-glab-ziemi';
  const regional='https://bip.um.szczecin.pl/files/D2358AF3117C40D4BC0F9EF55EC73C10/1185.pdf#page=162';
  function create() {
    const data={name:'Szczecin Dąbie · D1',country:'PL',frame:'metric',crs:'LOCAL:D1-metre-grid',datum:'D1 local ground = 0 m',
      formation:'Lower Jurassic sandstone analogue',top:1800,gross:80,net:50,temp:72.5,pressure:19,sal:115,
      fluid:'NaCl',kh:250,kv:25,phi:.18,rockC:2.35,conductivity:2.6,boundary:'infinite',
      prodId:'D1-P',injId:'D1-I',prodX:0,prodY:0,injX:900,injY:0,prodDepth:80,injDepth:80,
      prodRadius:.12,injRadius:.12,prodSkin:1,injSkin:2,completion:'full',flow:200,cold:35,
      surfaceP:1,hx:.9,util:.8,availability:.95,years:25,eff:.72,cp:3.85,hydraulics:'radial'};
    const fields=Object.fromEntries(Object.entries(data).map(([k,value])=>[k,{value,origin:'assumed',source:'D1 synthetic scenario'}]));
    fields.flow={value:200,origin:'regional',source:municipal+' · exploration target'};
    fields.temp.source=municipal+' · midpoint of anticipated 70–75 °C';
    fields.formation={value:data.formation,origin:'interpreted',source:regional};
    fields.sal.source='D1 synthetic NaCl mass fraction. Municipal mineralisation range is 120–130 g/L at an unspecified reference state.';
    return {schema:'groundsurf.thermal.open-loop.v1',id:'dabie-synthetic-d1',fields,evidence:null,
      sensitivity:{kh:[100,500],net:[35,65],temp:[70,75],sal:[95,135],flow:[100,220],cold:[25,45],
        separation:[600,1200],prodSkin:[0,3],injSkin:[0,4]}};
  }
  return {create,municipal,regional};
})();
if(typeof module!=='undefined') module.exports=DeepDemo;
