'use strict';
const DeepReference = (() => {
  const inputs = {
  "Reservoir Model": 4,
  "Drawdown Parameter": 0.001,
  "Reservoir Depth": 2.0,
  "Number of Segments": 1,
  "Gradient 1": 35.0,
  "Surface Temperature": 15,
  "Number of Production Wells": 1,
  "Number of Injection Wells": 1,
  "Production Well Diameter": 8.5,
  "Injection Well Diameter": 8.5,
  "Ramey Production Wellbore Model": 0,
  "Production Wellbore Temperature Drop": 0,
  "Injection Wellbore Temperature Gain": 0,
  "Water Loss Fraction": 0,
  "Production Flow Rate per Well": 48.99999999999999,
  "Productivity Index": 4.8999999999999995,
  "Injectivity Index": 3.2666666666666666,
  "Injection Temperature": 35,
  "Maximum Drawdown": 1,
  "End-Use Option": 2,
  "Power Plant Type": 9,
  "Circulation Pump Efficiency": 0.75,
  "End-Use Efficiency Factor": 0.9,
  "Utilization Factor": 0.8,
  "Plant Lifetime": 20,
  "Print Output to Console": 0,
  "Time steps per year": 4
};
  function validate(v) {
    if(v?.schema!=='groundsurf.geophires.reference.v1' || v.case!=='D1-water-reference-v1' ||
       v.engine!=='GEOPHIRES-X' || v.version!=='3.21.2' ||
       v.sourceRevision!=='8803ac0250e763fa504e21a88a7ab1a4ea58e082' ||
       v.deckSHA256!=='4df9233c33e70236bfa6dfb4082234c0f5e3a9a4086ba3e76eaf3221ffe034fb' ||
       (!v.inputs || Object.keys(v.inputs).length!==Object.keys(inputs).length || Object.entries(inputs).some(([k,x])=>v.inputs[k]!==x)) ||
       !['initialMW','annualGWh','pumpMW'].every(k=>Number.isFinite(v.outputs?.[k])&&v.outputs[k]>=0))
      throw Error('GEOPHIRES-X');
    return v;
  }
  return {validate};
})();
if(typeof module!=='undefined') module.exports=DeepReference;
