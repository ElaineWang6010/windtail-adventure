(() => {
  'use strict';
  const $=id=>document.getElementById(id), E=window.PupEngine, P=window.PupPainter, sheet=window.PUP_FRAMES;
  const stage=$('stage'), box=$('console'), cv=$('game'), cx=cv.getContext('2d'), study=$('study'), sc=study.getContext('2d');
  const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const names=['雏菊山丘','睡莲拱桥','星光河岸'], slug=['MEADOW','LILY POND','STARRY QUAY'];
  const samples=[
    '<rect width="52" height="48" fill="#dfc786"/><circle cx="38" cy="10" r="6" fill="#fff1b8"/><path d="M0 26Q15 17 26 24T52 18V48H0" fill="#8c9d69"/><path d="M0 34Q13 23 31 30T54 28V48H0" fill="#597b5a"/><path d="M20 48q3-11 16-15-5 5-6 15" fill="#d5b674"/><path d="m8 36 2-2m29 4 3-2m-29 5 3-2" stroke="#ffeaad" stroke-width="2"/>',
    '<rect width="52" height="48" fill="#b4d3c0"/><path d="M0 27Q13 17 24 25T52 19V48H0" fill="#76a8a0"/><path d="M1 28q23-25 51-5m-51 0q23-25 51-4M7 18v9m8-15v10m9-12v9m10-8v9m9-6v9" fill="none" stroke="#386e63" stroke-width="2.5"/><path d="M4 38h13m21-5h11m-28 9h13" stroke="#ccd6af" stroke-width="2"/><circle cx="35" cy="35" r="2.6" fill="#f8b0a5"/>',
    '<rect width="52" height="48" fill="#34596e"/><circle cx="39" cy="9" r="5" fill="#f5df94"/><path d="M0 30Q18 16 29 24T52 20V48H0" fill="#284955"/><path d="M0 33q13-6 26-3t26-4v22H0" fill="#547e84"/><path d="M33 32h7m-15 6h9m-12 5h10" stroke="#dfbf70" stroke-width="2"/><path d="m7 8 1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#f1e2a1"/>'
  ];
  const key='windtail-adventure-v1'; let saved={};
  try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(_){}
  if(!Array.isArray(saved.cleared)) saved.cleared=[];
  let sound=saved.sound!==false, audio=null;
  const persist=()=>{try{localStorage.setItem(key,JSON.stringify(saved))}catch(_){}};
  const sprites={};for(const [k,a] of Object.entries(sheet.frames)){sprites[k]=a.map(url=>{const i=new Image();i.src=url;return i})}
  let game=E.create(0), mode='home', selectedAnim='idle', last=0, studyClock=0, stageClock=0, particles=[];
  const held=new Set(), touches=new Map(); let jumpEdge=false,toastUntil=0,primaryAction,otherAction;
  const pad=n=>String(n).padStart(2,'0');
  function audioOn(){if(!sound)return;try{if(!audio){const A=window.AudioContext||window.webkitAudioContext;if(A)audio=new A()}if(audio&&audio.state==='suspended')audio.resume().catch(()=>{})}catch(_){}}
  function beep(hz,sec,type='sine',end=hz,delay=0,vol=.045){
    if(!sound||!audio||audio.state!=='running')return;try{const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();
    o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(Math.max(22,end),t+sec);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+sec);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+sec+.02)}catch(_){}}
  function effect(k){
    if(k==='jump')beep(240,.13,'sine',460);if(k==='bloom'||k==='box'){beep(698,.16);beep(1046,.22,'sine',1046,.07)}
    if(k==='stomp')beep(210,.12,'triangle',80); if(k==='hurt')beep(260,.28,'triangle',110);
    if(k==='win'||k==='checkpoint'){(k==='win'?[523,659,784,1046]:[659,880]).forEach((f,j)=>beep(f,.29,'sine',f,j*.10))}}
  function syncSound(){const b=$('sound');b.setAttribute('aria-pressed',String(sound));b.querySelector('span').textContent=sound?'音效：开':'音效：关'}
  $('sound').onclick=()=>{sound=!sound;saved.sound=sound;persist();syncSound();if(sound){audioOn();beep(659,.15)}};
  function drawFrames(c,action,facing,mid,bottom,height,index,time,breath){
    let arr=sprites[action]||sprites.idle,frame=arr[(index%arr.length+arr.length)%arr.length];
    if(!frame||!frame.complete||!frame.naturalWidth)return;
    const by=breath?Math.sin(time*3)*.012:0;
    const ratio=frame.naturalWidth/frame.naturalHeight;
    c.save();c.translate(mid,bottom);c.scale(facing<0?-1:1,1);c.drawImage(frame,-height*ratio*(1-by*.35)/2,-height*(1+by),height*ratio*(1-by*.35),height*(1+by));c.restore();
  }
  function drawDog(c,p,x,y,t){
    const a=p.anim==='run'?'run':p.anim==='jump'||p.anim==='fall'||p.anim==='hurt'?'jump':'idle';
    const seq=sprites[a]||sprites.idle;let idx=a==='run'?Math.floor(p.stride/15):a==='idle'?Math.floor(t*4):(p.vy< -160?0:p.vy<140?Math.floor(seq.length/2):seq.length-1);
    c.save();if(p.invuln>0&&Math.floor(p.invuln*10)%2===0)c.globalAlpha=.47;
    drawFrames(c,a,p.face,x+p.w*.5,y+p.h+1,p.h*1.22,idx,t,a==='idle');c.restore();
  }
  function drawStudy(){
    const w=study.width,h=study.height,clock=studyClock,seq=sprites[selectedAnim]||sprites.idle;
    sc.clearRect(0,0,w,h);let up=0,idx=0;
    if(selectedAnim==='jump'){const phase=clock%1.48;const f=Math.min(1,phase/.95);up=phase<.95?Math.sin(f*Math.PI)*29:0;idx=phase<.95?Math.min(seq.length-1,Math.floor(f*seq.length)):0}
    else idx=Math.floor(clock*(selectedAnim==='run'?11:3.8));
    const base=126;sc.fillStyle='rgba(76,99,74,'+(.17-up*.0024)+')';sc.beginPath();sc.ellipse(113,base+1,46-up*.38,4,0,0,Math.PI*2);sc.fill();
    drawFrames(sc,selectedAnim,1,111,base-up,94,idx,clock,selectedAnim==='idle');
  }
  function syncMetrics(){const s=game;$('levelRef').textContent=pad(s.levelIndex+1)+' / 03';$('levelName').textContent=s.name;$('life').textContent=s.lives;$('flowers').textContent=s.flowers;$('score').textContent=String(s.score).padStart(4,'0')}
  function renderRoutes(){
    const container=$('routes');container.replaceChildren();names.forEach((n,i)=>{
      const b=document.createElement('button');b.type='button';b.className='route'+(i===game.levelIndex?' on':'');b.setAttribute('aria-label','选择第'+(i+1)+'关：'+n);
      b.setAttribute('aria-current',i===game.levelIndex?'true':'false');
      b.innerHTML='<span class="swatch"><svg viewBox="0 0 52 48" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+samples[i]+'</svg></span><span class="route-copy"><small>'+pad(i+1)+' · '+slug[i]+'</small><b>'+n+'</b></span><span class="mark">'+(saved.cleared.includes(i)?svg('check'):'›')+'</span>';
      b.onclick=()=>switchTo(i);container.appendChild(b);
    });$('clearCount').textContent=saved.cleared.filter(i=>[0,1,2].includes(i)).length+' / 3';
  }
  function cleanInput(){held.clear();touches.clear();jumpEdge=false;document.querySelectorAll('.touchbar .pressed').forEach(el=>el.classList.remove('pressed'))}
  function setMode(m){mode=m;box.classList.toggle('playing',m==='play');$('cover').classList.toggle('hidden',m!=='home');$('dialog').classList.toggle('hidden',!['pause','won','over','switch'].includes(m));
    $('pauseBtn').disabled=!['play','pause'].includes(m);$('pauseBtn').innerHTML=svg(m==='pause'?'play':'pause')+'<span>'+(m==='pause'?'继续':'暂停')+'</span>';
    $('statusText').textContent={home:'等待出发',play:'冒险进行中',pause:'已暂停',won:'已抵达风铃',over:'本次冒险结束',switch:'已暂停'}[m];
    if(m!=='play')cleanInput();if(m==='play')cv.focus({preventScroll:true})
  }
  function showDialog(m,k,title,desc,bt,cb,alt,cb2){setMode(m);$('dialogKicker').textContent=k;$('dialogTitle').textContent=title;$('dialogDesc').textContent=desc;$('dialogPrimary').textContent=bt;$('dialogOther').textContent=alt;primaryAction=cb;otherAction=cb2;$('dialogPrimary').focus({preventScroll:true})}
  $('dialogPrimary').onclick=()=>primaryAction?.();$('dialogOther').onclick=()=>otherAction?.();
  function hideToast(){toastUntil=0;$('toast').classList.remove('show')}
  function say(msg){$('toast').textContent=msg;$('toast').classList.add('show');toastUntil=performance.now()+1400}
  function enter(s){game=s;particles=[];hideToast();cleanInput();syncMetrics();renderRoutes();audioOn();setMode('play')}
  function home(i=0){game=E.create(i);particles=[];hideToast();syncMetrics();renderRoutes();$('coverTitle').innerHTML=['向花野<br>出发！','向莲池<br>出发！','向星夜<br>出发！'][i];$('coverDesc').textContent=E.levels[i].subtitle;setMode('home')}
  function switchTo(i){
    if(i===game.levelIndex&&mode==='play'){cv.focus({preventScroll:true});return}
    if(mode==='play'||mode==='pause'||mode==='switch'){showDialog('switch','ROUTE SELECT','改走另一条路？','这一关将从起点重新出发。','前往'+names[i],()=>enter(E.create(i)),'继续当前关',()=>setMode('play'));return}
    home(i)
  }
  function pause(){if(mode==='pause'){setMode('play');return}if(mode!=='play')return;showDialog('pause','TAKE A BREATHER','歇歇小爪子','风铃在前面等你。','继续冒险',()=>setMode('play'),'重玩本关',()=>enter(E.restart(game)))}
  $('pauseBtn').onclick=pause;$('start').onclick=()=>enter(E.create(game.levelIndex));
  function complete(){
    const i=game.levelIndex;
    if(!saved.cleared.includes(i)){saved.cleared.push(i);persist()}renderRoutes();
    const n=E.next(game);
    showDialog('won',n?'POSTMARK RECEIVED':'JOURNEY COMPLETE',n?'风铃响了！':'星光送她回家',names[i]+' · 雏菊 '+game.flowers+' / '+game.totalFlowers+' · 得分 '+game.score,n?'下一站：'+names[i+1]:'再走一趟',()=>enter(n||E.create(0)),'返回路线',()=>home(n?i+1:0));
  }
  function step(dt){
    const has=(vals)=>vals.some(k=>held.has(k))||vals.some(k=>Array.from(touches.values()).includes(k));
    E.step(game,dt,{left:has(['ArrowLeft','KeyA','left']),right:has(['ArrowRight','KeyD','right']),jump:has(['Space','ArrowUp','KeyW','jump']),jumpPressed:jumpEdge});jumpEdge=false;
    for(const e of game.events){effect(e.type);if(e.type==='checkpoint')say('已留下爪印 · 检查点');if(e.type==='hurt'&&game.lives>0)say('还剩 '+game.lives+' 颗爱心');
      if(['bloom','box','stomp','checkpoint'].includes(e.type)){for(let j=0;j<7;j++){const a=(j*2.4+game.time);particles.push({x:e.x,y:e.y,vx:Math.cos(a)*(22+j*6),vy:-38-Math.abs(Math.sin(a))*48,life:.55,c:e.type==='stomp'?'#d8ad78':'#fff1ae'})}}}
    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=130*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);
    syncMetrics();if(game.status==='won')complete();else if(game.status==='gameover'){showDialog('over','TRY AGAIN','再试一次吧','小姑娘已经把围巾系好了。','重玩本关',()=>enter(E.restart(game)),'返回路线',()=>home(game.levelIndex))}
  }
  const keyset=new Set(['Space','ArrowLeft','ArrowRight','ArrowUp','KeyA','KeyD','KeyW']);
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat&&['play','pause'].includes(mode)){e.preventDefault();pause();return}
    if(mode!=='play'||!keyset.has(e.code))return;e.preventDefault();if(!held.has(e.code)&&['Space','ArrowUp','KeyW'].includes(e.code))jumpEdge=true;held.add(e.code);
  });window.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',()=>{cleanInput();if(mode==='play')pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cleanInput();if(mode==='play')pause()}last=0});
  document.querySelectorAll('[data-touch]').forEach(b=>{const k=b.dataset.touch;
    b.onpointerdown=e=>{e.preventDefault();if(mode!=='play')return;audioOn();b.setPointerCapture?.(e.pointerId);touches.set(e.pointerId,k);if(k==='jump')jumpEdge=true;b.classList.add('pressed')};
    const release=e=>{touches.delete(e.pointerId);if(!Array.from(touches.values()).includes(k))b.classList.remove('pressed')};
    b.onpointerup=release;b.onpointercancel=release;b.onlostpointercapture=release;
  });
  document.querySelectorAll('[data-anim]').forEach(b=>{b.setAttribute('aria-pressed',b.classList.contains('active'));b.onclick=()=>{document.querySelectorAll('[data-anim]').forEach(z=>{z.classList.toggle('active',z===b);z.setAttribute('aria-pressed',z===b)});selectedAnim=b.dataset.anim;studyClock=0}});
  function fullState(){const yes=!!document.fullscreenElement||box.classList.contains('faux-full');$('fullscreen').querySelector('span').textContent=yes?'退出全屏':'全屏';document.body.classList.toggle('no-scroll',yes)}
  $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen()}else if(box.classList.contains('faux-full')){box.classList.remove('faux-full')}else if(box.requestFullscreen){await box.requestFullscreen()}else{box.classList.add('faux-full')}}catch(_){box.classList.toggle('faux-full')}fullState()};
  document.addEventListener('fullscreenchange',fullState);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box.classList.contains('faux-full')){box.classList.remove('faux-full');fullState()}});
  function tick(now){const dt=last?Math.min((now-last)/1000,.06):0;last=now;if(!document.hidden){
    if(mode==='play'){step(dt);stageClock+=dt}
    if(mode==='home')stageClock+=dt;
    P.draw(cx,game,{drawDog,time:stageClock});
    for(const p of particles){cx.globalAlpha=Math.min(1,p.life*3);cx.fillStyle=p.c;cx.fillRect(p.x-game.cameraX,p.y,3,3)}cx.globalAlpha=1;
    if(toastUntil&&now>toastUntil)hideToast();studyClock+=dt;drawStudy();
    }requestAnimationFrame(tick)}
  syncSound();home(0);requestAnimationFrame(tick);
})();
