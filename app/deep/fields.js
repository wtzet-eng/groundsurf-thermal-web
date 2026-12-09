'use strict';
// Unit, domain and display metadata. Numeric inputs are stored in the displayed unit.
const DeepFields = (() => {
  const groups = {};
  function field(group, id, label, unit = '', min = null, max = null, options = null) {
    groups[id] = {group, label: label.split('|'), unit, min, max, options};
  }
  field('site','name','Investigation|Untersuchung|Badanie');
  field('site','country','Jurisdiction|Land|Jurysdykcja','','','',(typeof module!=='undefined'?require('../profiles'):globalThis.Rules).codes);
  field('site','crs','Metric plan CRS or local frame|Metrisches Plan-KBS oder lokales System|Metryczny układ współrzędnych');
  field('site','frame','Coordinate type|Koordinatentyp|Typ współrzędnych','','','',['metric','other']);
  field('site','datum','Vertical reference (depth positive down)|Höhenbezug (Tiefe positiv abwärts)|Odniesienie pionowe (głębokość rośnie w dół)');
  field('reservoir','formation','Reservoir formation|Speicherformation|Formacja zbiornikowa');
  field('reservoir','top','Reservoir top|Reservoiroberkante|Strop zbiornika','m',0);
  field('reservoir','gross','Gross thickness|Bruttomächtigkeit|Miąższość brutto','m',0.001);
  field('reservoir','net','Connected net thickness|Verbundene Nettomächtigkeit|Połączona miąższość netto','m',0.001);
  field('reservoir','fraction','Independent net-to-gross ratio|Unabhängiges Netto-Brutto-Verhältnis|Niezależny stosunek netto do brutto','1',0.000001,1);
  field('reservoir','temp','Reservoir temperature|Reservoirtemperatur|Temperatura zbiornika','°C',20,105);
  field('reservoir','pressure','Absolute formation pressure|Absoluter Formationsdruck|Ciśnienie bezwzględne złożowe','MPa',0.5,30);
  field('reservoir','sal','NaCl equivalent mass salinity|NaCl-äquivalente Massensalinität|Zasolenie masowe w przeliczeniu na NaCl','g/kg',0,200);
  field('reservoir','chemistry','Fluid composition / laboratory source|Fluidchemie / Laborquelle|Skład płynu / źródło laboratoryjne');
  field('reservoir','fluid','Fluid representation|Fluidmodell|Model płynu','','','',['NaCl']);
  field('reservoir','kh','Isotropic horizontal permeability|Horizontale isotrope Permeabilität|Izotropowa przepuszczalność pozioma','mD',0.000001);
  field('reservoir','kv','Vertical permeability|Vertikale Permeabilität|Przepuszczalność pionowa','mD',0.000001);
  field('reservoir','phi','Connected porosity|Verbundene Porosität|Porowatość efektywna','1',0.000001,0.999999);
  field('reservoir','rockC','Rock matrix volumetric heat capacity|Volumetrische Wärmekapazität der Gesteinsmatrix|Objętościowa pojemność cieplna szkieletu','MJ/(m³ K)',0.001);
  field('reservoir','conductivity','Rock thermal conductivity|Wärmeleitfähigkeit des Gesteins|Przewodność cieplna skały','W/(m K)',0.001);
  field('reservoir','extent','Reservoir extent / known boundaries|Ausdehnung / bekannte Grenzen|Zasięg zbiornika / znane granice');
  field('reservoir','boundary','Flow boundary model|Strömungsrandbedingung|Model granic przepływu','','','',['infinite','other']);
  for (const [prefix,en,de,pl] of [['prod','Producer','Produzent','Otwór wydobywczy'],['inj','Injector','Injektor','Otwór chłonny']]) {
    const well=(id,label,unit='',min=null,max=null)=>field('wells',prefix+id,
      [en,de,pl].map((s,i)=>s+' · '+label.split('|')[i]).join('|'),unit,min,max);
    well('Id','identifier|Kennung|identyfikator');
    well('X','easting|Ostwert|współrzędna E','m',-1e8,1e8);
    well('Y','northing|Nordwert|współrzędna N','m',-1e8,1e8);
    well('Depth','penetration below top|Eindringtiefe unter Oberkante|penetracja poniżej stropu','m',0.001);
    well('Radius','effective radius|wirksamer Radius|promień efektywny','m',0.001,2);
    well('Skin','skin factor|Skin-Faktor|współczynnik skin','1',-10,100);
  }
  field('wells','completion','Completion model|Ausbaumodell|Model udostępnienia','','','',['full','other']);
  field('production','flow','Production at reservoir conditions|Förderrate bei Reservoirbedingungen|Wydajność w warunkach złożowych','m³/h',0,10000);
  field('production','cold','Reinjection temperature|Reinjektionstemperatur|Temperatura zatłaczania','°C',20,105);
  field('production','surfaceP','Heat exchanger absolute pressure|Absolutdruck am Wärmetauscher|Ciśnienie bezwzględne wymiennika','MPa',0.5,30);
  field('production','hx','Fraction delivered at secondary outlet|Anteil am sekundären Ausgang|Udział dostarczony na wyjściu wtórnym','1',0,1);
  field('production','util','Utilisation while available|Nutzung während Verfügbarkeit|Wykorzystanie w czasie dostępności','1',0,1);
  field('production','availability','Annual availability|Jahresverfügbarkeit|Dostępność roczna','1',0,1);
  field('production','years','Operating duration|Betriebsdauer|Okres pracy','yr',1,100);
  field('production','eff','Reservoir pumping efficiency|Pumpenwirkungsgrad|Sprawność pompowania','1',0.001,1);
  field('production','cp','Educational constant heat capacity|Konstante Wärmekapazität für Lehrbeispiel|Stałe ciepło właściwe do porównania','kJ/(kg K)',0.001,10);
  field('production','hydraulics','Hydraulic method|Hydraulikverfahren|Metoda hydrauliczna','','','',['radial','indices']);
  field('production','pi','Effective productivity index|Effektiver Produktivitätsindex|Efektywny wskaźnik produktywności','m³/(h bar)',0.000001);
  field('production','ii','Effective injectivity index|Effektiver Injektivitätsindex|Efektywny wskaźnik chłonności','m³/(h bar)',0.000001);
  field('reservoir','labRho','Observed fluid density|Beobachtete Fluiddichte|Zaobserwowana gęstość płynu','kg/m³',1,2500);
  field('reservoir','labMu','Observed dynamic viscosity|Beobachtete dynamische Viskosität|Zaobserwowana lepkość dynamiczna','mPa s',0.001,100);
  field('production','supply','Required delivery temperature|Erforderliche Vorlauftemperatur|Wymagana temperatura zasilania','°C',0,200);
  field('production','approach','Hot-end approach temperature|Heiße Grädigkeit|Różnica temperatur na gorącym końcu','K',0,50);
  field('production','cop','Assumed heating COP at lift|Angenommene Leistungszahl bei Temperaturhub|Założony COP grzania przy podnoszeniu temperatury','1',1.01,12);
  field('production','viscosityFactor','Hydraulic viscosity multiplier|Viskositätsfaktor für Hydraulik|Mnożnik lepkości w hydraulice','1',0.1,10);
  return groups;
})();
if (typeof module !== 'undefined') module.exports = DeepFields;
