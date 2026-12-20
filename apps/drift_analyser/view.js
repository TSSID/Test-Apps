'use strict';
module.exports=function draw(c,s,actions){
    const white='#f8f8fa', muted='#9ba0aa', dim='#41444b';
    const text=(v,x,y,n,col)=>c.text(String(v),x,y,n,col||white,{literal:true});
    const line=(x,y,X,Y)=>c.line(x,y,X,Y,3,muted);
    const num=v=>v.toFixed(1).replace('.',',');
    const duration=v=>{const k=Math.round(v*10);return String(Math.floor(k/600)).padStart(2,'0')+':'+String(Math.floor(k/10)%60).padStart(2,'0')+','+k%10;};
    const a=s.session;
    c.clear('#040508');
    function star(x,y,on){
        const pts=[];
        for(let i=0;i<10;i++){
            const t=i*Math.PI/5,r=i%2?9:20;
            pts.push([x+r*Math.sin(t),y-r*Math.cos(t)]);
        }
        if(on)c.fill(pts,white);
        else c.polyline(pts.concat([pts[0]]),2,muted);
    }
    // Top-down body rotated 30 degrees, with two sweeping tyre marks.
    function car(x,y,col){
        const shape=(points,colour)=>c.fill(points.map(([u,v])=>
            [x+0.866*u+0.5*v,y-0.5*u+0.866*v]),colour);
        shape([[-8,-12],[-6,-16],[6,-16],[8,-12],[8,13],[6,16],[-6,16],[-8,13]],col);
        shape([[-6,-7],[6,-7],[5,-2],[-5,-2]],'#11131a');
        shape([[-5,6],[5,6],[6,10],[-6,10]],'#11131a');
    }
    function skid(x,y,col){
        for(const dy of [0,7])c.polyline([[x+6,y+11+dy],[x+1,y+16+dy],[x-8,y+20+dy],[x-20,y+21+dy]],3,col);
        c.line(x-17,y+6,x-8,y+3,3,col);
        car(x,y,col);
    }
    function traction(x,y,col){
        skid(x,y,col);
        c.line(x+18,y-13,x+18,y-3,3,col);
        c.line(x+13,y-8,x+23,y-8,3,col);
        c.line(x+13,y+3,x+23,y+3,3,col);
    }
    function flag(x,y,col){
        c.fill([[x+8,y-19],[x+32,y-19],[x+27,y-10],[x+32,y-1],[x+8,y-1]],col);
        car(x,y+4,col);
    }
    function row(y,title,e,summary){
        text(title,48,y,31);
        if(summary)text('Заноси · '+a.count,48,y+61,31);
        else for(let i=0;i<5;i++)star(68+i*45,y+48,e && i<e.stars);
        skid(389,y-11,muted);
        text('—',372,y+62,34,muted);
        c.arc(466,y-10,15,18,0,360,muted);
        line(460,y-33,472,y-33);line(466,y-33,466,y-28);
        line(479,y-23,483,y-27);line(466,y-10,473,y-19);
        c.circle(466,y-10,2.5,muted);
        line(780,y-11,822,y-11);line(780,y-22,780,y);line(822,y-22,822,y);
        line(1020,y,1066,y);line(1020,y,1051,y-32);
        c.arc(1020,y,21,24,45,90,muted);
        text(e?duration(e.seconds)+' хв':'— хв',448,y+62,37);
        text(e?Math.round(e.metres)+' м':'— м',776,y+62,37);
        text(e?num(e.angle)+'°':'—°',1016,y+62,37);
    }
    if(!s.drive){
        row(94,s.total?'За сесію':a.last?'Останній занос':'Наступний занос',
            s.total?(a.count?{seconds:a.duration,metres:a.distance,angle:a.integral/a.duration}:null):a.last,s.total);
        row(254,'Найкращий занос',a.best);
        const status=s.demo?'ДЕМО':!s.ready?'Немає актуальних даних':s.active?'Запис триває':'Запис вимкнено';
        c.circle(55,392,6,s.demo?'#ffc16a':s.active && s.ready?'#61d491':muted);
        text(status+'   ·   Розрахунковий кут',74,400,24,s.demo?'#ffcc81':muted);
    }
    const focus=s.focus || 'START';
    function highlight(x,y,w,h){
        c.fillRect(x,y,w,h,'#0d080e');
        // Feather the light around the glyph and taper the underline at both ends.
        for(let i=12;i>0;i--){
            const cx=x+(w>300?115:70);
            const cy=y+h*0.4;
            const pts=[];
            for(let j=0;j<24;j++){
                const t=j*Math.PI/12;
                pts.push([cx+5.6*i*Math.cos(t),cy+h*0.032*i*Math.sin(t)]);
            }
            c.fill(pts,[206,8,46,4]);
        }
        c.gradientRect(x,y,2,h,[[0,'#140811'],[0.53,'#630e29'],[1,'#340920']]);
        const inset=Math.round(w*0.065);
        for(let i=0;i<36;i++){
            const left=Math.round(i*(w-2*inset)/36);
            const right=Math.round((i+1)*(w-2*inset)/36);
            const a=Math.round(248*Math.min(1,(i+0.5)/6,(35.5-i)/6));
            c.fillRect(x+inset+left,y+h-8,right-left,8,[190,7,36,a*0.16]);
            c.fillRect(x+inset+left,y+h-5,right-left,3,[217,22,67,a]);
        }
    }
    if(s.drive){
        text('xDrive',52,106,40);
        text('Розподіл крутного моменту',622,104,31);
        // No selectable target without confirmed control capabilities.
        c.gradientRect(50,142,502,129,[[0,'#1b222b'],[1,'#0a0f16']]);
        c.fillRect(50,269,502,2,dim);
        c.text('xDrive Off / On',301,218,36,muted,{literal:true,align:'center'});
        text('Авто має стояти в P. Запалення ввімкнено,',52,316,22);
        text('двигун вимкнено.',52,344,22);
        const valid=Number.isFinite(s.rear);
        ['Передня вісь','Задня вісь'].forEach((label,i)=>{
            const y=196+i*95, value=i?s.rear:100-s.rear;
            text(label,622,y,29);
            c.text(valid?num(value)+' %':'—',1228,y,31,white,{literal:true,align:'right'});
            c.fillRect(622,y+19,606,6,dim);
            if(valid && value>0)c.fillRect(622,y+19,Math.round(6.06*value),6,'#d51e40');
        });
        text(s.parked?'Умови виконано · керування недоступне':'Перемикання заблоковано',52,389,22,muted);
        text(valid?'Поточний розподіл моменту не визначає режим приводу.':'Немає актуальних даних',622,381,22,muted);
        c.fillRect(48,430,1190,2,dim);
        text('Щоб повернутися, натисніть xDrive ще раз.',52,486,26);
    }
    c.fillRect(1310,38,278,482,'#070c11');
    function item(key,y,label,icon){
        if(key===focus)highlight(1310,y,278,118);
        else c.fillRect(1328,y+116,242,2,'#20232a');
        const ink=key?white:'#82858d';
        icon(1375,y+36,ink);
        text(label,1334,y+96,26,ink);
        if(key && c.own)c.target(1310,y,278,118,actions[key],key,0);
    }
    item('START',38,s.active?'Зупинити':'Активувати',skid);
    c.polyline([[1414,55],[1442,55],[1442,83],[1414,83],[1414,55]],2,'#c4b6bc');
    if(s.active)c.polyline([[1419,69],[1426,76],[1437,61]],3,white);
    item(null,156,'M Traction Control',traction);
    item('MODE',274,s.total?'Окремий занос':'Сесія заносів',flag);
    item('DRIVE',392,'xDrive',(x,y,col)=>{
        c.line(x,y-14,x,y+14,3,col);
        for(const dy of [-14,14]){
            c.line(x-14,y+dy,x+14,y+dy,3,col);
            for(const dx of [-16,16])c.fillRect(x+dx-3,y+dy-7,6,14,col);
        }
    });
    if(s.drive){
        c.fillRect(1310,400,3,102,'#c61940');
        return;
    }
    function bottom(key,x,w,label){
        if(focus===key)highlight(x,435,w,85);
        else {c.gradientRect(x,435,w,85,[[0,'#18202a'],[1,'#080c10']]);c.fillRect(x,435,w,2,dim);}
        text(label,x+54,489,30);
        if(c.own)c.target(x,435,w,85,actions[key],key,0);
    }
    bottom('RESET',12,868,'Скинути');
    bottom('DEMO',882,424,s.demo?'Вийти з демо':'Демо');
};
