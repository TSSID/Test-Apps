'use strict';
const mgu=require('./kit/mgu');
const Session=require('./analysis');
const draw=require('./view');
mgu.run({async start(ctx) {
    const s={live:new Session(),test:new Session(),demo:false,active:false,total:false};
    const data={};
    const field=(key,name,k,b)=>v=>{
        const n=v && v[name];
        data[key]=Number.isInteger(n) && n>=0 && n<65535 ? {value:n*k+b,time:Date.now()} : null;
    };
    const watch=(id,fields)=>ctx.signals.watch('de.bmw.infotainment.vehicle.'+id,'1',fields,ctx.log)
        .then(sub=>{if(sub.error)ctx.log.warn(id+' '+sub.error);})
        .catch(e=>ctx.log.warn(String(e)));
    watch('Vehicle2',{statusCarSpeed2:field('v','speedVehicleCentreOfGravity',1/64,0)});
    watch('CDS2',{statusLongitudinalAccelerationMassCenter:field('x','longitudinalAccelerationCentreOfGravity',0.002,-65),
        statusLateralAccelerationMassCenter:field('a','lateralAccelerationCentreOfGravity',0.002,-65),
        statusYawVelocityVehicle:field('r','yawVelocityVehicle',0.005,-163.84)});
    watch('CDS',{statusEngineSpeed2:field('rpm','actualValueRPMEngineCrankshaft',0.25,0)});
    const condition=require('./kit/condition');
    const observe=(name,fields)=>ctx.signals.watch('de.bmw.infrastructure.'+name,'1',fields,ctx.log)
        .then(sub=>{if(sub.error)ctx.log.warn(name+' '+sub.error);}).catch(e=>ctx.log.warn(String(e)));
    const stamp=value=>({value,time:Date.now()});
    observe('VehicleInformation',{statusGearboxDrive:v=>{
        const stage=v && v.statusActualStageDrive;
        data.park=stamp(stage===1 || stage==='P');
    }});
    observe('VehicleCondition',{
        VehicleCondition:v=>{data.ign=stamp(condition.fromValue(v,true));},
        vehicleConditionNoCrc:v=>{data.alt=stamp(condition.fromValue(v,true));}
    });
    const valid=[undefined,null,2,10,'SIGNALWERT_IST_GUELTIG','SIGNALWERT_IST_GUELTIG__REKALIBRIERUNGSBEDARF'];
    ctx.signals.watch('de.bmw.infrastructure.analytics.BasicDataSet','1',{
        basicDataSet(v){
            const raw=v && v.valueDistributionLongitudinalTorqueRearAxisFrontAxis;
            data.split=Number.isInteger(raw) && raw>0 && raw<=10000 &&
                valid.includes(v.qualifierValueDistributionLongitudinalTorqueRearAxisFrontAxis)
                ? {rear:raw/100,time:Date.now()} : null;
        }
    },ctx.log).then(sub=>{if(sub.error)ctx.log.warn('xDrive '+sub.error);}).catch(e=>ctx.log.warn(String(e)));
    const actions={
        DRIVE(){s.drive=!s.drive;},
        START(){s.active=!s.active;s.session.clearMotion();s.start=Date.now();},
        MODE(){s.total=!s.total;},
        RESET(){s.session.reset();s.start=Date.now();},
        DEMO(){s.active=false;s.session.clearMotion();s.demo=!s.demo;s.session=s.demo?s.test:s.live;}
    };
    s.session=s.live;
    s.selected='START';
    if(ctx.display) ctx.display.pageDrawsFocus=true;
    Object.keys(actions).forEach(key=>{
        const run=actions[key];
        actions[key]=()=>{if(key!=='DRIVE')s.drive=false; s.selected=key; run();};
    });
    Object.keys(actions).forEach(k=>ctx.ui.onClick('BTN_'+k,actions[k]));
    async function render(){
        const now=Date.now(), keys=['v','a','r','x'];
        s.ready=keys.every(k=>data[k] && now-data[k].time>=0 && now-data[k].time<250);
        if(s.active){
            if(s.demo){
                const phase=(now-s.start)%8000;
                const u=Math.max(0,Math.min(6,(phase-500)/1000));
                const b=-0.4*Math.sin(Math.PI*u/6);
                const r=u>0 && u<6 ? 24 : 0;
                const normal=15*(r*Math.PI/180-(r?0.4*Math.PI/6*Math.cos(Math.PI*u/6):0));
                s.session.sample(now,54,normal*Math.cos(b),r,-normal*Math.sin(b));
            } else if(s.ready) s.session.sample(now,data.v.value,data.a.value,data.r.value,data.x.value);
            else s.session.clearMotion();
        }
        s.rear=!s.demo && data.split && now>=data.split.time && now-data.split.time<3000 ? data.split.rear : null;
        s.parked=require('./park')(data,now,s.demo);
        const cv=ctx.canvas(1600,520);
        const focus=ctx.display && ctx.display.focusKey;
        s.focus=focus ? focus.replace(/^(tgt:|bar:BTN_)/,'') : s.selected;
        draw(cv,s,actions);
        await ctx.ui.image('MAIN_GFX',cv);
    }
    ctx.loop('MAIN',10,render);
    await render();
}});
