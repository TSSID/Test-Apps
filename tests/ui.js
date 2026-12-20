const assert=require('assert');
const base='../dist/drift_analyser/source/javascript/';
const {Canvas}=require(base+'kit/canvas');
let app, tick, handlers={},buttons={},targets={},frame;
const m=require.resolve(base+'kit/mgu');
require.cache[m]={loaded:true,exports:{run:x=>app=x}};
require(base+'app');
(async()=>{
let t=100000;Date.now=()=>t;
await app.start({signals:{watch:async(i,n,f)=>{Object.assign(handlers,f);return {};}},
 ui:{onClick:(k,v)=>buttons[k]=v,image:(k,c)=>{frame=c;}},
 canvas:(w,h)=>{const c=new Canvas(w,h);c.own=true;c.target=(x,y,w,h,f,k)=>targets[k]=f;return c;},
 loop:(n,r,f)=>tick=f,log:{warn:console.error}});
assert.equal(Object.keys(targets).length,5);
targets.DEMO();targets.START();
for(let i=0;i<62;i++){t+=100;await tick();}
const fs=require('fs');fs.writeFileSync('dist/screen.png',frame.png());
targets.MODE();await tick();targets.RESET();targets.DEMO();buttons.BTN_START();
handlers.statusCarSpeed2({speedVehicleCentreOfGravity:3456});
handlers.statusYawVelocityVehicle({yawVelocityVehicle:35568});
handlers.statusLongitudinalAccelerationMassCenter({longitudinalAccelerationCentreOfGravity:32500});
handlers.statusLateralAccelerationMassCenter({lateralAccelerationCentreOfGravity:34500});
handlers.basicDataSet({valueDistributionLongitudinalTorqueRearAxisFrontAxis:6300});
targets.DRIVE();await tick();
fs.writeFileSync('dist/drive.png',frame.png());
targets.DRIVE();await tick();t+=400;await tick();console.log('controls and callbacks OK');
})().catch(e=>{console.error(e);process.exitCode=1});
