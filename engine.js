/* Pawpath: deterministic standalone platformer engine. All distances are world pixels;
   coordinates describe the top-left corner of a body, +y points down, time is seconds. */
(function (root) {
  'use strict';
  const VW=960, VH=540, G=1680, RUN=338, JUMP=652;
  const levels=[
    {name:'雏菊山丘',subtitle:'沿着野花小径，找到第一声风铃。',theme:'meadow', width:2920,
      // [horizontal start, end, height of the grass]
      ground:[[0,820,425],[930,1590,425],[1710,2280,425],[2395,2920,425]],
      ledges:[[465,348,130],[1060,345,144],[1230,285,112],[1910,350,132],[2090,294,112],[2520,345,165]],
      boxes:[[315,300],[1420,297],[2022,230]],
      enemies:[[607,735,425,42],[1170,1345,425,46],[2550,2710,425,53]],
      bloomRuns:[[146,385,3,53],[480,308,3,44],[1100,308,3,37],[1252,249,2,48],[1770,384,3,48],[2120,259,2,45],[2549,307,3,51]],
      arcs:[[789,952,425],[1563,1738,425],[2256,2420,425]],
      checkpoint:[1490,425],goal:[2820,425]},
    {name:'睡莲拱桥',subtitle:'顺着水纹跃过莲池，别让栗子抢先一步。',theme:'pond',width:3260,
      ground:[[0,660,425],[770,1310,411],[1435,1980,425],[2115,2620,411],[2745,3260,425]],
      ledges:[[410,350,126],[847,323,122],[1000,271,142],[1550,343,148],[1770,291,119],[2210,338,138],[2410,280,120],[2845,341,142]],
      boxes:[[295,302],[1054,163],[1690,222],[3075,292]],
      enemies:[[420,486,350,39],[982,1100,411,53],[1710,1818,425,47],[2285,2410,411,54],[2890,2960,341,39]],
      bloomRuns:[[156,385,3,49],[436,310,2,53],[859,283,3,39],[1032,233,2,47],[1566,306,3,48],[1805,254,2,44],[2228,302,3,45],[2430,243,2,48],[2875,304,2,57]],
      arcs:[[624,799,422],[1280,1460,419],[1951,2143,421],[2594,2776,420]],
      checkpoint:[1510,425],goal:[3165,425]},
    {name:'星光河岸',subtitle:'追着星光穿过河岸，让山谷的风铃再次响起。',theme:'night',width:3610,
      ground:[[0,690,425],[815,1390,425],[1530,2085,408],[2230,2795,425],[2935,3610,425]],
      ledges:[[370,346,122],[536,288,103],[938,345,128],[1110,287,133],[1580,328,126],[1755,269,143],[2380,349,139],[2592,289,115],[3075,349,132],[3260,285,136]],
      boxes:[[245,299],[1082,182],[1838,161],[2458,214],[3350,175]],
      enemies:[[376,446,346,42],[965,1080,425,58],[1690,1792,408,51],[2404,2510,425,56],[3030,3144,425,59],[3360,3460,425,47]],
      bloomRuns:[[150,382,2,52],[390,311,2,56],[552,252,2,49],[962,309,2,56],[1132,252,3,43],[1600,290,2,57],[1782,232,2,52],[2399,310,3,43],[2609,251,2,49],[3095,311,3,43],[3286,248,3,43]],
      arcs:[[657,845,425],[1355,1556,420],[2050,2253,418],[2760,2964,425]],
      checkpoint:[1935,408],goal:[3515,425]}
  ];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const towards=(a,b,d)=>a<b?Math.min(a+d,b):Math.max(a-d,b);
  const overlaps=(a,b)=>a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;
  const ev=(s,type,x,y)=>s.events.push({type,x,y});
  function create(levelIndex=0,carry={}) {
    const idx=clamp(Math.floor(Number(levelIndex)||0),0,levels.length-1),d=levels[idx];
    const solids=d.ground.map(([x,end,y])=>({kind:'ground',x,y,w:end-x,h:680-y}));
    for(const [x,y,w] of d.ledges)solids.push({kind:'ledge',x,y,w,h:20});
    for(const [x,y] of d.boxes)solids.push({kind:'box',x,y,w:44,h:44,used:false,bump:0});
    const blooms=[];
    for(const [x,y,count,space] of d.bloomRuns)
      for(let i=0;i<count;i++)blooms.push({x:x+i*space,y,taken:false});
    for(const [x,end,y] of d.arcs)
      for(const t of [0.2,0.5,0.8])blooms.push({x:x+(end-x)*t,y:y-36-63*Math.sin(t*Math.PI),taken:false});
    const enemies=d.enemies.map(([a,b,y,speed],i)=>({x:a+(b-a)*(i%2?0.7:0.28),y:y-32,w:37,h:32,
      minX:a,maxX:b,speed,face:i%2?1:-1,alive:true}));
    const lives=typeof carry.lives==='number'?clamp(Math.round(carry.lives),1,9):3;
    const score=typeof carry.score==='number'?carry.score:0;
    const s={levelIndex:idx,theme:d.theme,name:d.name,subtitle:d.subtitle,width:d.width,height:VH,
      entryScore:score,entryLives:lives,lives,score,flowers:0,totalFlowers:blooms.length+d.boxes.length,
      time:0,cameraX:0,status:'playing',events:[],solids,blooms,enemies,
      checkpoint:{x:d.checkpoint[0],y:d.checkpoint[1],active:false},goal:{x:d.goal[0],y:d.goal[1]},
      player:{x:84,y:d.ground[0][2]-48,w:44,h:48,vx:0,vy:0,face:1,grounded:true,invuln:0,
        anim:'idle',stride:0,coyote:0.095,buffer:0,hurtTimer:0}, jumpHeld:false};
    return s;
  }
  function respawn(s) {
    const p=s.player,cp=s.checkpoint;
    p.x=cp.active?cp.x-18:84; p.y=(cp.active?cp.y:levels[s.levelIndex].ground[0][2])-p.h;
    Object.assign(p,{vx:0,vy:0,face:1,grounded:true,coyote:0.095,buffer:0,hurtTimer:0,invuln:1.25,anim:'idle'});
    s.cameraX=clamp(p.x-280,0,s.width-VW);
  }
  function damage(s,fall,enemy) {
    const p=s.player;
    if(!fall && p.invuln>0)return;
    ev(s,'hurt',p.x+p.w/2,Math.min(p.y+p.h/2,VH-25));
    s.lives--;
    if(s.lives<=0){
      s.status='gameover';p.anim='hurt';ev(s,'gameover',p.x,p.y);return;
    }
    if(fall){respawn(s);return;}
    p.vx=(p.x+p.w/2<enemy.x+enemy.w/2?-1:1)*225;
    p.vy=-300;p.grounded=false;p.invuln=1.55;p.hurtTimer=0.2;p.coyote=0;p.buffer=0;
  }
  function flower(s,x,y,fromBox) {
    s.flowers++;s.score+=10;
    ev(s,fromBox?'box':'bloom',x,y);
  }
  function tick(s,dt,i) {
    const p=s.player;
    s.time+=dt;
    p.invuln=Math.max(0,p.invuln-dt);p.hurtTimer=Math.max(0,p.hurtTimer-dt);
    p.buffer=Math.max(0,p.buffer-dt);
    p.coyote=p.grounded?0.105:Math.max(0,p.coyote-dt);
    const dir=(i.right?1:0)-(i.left?1:0);
    if(p.hurtTimer<=0) {
      if(dir){
        p.face=dir;p.vx=towards(p.vx,dir*RUN,(p.grounded?2150:1450)*dt);
      }else p.vx=towards(p.vx,0,(p.grounded?2520:1050)*dt);
    }
    if(p.buffer>0 && p.coyote>0 && p.hurtTimer<=0){
      p.vy=-JUMP;p.buffer=0;p.coyote=0;p.grounded=false;ev(s,'jump',p.x+p.w/2,p.y+p.h);
    }
    // Releasing jump increases rising gravity; a quick tap is still useful for blocks.
    p.vy=Math.min(925,p.vy+G*dt*(p.vy<0&&!i.jump?2.65:1));
    const oldX=p.x,oldY=p.y,oldFoot=oldY+p.h,oldVy=p.vy;
    p.x=clamp(p.x+p.vx*dt,0,s.width-p.w);
    if(p.x!==oldX){
      for(const o of s.solids){
        if(o.kind==='ledge'||!overlaps(p,o))continue;
        if(p.vx>0&&oldX+p.w<=o.x+0.5){p.x=o.x-p.w;p.vx=0;}
        else if(p.vx<0&&oldX>=o.x+o.w-0.5){p.x=o.x+o.w;p.vx=0;}
      }
    }
    const wasGrounded=p.grounded;
    let floorY=Infinity,ceiling=null;
    p.y+=p.vy*dt;p.grounded=false;
    for(const o of s.solids){
      if(o.kind==='box'&&o.bump>0)o.bump=Math.max(0,o.bump-dt*5.6);
      if(p.x>=o.x+o.w||p.x+p.w<=o.x)continue;
      if(p.vy>=0&&oldFoot<=o.y+0.65&&p.y+p.h>=o.y)floorY=Math.min(floorY,o.y);
      else if(o.kind!=='ledge'&&p.vy<0&&oldY>=o.y+o.h-0.65&&p.y<=o.y+o.h){
        if(!ceiling || o.y+o.h>ceiling.y+ceiling.h)ceiling=o;
      }
    }
    if(floorY<Infinity) {
      p.y=floorY-p.h;p.vy=0;p.grounded=true;
      if(!wasGrounded&&oldVy>155)ev(s,'land',p.x+p.w/2,floorY);
    }else if(ceiling) {
      p.y=ceiling.y+ceiling.h;p.vy=24;
      if(ceiling.kind==='box'){
        ceiling.bump=1;
        if(!ceiling.used){ceiling.used=true;flower(s,ceiling.x+ceiling.w/2,ceiling.y-6,true);}
      }
    }
    for(const b of s.blooms)if(!b.taken && b.x>=p.x-12&&b.x<=p.x+p.w+12&&b.y>=p.y-12&&b.y<=p.y+p.h+12){
      b.taken=true;flower(s,b.x,b.y,false);
    }
    for(const e of s.enemies){
      if(!e.alive)continue;
      e.x+=e.face*e.speed*dt;
      if(e.x<=e.minX){e.x=e.minX;e.face=1;}
      else if(e.x>=e.maxX){e.x=e.maxX;e.face=-1;}
      const hit={x:e.x+3,y:e.y+3,w:e.w-6,h:e.h-4};
      if(!overlaps(p,hit))continue;
      if(oldVy>=0&&oldFoot<=e.y+12){
        e.alive=false;p.y=Math.min(p.y,e.y-p.h+3);p.vy=i.jump?-425:-325;p.grounded=false;p.coyote=0;
        s.score+=25;ev(s,'stomp',e.x+e.w/2,e.y+6);
      }else damage(s,false,e);
      if(s.status!=='playing')return;
    }
    if(p.y>VH+90){damage(s,true);return;}
    if(!s.checkpoint.active&&p.x+p.w/2>=s.checkpoint.x){
      s.checkpoint.active=true;ev(s,'checkpoint',s.checkpoint.x,s.checkpoint.y-52);
    }
    if(p.x+p.w/2>=s.goal.x){
      s.status='won';s.score+=100;p.vx=0;p.vy=0;p.anim='idle';ev(s,'win',s.goal.x,s.goal.y-70);return;
    }
    p.anim=p.hurtTimer>0?'hurt':!p.grounded?(p.vy<0?'jump':'fall'):Math.abs(p.vx)>10?'run':'idle';
    p.stride+=Math.abs(p.vx)*dt;
    const desired=clamp(p.x+p.w/2-330,0,s.width-VW);
    s.cameraX+=(desired-s.cameraX)*(1-Math.exp(-7.3*dt));
  }
  function step(s,seconds,input={}) {
    s.events=[];
    if(s.status!=='playing')return s;
    const dt=clamp(Number(seconds)||0,0,0.075);
    if(input.jumpPressed || (input.jump&&!s.jumpHeld))s.player.buffer=0.15;
    s.jumpHeld=!!input.jump;
    // Internal steps avoid tunnelling and make gameplay independent of display refresh.
    const n=Math.max(1,Math.ceil(dt/(1/120)));
    for(let k=0;k<n && s.status==='playing';k++)tick(s,dt/n,input);
    return s;
  }
  function restart(s){return create(s.levelIndex,{score:s.entryScore,lives:Math.max(3,s.entryLives)});}
  function next(s){return s.levelIndex+1<levels.length?create(s.levelIndex+1,{score:s.score,lives:s.lives}):null;}
  root.PupEngine={levels,create,step,restart,next,viewWidth:VW,viewHeight:VH};
})(typeof window==='undefined'?globalThis:window);
