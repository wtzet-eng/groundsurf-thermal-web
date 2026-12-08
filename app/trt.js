'use strict';
(function(root){
const header='elapsed_hours,inlet_degC,outlet_degC,ground_injection_kw';
const reference='Thermal Response Testing Results of Different Types of Borehole Heat Exchangers: An Analysis and Comparison of Interpretation Methods, Energies 10(6), 801 (2017), https://doi.org/10.3390/en10060801';
const euler=.5772156649015329;
function n(x,lo,hi,name){if(typeof x!=='number'||!Number.isFinite(x)||x<lo||x>hi)throw Error(name);return x;}
function parse(text){
 if(typeof text!=='string'||text.length>1000000)throw Error('csv');
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(lines.shift()?.trim()!==header||lines.length<49||lines.length>10001)throw Error('header or sample count');
 const rows=lines.map((line,i)=>{
 const a=line.split(',').map(s=>s.trim());
 if(a.length!==4||!a.every(s=>/^-?\d+(?:\.\d+)?$/.test(s)))throw Error('csv number');
 const [hour,inlet,outlet,power]=a.map(Number);
 return {hour:n(hour,0,336,'elapsed time'),inlet:n(inlet,-20,90,'inlet'),outlet:n(outlet,-20,90,'outlet'),power:n(power,.01,100,'injection power')};
 });
 if(rows[0].hour!==0)throw Error('must start at heat injection');
 const step=rows[1].hour;if(step<=0||step>1)throw Error('sample interval');
 for(let i=1;i<rows.length;i++)if(Math.abs(rows[i].hour-rows[i-1].hour-step)>1e-5)throw Error('irregular or missing sample');
 if(rows.at(-1).hour<48)throw Error('test duration');
 return rows;
}
function settings(s){
 if(!s||typeof s.source!=='string'||!s.source.trim()||s.source.length>500||!['synthetic','field-import-unverified'].includes(s.origin))throw Error('source');
 const v={source:s.source,origin:s.origin,depth:n(s.depth,30,200,'depth'),radius:n(s.radius,.04,.2,'radius'),capacity:n(s.capacity,.5,5,'assumed capacity'),t0:n(s.t0,-5,35,'independent initial temperature'),start:n(s.start,1,312,'start'),end:n(s.end,25,336,'end')};
 if(v.end-v.start<24)throw Error('fit span');return v;
}
function fit(rows,s,q,start,end){
 const samples=rows.filter(r=>r.hour>=start&&r.hour<=end);
 if(samples.length<25||samples.at(-1).hour-samples[0].hour<24-1e-6)throw Error('fit coverage');
 const x=samples.map(r=>Math.log(r.hour*3600)),y=samples.map(r=>(r.inlet+r.outlet)/2),mean=a=>a.reduce((u,v)=>u+v,0)/a.length;
 const xm=mean(x),ym=mean(y),xx=x.reduce((u,v)=>u+(v-xm)**2,0),xy=x.reduce((u,v,i)=>u+(v-xm)*(y[i]-ym),0);
 const slope=xy/xx,intercept=ym-slope*xm;
 if(!(slope>0))throw Error('nonpositive slope');
 const k=q/(4*Math.PI*slope),alpha=k/(s.capacity*1e6),fo=alpha*samples[0].hour*3600/s.radius**2;
 const rb=(intercept-s.t0)/q-(Math.log(4*alpha/s.radius**2)-euler)/(4*Math.PI*k);
 const predicted=x.map(v=>intercept+slope*v),residuals=y.map((v,i)=>v-predicted[i]),sse=residuals.reduce((u,v)=>u+v*v,0),sst=y.reduce((u,v)=>u+(v-ym)**2,0);
 const r2=1-sse/sst,rmse=Math.sqrt(sse/y.length);
 if(![k,alpha,rb,fo,r2,rmse].every(Number.isFinite))throw Error("nonfinite fit");
 const valid=k>=.2&&k<=8&&rb>=.02&&rb<=.5&&fo>=5&&Math.sqrt(4*alpha*samples.at(-1).hour*3600)<=s.depth/5&&r2>=.95;
 return {start:samples[0].hour,end:samples.at(-1).hour,count:samples.length,slope,intercept,k,rb,alpha,fo,r2,rmse,valid,points:samples.map((r,i)=>({hour:r.hour,mean:y[i],predicted:predicted[i],residual:residuals[i]}))};
}
function analyze(text,params){
 const s=settings(params),rows=parse(text);
 if(s.end>rows.at(-1).hour)throw Error('window exceeds data');
 // Constant-power assumption applies from injection start, not only to fit window.
 const history=rows.filter(r=>r.hour<=s.end),meanPower=history.reduce((a,r)=>a+r.power,0)/history.length;
 const maxPowerDeviation=Math.max(...history.map(r=>Math.abs(r.power-meanPower)/meanPower)),powerCV=Math.sqrt(history.reduce((a,r)=>a+(r.power-meanPower)**2,0)/history.length)/meanPower;
 const reversed=history.filter(r=>r.inlet<r.outlet).length;
 const q=1000*meanPower/s.depth,model=fit(rows,s,q,s.start,s.end);
 const windows=[];
 for(const start of [s.start+6,s.start+12]){try{const f=fit(rows,s,q,start,s.end);windows.push({start:f.start,end:f.end,k:f.k,rb:f.rb,r2:f.r2,valid:f.valid});}catch{}}
 const eligible=model.valid&&maxPowerDeviation<=.05&&reversed===0;
 return {schema:'groundsurf.thermal.trt-result.v1',software:'0.6.0-preview',reference,method:'constant-heat-injection-log-time-ils-v1',settings:s,quality:{samples:rows.length,durationHours:rows.at(-1).hour,intervalHours:rows[1].hour,meanPowerKW:meanPower,maxPowerDeviation,powerCV,reversedTemperatureCount:reversed},qWPerM:q,fit:model,windows,eligible,limitations:['Approximate constant heat injection infinite line source; no variable-power correction','Ground-side net injected heat, not electrical input; arithmetic fluid mean','Heat capacity and independently determined initial ground temperature are supplied, not fitted','Effective resistance conditional on assumed capacity, initial temperature and test exchanger construction/flow','5% maximum power deviation, R2 >= 0.95 and other guards are internal screening choices, not standards compliance','Window sensitivity is descriptive, not confidence interval; no correction for correlated residuals, groundwater advection or surface heat loss','Field-imported data and calibration are not independently authenticated']};
}
function example(){
 const rows=[header],k=2.5,c=2.4e6,r=.075,rb=.1,q=40,t0=12;
 for(let h=0;h<=96;h++){const t=h===0?t0:t0+q*(rb+(Math.log(4*k/c*h*3600/r**2)-euler)/(4*Math.PI*k));rows.push([h,(t+.8).toFixed(8),(t-.8).toFixed(8),6].join(','))}
 return rows.join('\n')+'\n';
}
const api={header,reference,parse,settings,analyze,example};if(typeof module!=='undefined')module.exports=api;else root.TRT=api;
})(globalThis);
