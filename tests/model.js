const assert=require('assert');
const Session=require('../apps/drift_analyser/analysis');
for(const sign of [-1,1])for(const step of [20,50,100]){
 const a=new Session();
 a.sample(0,54,0,0,0);a.sample(step,54,0,0,0);
 for(let t=step;t<=1000;t+=step){
  const b=sign*20*(t-step/2)/1000*Math.PI/180;
  const accel=15*sign*40*Math.PI/180;
  a.sample(t+step,54,accel*Math.cos(b),sign*20,-accel*Math.sin(b));
 }
 assert(Math.abs(a.beta-sign*20)<0.1);
 const angle=sign*20*Math.PI/180;
 for(let t=step;t<=1000;t+=step)a.sample(1000+step+t,54,15*angle*Math.cos(angle),20*sign,-15*angle*Math.sin(angle));
 a.sample(2000+2*step,54,0,0,0);
 assert.equal(a.count,1);
 assert(a.last.angle>15 && a.last.angle<21);
 a.reset();
 for(let t=0;t<5000;t+=step)a.sample(t,54,4,4/15*180/Math.PI,0);
 assert.equal(a.count,0);
 a.reset();a.sample(0,54,0,0,0);a.sample(step,54,0,0,0);
 for(let t=2*step;t<1000;t+=step)a.sample(t,54,0,30,0);
 assert(a.event);a.sample(1400,54,0,0,0);assert(!a.event && !a.count);
 a.sample(1500,NaN,4,0,0);assert.equal(a.time,null);
}
console.log('model OK');
