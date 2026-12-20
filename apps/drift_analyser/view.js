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
        line(460,y-33,472,y-33);line(466,y-10,473,y-19);
        line(780,y-11,822,y-11);line(780,y-22,780,y);line(822,y-22,822,y);
        line(1020,y,1066,y);line(1020,y,1051,y-32);
        c.arc(1020,y,21,24,45,90,muted);
        text(e?duration(e.seconds)+' хв':'— хв',448,y+62,37);
        text(e?Math.round(e.metres)+' м':'— м',776,y+62,37);
        text(e?num(e.angle)+'°':'—°',1016,y+62,37);
    }
    row(94,s.total?'За сесію':a.last?'Останній занос':'Наступний занос',
        s.total?(a.count?{seconds:a.duration,metres:a.distance,angle:a.integral/a.duration}:null):a.last,s.total);
    row(254,'Найкращий занос',a.best);
    const status=s.demo?'ДЕМО':!s.ready?'Немає актуальних даних':s.active?'Запис триває':'Запис вимкнено';
    text(status+'   ·   Оцінка кута',48,401,23,'#d6b47d');
    const focus=s.focus || 'START';
    function highlight(x,y,w,h){
        c.fillRect(x,y,w,h,'#0d080e');
        // Feather the light around the glyph and taper the underline at both ends.
        for(let i=12;i>0;i--){
            c.circle(x+70,y+40,i*3.25,[206,8,46,3]);
        }
        c.gradientRect(x,y,2,h,[[0,'#140811'],[0.53,'#630e29'],[1,'#340920']]);
        const inset=Math.round(w*0.065);
        for(let i=0;i<36;i++){
            const left=Math.round(i*(w-2*inset)/36);
            const right=Math.round((i+1)*(w-2*inset)/36);
            const a=Math.round(248*Math.min(1,(i+0.5)/6,(35.5-i)/6));
            c.fillRect(x+inset+left,y+h-5,right-left,4,[202,20,61,a]);
        }
    }
    if(s.drive){
        c.fillRect(12,38,1294,482,'#040508');
        text('xDrive',54,102,42);
        text('xDrive Off',54,198,32,muted);
        text('xDrive On',54,276,32,muted);
        c.fillRect(54,221,750,2,dim);
        text('Перемикання приводу недоступне. Лише перегляд даних.',54,353,27);
        text(s.rear==null?'Немає даних про розподіл моменту':
            'Розподіл моменту за осями   ·   Передня '+num(100-s.rear)+' %   ·   Задня '+num(s.rear)+' %',54,412,26,muted);
        text('Щоб повернутися, натисніть xDrive ще раз.',54,484,24,muted);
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
    if(s.drive)return;
    function bottom(key,x,w,label){
        if(focus===key)highlight(x,435,w,85);
        else {c.fillRect(x,435,w,85,'#10151a');c.fillRect(x,435,w,2,dim);}
        text(label,x+54,489,30);
        if(c.own)c.target(x,435,w,85,actions[key],key,0);
    }
    bottom('RESET',12,868,'Скинути');
    bottom('DEMO',882,424,s.demo?'Вийти з демо':'Демо');
};
