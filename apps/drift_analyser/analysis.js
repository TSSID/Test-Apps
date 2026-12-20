'use strict';
// Planar model, body axes. Requires matched signs, level surface and true CG speed.
// Drop interrupted windows. No extrapolation through missing samples.
class Session {
    constructor() { this.reset(); }
    reset() {
        this.clearMotion();
        this.last = this.best = null;
        this.count = this.duration = this.distance = this.integral = 0;
    }
    clearMotion() { this.anchor = null; this.time = null; this.beta = 0; this.event = null; }
    sample(t, speed, ay, yaw, ax) {
        if (![t,speed,ay,yaw,ax].every(Number.isFinite) || speed < 15 || speed > 330 ||
            Math.abs(ax)>25 || Math.abs(ay)>25 || Math.abs(yaw)>160) return this.clearMotion();
        const dt = (t-this.time)/1000, first = this.time === null;
        this.time = t;
        if (!first && dt===0) return;
        if (first || dt<0 || dt>0.25) { this.clearMotion(); this.time=t; return; }
        const v=speed/3.6;
        const rad=Math.PI/180;
        const derivative=b=>(ay*Math.cos(b*rad)-ax*Math.sin(b*rad))/(v*rad)-yaw;
        // Midpoint integration. Only start from a nearly straight reference.
        const straight=Math.abs(yaw)<3 && Math.abs(ay)<0.6;
        if (this.anchor===null) {
            if (!straight) return;
            this.anchor=t;
        }
        if (straight && !this.event) { this.anchor=t; this.beta=0; return; }
        if (t-this.anchor>12000) return this.clearMotion();
        this.beta+=dt*derivative(this.beta+0.5*dt*derivative(this.beta));
        const angle=Math.abs(this.beta);
        if (angle>65) return this.clearMotion();
        if (angle >= (this.event ? 5 : 9) && Math.abs(yaw)>6) {
            const e=this.event || (this.event={seconds:0,metres:0,area:0});
            e.seconds+=dt; e.metres+=v*dt; e.area+=angle*dt;
            if (e.seconds>12) this.clearMotion();
        } else if (this.event) this.finish();
    }
    finish() {
        if (this.event) {
            const e=this.event;
            this.clearMotion();
            if (e.seconds<0.6) return;
            e.angle=e.area/e.seconds;
            e.stars=Math.min(5,Math.ceil(e.seconds/4+e.metres/70+e.angle/15));
            this.last=e;
            if (!this.best || e.area>this.best.area) this.best=e;
            this.count++; this.duration+=e.seconds; this.distance+=e.metres; this.integral+=e.area;
        }
    }
}
module.exports=Session;
