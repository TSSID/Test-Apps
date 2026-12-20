'use strict';
const mgu=require('./kit/mgu');
const Session=require('./analysis');
const draw=require('./view');
mgu.run({async start(ctx) {
    const s={live:new Session(),test:new Session(),demo:false,active:false,total:false};
    const data={};
    const signals={v:'швидкість',a:'поперечне прискорення',r:'обертання кузова',x:'поздовжнє прискорення'};
    const missing=now=>Object.keys(signals).filter(k=>!data[k] || now<data[k].time || now-data[k].time>=250);
    const field=(key,name,k,b)=>v=>{
        const n=v && v[name];
        const now=Date.now();
        // Detect gaps before a new value overwrites the old timestamp.
        const prev=data[key];
        const gap=prev && (now<prev.time || now-prev.time>=250);
        data[key]=Number.isInteger(n) && n>=0 && n<65535 ? {value:n*k+b,time:now} : null;
        if(!s.active || s.demo || !signals[key])return;
        if(gap || !data[key] || now-s.lastFrame>500){s.live.clearMotion();return;}
        // Integrate once per yaw sample, independently of GPU refresh rate.
        if(key==='r'){
            if(missing(now).length)s.live.clearMotion();
            else s.live.sample(now,data.v.value,data.a.value,data.r.value,data.x.value);
        }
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
        START(){
            const now=Date.now();
            if(s.active && (s.demo || !missing(now).length) && now-s.session.time<250 && now>=s.session.time)
                s.session.finish();
            s.active=!s.active;s.session.clearMotion();s.start=now;
        },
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
    actions.BACK=()=>{
        s.drive=false;
        s.selected='DRIVE';
        if(ctx.display && ctx.display.focusKey==='tgt:BACK')ctx.display.focusKey='tgt:DRIVE';
    };
    async function render(){
        const now=Date.now();
        s.lastFrame=now;
        const lost=missing(now);
        s.ready=!lost.length;
        s.lowSpeed=s.ready && data.v.value<15;
        s.missing=lost.length===1?signals[lost[0]]:null;
        if(s.active){
            if(s.demo){
                const phase=(now-s.start)%8000;
                const u=Math.max(0,Math.min(6,(phase-500)/1000));
                const b=-0.4*Math.sin(Math.PI*u/6);
                const r=u>0 && u<6 ? 24 : 0;
                const normal=15*(r*Math.PI/180-(r?0.4*Math.PI/6*Math.cos(Math.PI*u/6):0));
                s.session.sample(now,54,normal*Math.cos(b),r,-normal*Math.sin(b));
            } else if(!s.ready) s.session.clearMotion();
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
