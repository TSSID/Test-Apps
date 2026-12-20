'use strict';
const assert=require('assert');
const base='../dist/drift_analyser/source/javascript/';
let tick,app,state,now=10000;
Date.now=()=>now;
const buttons={},fields={};
function inject(path,exports){
 const id=require.resolve(base+path);
 require.cache[id]={id,loaded:true,exports};
}
inject('kit/mgu',{run:a=>app=a});
inject('view',(_,s)=>state=s);
require(base+'app');
(async()=>{
 await app.start({signals:{watch:async(i,n,h)=>{Object.assign(fields,h);return {};}},
 ui:{onClick:(k,f)=>buttons[k]=f,image:async()=>{}},canvas:()=>({}),loop:(k,r,f)=>tick=f});
 async function feed(yaw,n){
  for(let i=0;i<n;i++){
   now+=50;
   fields.statusCarSpeed2({speedVehicleCentreOfGravity:3456});
   fields.statusLongitudinalAccelerationMassCenter({longitudinalAccelerationCentreOfGravity:32500});
   fields.statusLateralAccelerationMassCenter({lateralAccelerationCentreOfGravity:32500});
   fields.statusYawVelocityVehicle({yawVelocityVehicle:32768+200*yaw});
   if(i%4===0)await tick();
  }
 }
 buttons.BTN_START();
 await feed(0,5);await feed(20,25);
 assert(state.live.event);
 buttons.BTN_START();
 assert.equal(state.live.count,1);
 buttons.BTN_START();
 await feed(0,5);await feed(20,25);
 now+=500;await tick();
 assert(!state.ready && !state.live.event);
 buttons.BTN_START();assert.equal(state.live.count,1);
 buttons.BTN_START();
 await feed(0,5);await feed(20,25);
 assert(state.live.event);
 // Speed is missing for 250 ms, with continuous yaw and no intervening render.
 for(let i=0;i<4;i++){
  now+=50;
  fields.statusLongitudinalAccelerationMassCenter({longitudinalAccelerationCentreOfGravity:32500});
  fields.statusLateralAccelerationMassCenter({lateralAccelerationCentreOfGravity:32500});
  fields.statusYawVelocityVehicle({yawVelocityVehicle:36768});
 }
 await feed(20,1);
 assert(!state.live.event && state.live.count===1);
 fields.statusCarSpeed2({speedVehicleCentreOfGravity:0});
 await tick();assert(state.lowSpeed);
 fields.statusCarSpeed2({speedVehicleCentreOfGravity:960});
 await tick();assert(!state.lowSpeed);
 console.log('telemetry + stop + loss + inter-frame gap + speed threshold OK');
})().catch(e=>{console.error(e);process.exitCode=1});
