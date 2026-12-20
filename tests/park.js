const assert=require('assert');
const parked=require('../apps/drift_analyser/park');
const sample=(value,time=100)=>({value,time});
const d={v:sample(0),rpm:sample(0),park:sample(true),ign:sample(7)};
assert(parked(d,100,false));
assert(!parked(d,100,true));
assert(!parked(d,1100,false));
assert(!parked(d,99,false));
for(const k of Object.keys(d)){
    assert(!parked({...d,[k]:null},100,false));
    assert(!parked({...d,[k]:sample(d[k].value,-901)},100,false));
}
for(const change of [{v:sample(0.01)},{rpm:sample(1)},{park:sample(false)},{ign:sample(10)},{alt:sample(10)}]){
    assert(!parked({...d,...change},100,false));
}
console.log('park OK');
