'use strict';
// UI status only. Never infer drivetrain state from the torque percentage.
module.exports=function parked(d,now,demo){
    const fresh=x=>x && now>=x.time && now-x.time<1000;
    const ignition=[d.ign,d.alt].filter(fresh);
    return !!(!demo && ignition.length && ignition.every(x=>x.value===7) &&
        fresh(d.park) && d.park.value===true &&
        fresh(d.v) && d.v.value===0 && fresh(d.rpm) && d.rpm.value===0);
};
