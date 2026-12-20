'use strict';
const assert=require('assert');
const {Recorder,play}=require('../kit/runtime/record');
const {Canvas}=require('../kit/runtime/canvas');
const draw=require('../apps/drift_analyser/view');
const record=new Recorder(1600,520,{textScale:1});
record.own=true;
const cases=[
    {drive:false,focus:'START'}, {drive:false,focus:'MODE',total:true},
    {drive:false,focus:'RESET'}, {drive:false,focus:'DEMO'},
    {drive:true,focus:'DRIVE',rear:63}, {drive:true,focus:'DRIVE',rear:null}
];
for(const state of cases){
    record.reset();
    draw(record,Object.assign({session:{count:0}},state),{});
    const frame=new Canvas(1600,520);
    play(record.words(),frame);
    assert.equal(record.targets.length,state.drive?3:5);
    for(const a of record.targets){
        assert(a.x>=12 && a.x+a.w<=1588 && a.y>=38 && a.y+a.h<=520);
        for(const b of record.targets)if(a!==b)assert(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y);
    }
    if(state.rear===63)require('fs').writeFileSync('dist/record.png',frame.png());
}
console.log('6 render states OK');
