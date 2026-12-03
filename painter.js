/* Scenery, storybook props and interactive objects. No network assets. */
(() => {
  'use strict';
  const TAU=Math.PI*2, W=960, H=540, TW=1920;
  const themes={
    meadow:{sky:['#73acc0','#bfcebf','#f9dfae','#f9cb8b'],sun:'#fff4bf',ridge:['#a5b7a2','#779f92','#517f70'],base:'#b88050',deep:'#895e47',line:'#915f49',vein:'#d39b60',lip:'#5c7950',turf:'#91a15c',lit:'#c5bc77',grass:'#7c944e',petal:'#fff2c4',rock:'#ba895c'},
    pond:{sky:['#95bcc7','#c9dacc','#e2ddbd','#ecd1a9'],sun:'#fff3c7',ridge:['#9cb9ad','#82aa94','#698f83'],base:'#a47d5c',deep:'#755e50',line:'#805f50',vein:'#b49264',lip:'#608667',turf:'#9db77d',lit:'#d2cb88',grass:'#729c69',petal:'#f6d1d2',rock:'#958776'},
    night:{sky:['#18334c','#345876','#7193a0','#ccb18c'],sun:'#fff0bd',ridge:['#55788a','#456b77','#375b68'],base:'#6c655c',deep:'#474b50',line:'#545458',vein:'#8b806c',lip:'#527467',turf:'#788f76',lit:'#acad83',grass:'#718575',petal:'#ffdfa4',rock:'#827a70'}
  };
  const cache=new Map();
  const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  const mod=(v,n)=>(v%n+n)%n;
  const randf=seed=>{let a=seed|0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};};
  const rr=(r,a,b)=>a+r()*(b-a);
  function canvas(w,h){const v=document.createElement('canvas');v.width=w;v.height=h;return v;}
  function path(c,pts,col,stroke,width=1){c.beginPath();for(let i=0;i<pts.length;i+=2){i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[i],pts[i+1]);}if(col){c.closePath();c.fillStyle=col;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
  function ellipse(c,x,y,a,b,fill,angle=0){if(a<=0||b<=0)return;c.beginPath();c.ellipse(x,y,a,b,angle,0,TAU);c.fillStyle=fill;c.fill();}
  function line(c,x1,y1,x2,y2,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
  function curve(c,x,y,a,b,d,e,u,v,col,w){c.beginPath();c.moveTo(x,y);c.bezierCurveTo(a,b,d,e,u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke();}
  function gradient(c,a,b,stops){const g=c.createLinearGradient(0,a,0,b);for(let i=0;i<stops.length;i++)g.addColorStop(i/(stops.length-1),stops[i]);return g;}
  function glow(c,x,y,rad,solid,edge){const g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,solid);g.addColorStop(1,edge);c.fillStyle=g;c.fillRect(x-rad,y-rad,2*rad,2*rad);}
  function brush(c,x,y,len,dy,col,width=1.3){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+len*.53,y+dy*.8-1,x+len,y+dy);c.stroke();}
  function rndPatch(c,r,x,y,rx,ry,fill){c.beginPath();for(let i=0;i<16;i++){const a=TAU*i/16,rad=rr(r,.83,1.08),px=x+Math.cos(a)*rx*rad,py=y+Math.sin(a)*ry*rad;i?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();c.fillStyle=fill;c.fill();}
  function daisy(c,x,y,size,light,middle,lean=0){for(let i=0;i<7;i++){const a=TAU*i/7+lean;ellipse(c,x+Math.cos(a)*size*.58,y+Math.sin(a)*size*.56,size*.5,size*.22,light,a);}ellipse(c,x,y,size*.31,size*.27,middle);}
  function horizon(x,base,a,phase){return base+Math.sin(x/TW*TAU*2+phase)*a+Math.sin(x/TW*TAU*5+phase*.6)*a*.42+Math.sin(x/TW*TAU*9+phase*1.3)*a*.17;}
  function ridge(c,base,amp,phase,col){c.beginPath();c.moveTo(0,H+10);for(let x=0;x<=TW;x+=8)c.lineTo(x,horizon(x,base,amp,phase));c.lineTo(TW,H+10);c.closePath();c.fillStyle=col;c.fill();}
  function cloud(c,r,x,y,sz,night){
    c.save();c.translate(x,y);c.scale(sz,sz);
    const soft=night?'rgba(163,184,188,.14)':'rgba(255,247,217,.68)';
    for(let i=0;i<18;i++){const dx=rr(r,-62,60),q=1-Math.abs(dx)/75;ellipse(c,dx,-q*rr(r,2,9),rr(r,10,30)*q+3,rr(r,2,7)*q+1,soft,-.04);}
    for(let i=0;i<9;i++)brush(c,rr(r,-93,45),rr(r,1,11),rr(r,12,49),rr(r,-1,0),night?'rgba(202,208,192,.18)':'rgba(255,242,208,.73)',rr(r,1,2.5));
    c.restore();
  }
  function paintSky(type,p,seed){
    const v=canvas(W,H),c=v.getContext('2d'),r=randf(seed);c.lineCap='round';
    c.fillStyle=gradient(c,0,405,p.sky);c.fillRect(0,0,W,H);
    const night=type==='night',sx=type==='pond'?690:757,sy=night?98:type==='pond'?129:128;
    if(night){glow(c,sx,sy,108,'rgba(255,218,149,.24)','rgba(255,218,149,0)');
      ellipse(c,sx,sy,23,23,'#edd8a3');ellipse(c,sx,sy,19.5,19.8,'#ffeabd');
      for(let i=0;i<15;i++){const a=r()*TAU,rad=rr(r,0,18);ellipse(c,sx+Math.cos(a)*rad,sy+Math.sin(a)*rad,rr(r,1,3.6),rr(r,.6,1.5),'rgba(194,170,129,.26)',-.25);}
      for(let i=0;i<93;i++){const x=r()*W,y=rr(r,10,245),z=rr(r,.55,1.7);ellipse(c,x,y,z,z*.87,'rgba(255,232,174,'+rr(r,.4,.94)+')');
        if(i%9===0){line(c,x-3*z,y,x+3*z,y,'rgba(255,225,166,.60)',.8);line(c,x,y-3.4*z,x,y+3.4*z,'rgba(255,225,166,.64)',.8);}
      }
    }else{glow(c,sx,sy,155,'rgba(255,236,167,.68)','rgba(255,237,179,0)');ellipse(c,sx,sy,26.5,26.5,'rgba(252,231,164,.85)');ellipse(c,sx-1,sy-1,23.5,23.5,'#fff0c0');}
    for(let i=0;i<1550;i++){const x=rr(r,-15,W),y=rr(r,0,345),l=rr(r,2,20),a=rr(r,.025,.09);brush(c,x,y,l,rr(r,-3,1),i%3?'rgba(255,252,221,'+a+')':'rgba(27,76,96,'+a+')',rr(r,.5,2));}
    for(const t of [[93,83,.7],[292,150,.86],[523,82,.5],[858,177,.55],[44,210,.32]])cloud(c,r,...t,night);
    return v;
  }
  function cypress(c,x,y,h,dark,light,r){
    c.beginPath();c.moveTo(x-1,y+1);c.quadraticCurveTo(x-h*.14,y-h*.39,x+h*.016,y-h);c.quadraticCurveTo(x+h*.15,y-h*.28,x+1,y);c.closePath();c.fillStyle=dark;c.fill();
    for(let i=0;i<h*.24;i++){const off=rr(r,.17,.91);brush(c,x-2+rr(r,-1,1.5),y-off*h,rr(r,1,3),-rr(r,1,5),light,rr(r,.6,1.5));}
  }
  function windmill(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);
    path(c,[-11,0,-6,-30,4,-31,10,0],'#e5d5aa');path(c,[0,-32,4,-31,10,0,4,0],'#a99c83');
    path(c,[-8,-30,-1,-41,7,-30],'#966c56');c.fillStyle='#7d7b68';c.fillRect(-3,-9,4,9);c.fillRect(-1,-26,3,5);
    c.save();c.translate(0,-30);c.rotate(-.59);
    for(let i=0;i<4;i++){line(c,0,0,0,-24,'#826f5c',1.5);path(c,[0,-23,4,-23,4,-9,0,-6],'#d0c6a1','#968975',.6);
      for(let a=10;a<=21;a+=4)line(c,0,-a,4,-a,'#968975',.55);c.rotate(Math.PI/2);}c.restore();ellipse(c,0,-30,2,2,'#766858');c.restore();}
  function house(c,x,y,s,night=false){
    c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=night?'#657b7a':'#dfd3ab';c.fillRect(-11,-13,24,13);
    path(c,[-15,-13,-4,-22,8,-22,17,-13],night?'#4a6572':'#a57e67');
    c.fillStyle=night?'#394e5a':'#9b9478';c.fillRect(3,-7,4,7);c.fillStyle=night?'#f8d28b':'#a6aba0';c.fillRect(-7,-10,4,4);
    c.restore();
  }
  function distant(type,p,seed){
    const v=canvas(TW,H),c=v.getContext('2d'),r=randf(seed);c.lineCap='round';
    ridge(c,292,16,.65,p.ridge[0]);ridge(c,321,21,3.1,p.ridge[1]);
    for(let i=0;i<840;i++){const x=r()*TW,hy=horizon(x,292,16,.65),y=hy+rr(r,2,32);brush(c,x,y,rr(r,3,23),rr(r,-3,1),i%3?'rgba(244,225,180,.13)':'rgba(75,117,117,.12)',rr(r,1,2.5));}
    if(type==='meadow'){
      const sites=[[162,.78],[742,.74],[1189,.67],[1715,.71]];for(const [x,s] of sites){let y=horizon(x,321,21,3.1);house(c,x+22,y+2,s);house(c,x+40,y+3,s*.75);cypress(c,x+12,y+1,25*s,'#728c7f','#9da58a',r);cypress(c,x+47,y+2,31*s,'#71897a','#9ea58e',r);}
      for(let x of [400,1430]){let y=horizon(x,321,21,3.1);windmill(c,x,y+4,1.12);cypress(c,x+27,y+3,21,'#708b77','#acaf83',r);}
      for(let i=0;i<200;i++){let x=r()*TW,y=horizon(x,321,21,3.1);ellipse(c,x,y-rr(r,0,3),rr(r,2,6),rr(r,2,5),'#7b9985');}
    }else if(type==='pond'){
      for(let i=0;i<145;i++){const x=r()*TW,y=horizon(x,321,21,3.1);rndPatch(c,r,x,y-8,rr(r,5,20),rr(r,7,19),i%2?'#7c9e87':'#8faa92');}
    }else{
      for(const cx of [260,784,1314,1799]){const y=horizon(cx,321,21,3.1);for(let i=0;i<9;i++){const x=cx+i*13-52,hy=horizon(x,321,21,3.1);house(c,x,hy+1,rr(r,.55,.95),true);}path(c,[cx-4,y,cx-4,y-26,cx-8,y-25,cx,y-44,cx+7,y-25,cx+4,y-26,cx+4,y],'#4c6872');c.fillStyle='#f4c887';c.fillRect(cx-1,y-22,2,5);}
    }
    return v;
  }
  function tree(c,r,x,y,size,pond){
    c.save();c.translate(x,y);c.scale(size,size);
    path(c,[-4,1,-2,-32,4,-59,6,-57,3,-27,4,1],pond?'#737e66':'#6d8063');
    const colors=pond?['#86a488','#98b297','#a4b98b','#80a28b']:['#829871','#96a373','#aab17d','#769475'];
    for(let i=0;i<20;i++){let a=r()*TAU,rad=Math.sqrt(r());let dx=Math.cos(a)*21*rad,dy=Math.sin(a)*22*rad;rndPatch(c,r,dx,-52+dy,rr(r,7,15),rr(r,8,17),colors[i%4]);}
    for(let i=0;i<110;i++){let a=r()*TAU,rad=Math.sqrt(r()),dx=Math.cos(a)*28*rad,dy=Math.sin(a)*27*rad;brush(c,dx,-52+dy,rr(r,1,5),-rr(r,.8,2),'rgba(224,216,151,.26)',rr(r,.7,1.7));}
    if(pond){for(let i=0;i<52;i++){let x=rr(r,-27,26),y=-57+rr(r,-8,14),l=rr(r,7,29);curve(c,x,y,x+4,y+l*.35,x+3,y+l*.8,x+2,y+l,i%3?'rgba(124,156,122,.8)':'rgba(167,183,132,.9)',rr(r,.6,1.6));}}
    c.restore();
  }
  function bridge(c,x,y,s){
    c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round';
    const yy=(n)=>-22*Math.sin(n*Math.PI);
    const col='#567e75',lit='#a1b7a0';for(let i=0;i<=10;i++){const px=15*i,h=yy(i/10);line(c,px,h+1,px,h-13,col,2.6);}
    for(let off of [0,-9,-14]){c.beginPath();for(let i=0;i<=40;i++){let px=150*i/40,h=yy(i/40)+off;i?c.lineTo(px,h):c.moveTo(px,h);}c.strokeStyle=off===0?'#577c70':col;c.lineWidth=off===0?4:2;c.stroke();if(off===-14){c.translate(0,-1);c.strokeStyle=lit;c.lineWidth=.85;c.stroke();c.translate(0,1);}}
    c.restore();
  }
  function boat(c,x,y,s){c.save();c.translate(x,y);c.scale(s,s);
    path(c,[-26,0,26,-2,17,5,-11,6,-24,2],'#354f5e');line(c,-21,-1,22,-2,'#bfab87',1);
    line(c,0,0,-1,-38,'#536675',1.4);line(c,-1,-37,-21,-1,'#728286',.7);
    path(c,[1,-32,4,-4,16,-4],'#b6b8a3');c.restore();}
  function middle(type,p,seed){
    const v=canvas(TW,H),c=v.getContext('2d'),r=randf(seed);c.lineCap='round';
    if(type==='meadow'){
      ridge(c,361,22,5.2,'#96a677');
      for(let i=0;i<2500;i++){let x=r()*TW,y=horizon(x,361,22,5.2)+rr(r,2,96);brush(c,x,y,rr(r,2,12),-rr(r,1,4),i%3?'rgba(226,218,151,.33)':'rgba(104,137,98,.29)',rr(r,.8,2.5));}
      for(let i=0;i<48;i++){const x=r()*TW;let y=horizon(x,361,22,5.2)+9;cypress(c,x,y,rr(r,10,27),'#799171','#a3a979',r);}
      for(const x of [135,567,940,1460,1851]){let y=horizon(x,361,22,5.2)+10;tree(c,r,x,y,rr(r,.46,.75),false);}
      ridge(c,408,14,2.1,'#a8ac72');
      for(let i=0;i<3300;i++){const x=r()*TW,y=horizon(x,408,14,2.1)+rr(r,2,100);brush(c,x,y,rr(r,2,13),-rr(r,1,6),i%3?'rgba(229,208,130,.62)':'rgba(109,137,77,.38)',rr(r,.75,1.8));}
      for(let i=0;i<14;i++){const x=55+i*141,y=horizon(x,408,14,2.1)+11;for(let j=0;j<6;j++){let xx=x+j*13;line(c,xx,y+2,xx,y-6,'#8b926a',1.7);}line(c,x,y-3,x+65,y-4,'#989b73',1.4);}
    } else {
      const n=type==='night',wy=327;
      ridge(c,334,7,2.3,p.ridge[2]);c.fillStyle=gradient(c,wy,508,n?['#587d86','#375e74','#2f5264']:['#9fbda6','#91b6ae','#7ba3a1']);c.fillRect(0,wy,TW,H-wy);
      for(let i=0;i<2500;i++){const x=r()*TW,y=rr(r,wy,505);
        brush(c,x,y,rr(r,2,21),rr(r,-.9,.8),i%3?(n?'rgba(175,184,174,.23)':'rgba(222,226,191,.38)'):(n?'rgba(46,70,99,.30)':'rgba(79,136,135,.25)'),rr(r,.7,2));}
      if(n){
        for(let i=0;i<105;i++){let x=r()*TW,y=rr(r,324,328);ellipse(c,x,y,rr(r,.7,1.6),rr(r,.7,1.2),'#f3c27e');for(let j=0;j<4;j++)brush(c,x+rr(r,-4,4),y+rr(r,3,37),rr(r,1.4,5),0,'rgba(252,205,121,.54)',1);}
        for(const x of [240,850,1445,1745])boat(c,x,rr(r,354,376),rr(r,.7,1.05));
      }else{
        for(const x of [165,960,1624]){bridge(c,x,333,.80);tree(c,r,x-28,336,.70,true);tree(c,r,x+152,333,.89,true);}
        for(let i=0;i<74;i++){const x=rr(r,0,TW),y=rr(r,348,430),size=rr(r,1.8,5.8);
          ellipse(c,x,y,size,size*.26,'rgba(103,147,116,.82)',-.06);if(i%4===0){ellipse(c,x+1,y-1,2.7,1.3,'#e8bdc0');ellipse(c,x+2,y-1.7,1.45,1.9,'#f5d5cc');}}
      }
      for(let i=0;i<47;i++){const x=r()*TW,y=rr(r,399,430);for(let j=0;j<6;j++){let dx=rr(r,-8,8),l=rr(r,7,20);line(c,x,y,x+dx,y-l,n?'#58766c':'#819d78',rr(r,.65,1.4));}}
    }
    return v;
  }
  function groundTile(p,seed,type){
    const g=canvas(400,178),c=g.getContext('2d'),r=randf(seed);c.lineCap='round';
    c.fillStyle=gradient(c,0,155,[p.base,p.base,p.deep]);c.fillRect(0,0,400,178);
    for(let i=0;i<1200;i++){const x=rr(r,-5,399),y=rr(r,0,178);brush(c,x,y,rr(r,.7,6.2),rr(r,-1.5,1.2),i%4?'rgba(255,215,144,.14)':'rgba(65,48,45,.18)',rr(r,.6,1.9));}
    for(let i=0;i<58;i++){const x=rr(r,0,400),y=rr(r,16,170),l=rr(r,3,16);brush(c,x,y,l,rr(r,-1.6,1.6),p.line,rr(r,.8,2));if(i%2===0)brush(c,x,y-1,l*.58,0,p.vein,.8);}
    for(let i=0;i<20;i++){const x=rr(r,0,399),y=rr(r,20,164),s=rr(r,1.3,3.5);rndPatch(c,r,x,y,s*1.7,s,p.rock);brush(c,x-s,y-.6,s*1.5,0,'rgba(253,223,171,.25)',.8);}
    for(let x=7;x<398;x+=rr(r,24,52)){let end=rr(r,17,43);curve(c,x,3,x+2,12,x-5,15,x+3,end,p.line,1.2);curve(c,x+1,end*.66,x+3,end*.67,x+6,end*.79,x+8,end*.85,p.line,.7);}
    c.fillStyle=p.lip;c.beginPath();c.moveTo(0,0);c.lineTo(400,0);for(let x=400;x>=0;x-=3)c.lineTo(x,7.7+2*Math.sin(x*Math.PI*2/40)+1.7*Math.sin(x*Math.PI*2/25));c.closePath();c.fill();
    c.fillStyle=p.turf;c.fillRect(0,0,400,5);c.fillStyle=p.lit;c.fillRect(0,0,400,1.8);
    for(let i=0;i<450;i++)brush(c,r()*400,rr(r,2,7),rr(r,1.3,4.6),-rr(r,.6,2.2),r()<.5?p.lip:p.lit,.7);
    return g;
  }
  function get(type){
    if(!themes[type])type='meadow';if(cache.has(type))return cache.get(type);
    const seed=type==='meadow'?127:type==='pond'?234:512,p=themes[type];
    const a={p,sky:paintSky(type,p,seed),far:distant(type,p,seed+19),middle:middle(type,p,seed+22),tile:groundTile(p,seed+90,type)};
    cache.set(type,a);return a;
  }
  function strip(c,img,scroll){const x=mod(scroll,img.width),one=Math.min(W,img.width-x);if(one>0)c.drawImage(img,x,0,one,H,0,0,one,H);if(one<W)c.drawImage(img,0,0,W-one,H,one,0,W-one,H);}
  function backdrop(c,type='meadow',cam=0,t=0){
    const a=get(type);c.drawImage(a.sky,0,0);strip(c,a.far,cam*.21);strip(c,a.middle,cam*.49);
    if(type!=='night'){
      c.strokeStyle=type==='pond'?'rgba(73,112,116,.68)':'rgba(71,99,96,.76)';c.lineWidth=1.25;
      for(let j=0;j<3;j++){const x=mod(302+j*16+t*2.5-cam*.13,W+120)-30,y=173+j%2*6+Math.sin(t*.7+j)*2,h=Math.sin(t*3+j)*1.5;c.beginPath();c.moveTo(x-4,y-1-h);c.quadraticCurveTo(x-2,y-2,x,y+1);c.quadraticCurveTo(x+2,y-2,x+4,y-2+h);c.stroke();}
    }else{
      for(let i=0;i<13;i++){const x=mod(80+i*79-cam*.33,W),y=357+18*Math.sin(i*19+t*.37);ellipse(c,x,y,1.4+Math.sin(t*2+i)*.45,.8,'rgba(255,211,137,.7)');}
    }
  }
  function sprig(c,x,y,s,col,flower,phase,t){
    const dx=Math.sin(t*1.5+phase)*1.7*s;
    curve(c,x,y,x-1*s,y-2*s,x+3*s+dx,y-7*s,x+3*s+dx,y-10*s,col,1.13*s);
    ellipse(c,x+dx*.4,y-4*s,3.5*s,.92*s,col,-2.43);ellipse(c,x+2.3*s,y-6*s,3*s,.88*s,col,-.68);
    if(flower)daisy(c,x+3*s+dx,y-10*s,2.7*s,flower,'#d6a65c',phase);
  }
  function texture(c,a,s,cam){
    const x=Math.round(s.x-cam),y=s.y,w=s.w,h=Math.min(s.h,H-y);if(h<=0)return;
    const l=Math.max(x,0),rt=Math.min(960,x+w);if(rt<=l)return;
    let v=l;while(v<rt){const off=mod(Math.round(v-x),a.tile.width),wid=Math.min(rt-v,a.tile.width-off);c.drawImage(a.tile,off,0,wid,Math.min(h,178),v,y,wid,Math.min(h,178));if(h>178){c.fillStyle=a.p.deep;c.fillRect(v,y+178,wid,h-178);}v+=wid;}
    if(x>=0&&x<W){line(c,x+.5,y+6,x+.5,Math.min(H,y+h),a.p.line,1.6);}
    if(x+w>=0&&x+w<W){line(c,x+w-.5,y+7,x+w-.5,Math.min(y+h,H),a.p.line,1.7);}
  }
  function ground(c,s,cam,t,a){
    const px=s.x-cam;if(px>W+20||px+s.w< -20)return;texture(c,a,s,cam);
    const left=Math.max(s.x,cam-15),right=Math.min(s.x+s.w-2,cam+W+12),start=Math.ceil(left/38)*38;
    for(let wx=start;wx<=right;wx+=38){const r=randf(wx+511),x=wx-cam+rr(r,-5,6);if(x<px+3||x>px+s.w-4)continue;
      const col=r()>.45?a.p.grass:a.p.turf;
      for(let j=0;j<3;j++){let dx=rr(r,-7,7),h=rr(r,2,7);path(c,[x+j,s.y+1,x+j+dx,s.y-h,x+j+1.6,s.y+1],col);}
      if(r()>.72)sprig(c,x,s.y+.5,rr(r,.6,.9),col,r()>.52?a.p.petal:null,r()*5,t);
    }
  }
  function ledge(c,s,cam,p,type){
    const x=s.x-cam,y=s.y,w=s.w,h=s.h;if(x>W+5||x+w<-5)return;
    const timber=type!=='night',base=timber?'#a77d57':'#748077',light=timber?'#c69e70':'#93a48e',dark=timber?'#745b49':'#536361';
    c.save();path(c,[x+1,y+2,x+w-1,y+2,x+w-2,y+h*.66,x+w-7,y+h-1,x+7,y+h-1,x+2,y+h*.62],base,dark,1.4);
    c.save();c.beginPath();c.rect(x+3,y+2,w-6,h-3);c.clip();
    const r=randf(s.x*3+s.y);for(let j=0;j<(w/5);j++){const xx=rr(r,x+1,x+w-2),yy=rr(r,y+3,y+h-1);brush(c,xx,yy,rr(r,5,21),rr(r,-1,1),r()>.5?light:dark,rr(r,.7,1.35));}
    if(timber&&w>70){for(let j=8;j<w;j+=33){line(c,x+j,y+4,x+j+2,y+h-2,dark,.75);}}
    c.restore();path(c,[x,y+1,x+4,y-1,x+w-3,y-1,x+w,y+2,x+w-3,y+6,x+2,y+6],p.turf);line(c,x+3,y,x+w-3,y,p.lit,2);
    for(let i=12;i<w-5;i+=24){let yy=y+3;brush(c,x+i,yy,4,-2,p.lip,1.2);}
    if(w>85){for(const a of [x+9,x+w-10]){curve(c,a,y+3,a+3,y+8,a+3,y+12,a,y+h-1,'rgba(108,92,66,.75)',1.8);}}
    c.restore();
  }
  function box(c,s,cam,t){
    const x=s.x-cam,y=s.y-(s.bump?Math.sin(s.bump*Math.PI)*3.5:0),w=s.w,h=s.h,b=s.used;
    const edge=b?'#796951':'#98613a',face=b?'#aa9878':'#e8b251',hi=b?'#c7b595':'#ffdf8c',mid=b?'#a08c6e':'#d39044';
    path(c,[x+4,y,x+w-4,y,x+w,y+4,x+w,y+h-4,x+w-4,y+h,x+4,y+h,x,y+h-4,x,y+4],edge);
    path(c,[x+5,y+2,x+w-5,y+2,x+w-2,y+5,x+w-3,y+h-5,x+w-5,y+h-3,x+5,y+h-3,x+2,y+h-5,x+2,y+6],face);
    path(c,[x+3,y+5,x+6,y+2,x+w-5,y+2,x+w-3,y+4,x+w-6,y+6,x+6,y+6],hi);
    path(c,[x+3,y+h-6,x+w-6,y+h-6,x+w-3,y+h-9,x+w-3,y+h-5,x+w-6,y+h-3,x+5,y+h-3],mid);
    c.strokeStyle=edge;c.lineWidth=.9;c.strokeRect(x+6.5,y+6.5,w-13,h-13);
    for(const [dx,dy] of [[6,6],[w-6,6],[6,h-6],[w-6,h-6]]){ellipse(c,x+dx,y+dy,1.65,1.65,edge);ellipse(c,x+dx-.2,y+dy-.4,.7,.55,hi);}
    const cx=x+w/2,cy=y+h/2;if(b){line(c,cx-4,cy,cx+4,cy,edge,2);return;}
    daisy(c,cx,cy,Math.min(w,h)*.25,'#fff0bb','#a86a39',.28);
    ellipse(c,cx-.5,cy-.7,1.35,1.1,'#efb75a');
  }
  function flowerItem(c,e,cam,t){
    if(e.taken)return;const x=e.x-cam,y=e.y+Math.sin(t*3+e.x*.014)*2.6,sz=9;
    if(x<-20||x>W+20)return;
    c.save();glow(c,x,y,18,'rgba(255,231,139,.32)','rgba(255,222,123,0)');
    curve(c,x+1,y+2,x+2,y+5,x,y+9,x-2,y+12,'#48745b',1.5);ellipse(c,x+2,y+6.5,4.6,1.8,'#63916b',-.65);
    daisy(c,x,y+1.05,sz,'#947349','#a77a3c',.08);daisy(c,x,y,sz,'#fff5cf','#e0a342',.08);
    ellipse(c,x-.75,y-.7,1.5,1.3,'#ffe7a0');
    if(Math.sin(t*2+e.x)>.72){let px=x+9,py=y-9;line(c,px-2,py,px+2,py,'#fff1ba',.85);line(c,px,py-2,px,py+2,'#fff1ba',.85);}
    c.restore();
  }
  function chestnut(c,e,cam,t){
    if(!e.alive)return;const x=e.x-cam,w=e.w,h=e.h;if(x>W+15||x+w< -15)return;
    const by=e.y+h,sw=Math.sin(t*9+e.x*.01),f=e.face<0?-1:1;
    c.save();c.translate(x+w/2,by);c.scale(f,1);const sx=w/31,sy=h/31;c.scale(sx,sy);
    ellipse(c,0,-.3,14.7,2.2,'rgba(47,46,38,.20)');
    ellipse(c,-6.7,-2.2+sw,5.1,2.4,'#6f4d3e',-.12);ellipse(c,6.8,-2.2-sw,5.4,2.4,'#6f4d3e',.04);
    c.translate(0,-.35-Math.abs(sw)*.8);c.beginPath();c.moveTo(-13,-8);c.bezierCurveTo(-16,-16,-9,-24,-2,-26);c.quadraticCurveTo(2,-31,2,-31);c.quadraticCurveTo(3,-26,7,-23);c.bezierCurveTo(13,-20,17,-11,12,-6);c.bezierCurveTo(8,-2,-8,-2,-13,-8);c.fillStyle='#ad7347';c.fill();c.strokeStyle='#6b503e';c.lineWidth=1.25;c.stroke();
    c.beginPath();c.moveTo(-13,-10);c.bezierCurveTo(-10,-13,7,-14,14,-11);c.bezierCurveTo(14,-2,-9,-1,-13,-8);c.closePath();c.fillStyle='#c99a67';c.fill();
    for (let j=0;j<13;j++){const dx=-10+(j*13%22),dy=-9+(j*7%4);line(c,dx,dy,dx+.8,dy-.9,'#ad855a',.6);}
    curve(c,-10,-15,-9,-20,-6,-22,-3,-23,'#d19757',1.8);ellipse(c,-1,-27,6,2.1,'#789164',-.49);
    for(const dx of [-2,7]){ellipse(c,dx,-14.5,2.6,3.2,'#f8e8bb');ellipse(c,dx+.75,-14.2,1.3,2.05,'#483e38');ellipse(c,dx+.45,-15,.5,.6,'#fff6d8');}
    curve(c,0,-7,1,-8,2,-8,4,-8,'#745141',.9);
    c.restore();
  }
  function marker(c,obj,cam,t,goal=false,night=false){
    if(!obj)return;const x=obj.x-cam,y=obj.y;if(x< -53||x>W+53)return;
    c.save();c.translate(x,y);c.lineJoin='round';c.lineCap='round';
    if(goal){
      ellipse(c,0,1,31,4,'rgba(52,63,45,.19)');
      path(c,[-18,0,-18,-91,-13,-93,-11,-1],'#886d50','#665940',.9);line(c,-15,-88,-14,-3,'#c1a073',1);
      path(c,[-19,-91,20,-94,22,-88,-19,-85],'#b08b60','#715d47',1.3);line(c,-12,-80,1,-88,'#876c4e',4);
      line(c,11,-89,11,-80,'#574f3d',1.6);
      c.save();c.translate(11,-79);c.rotate(Math.sin(t*2)*.046);ellipse(c,0,0,2.8,2.2,'#a98542');
      c.beginPath();c.moveTo(-2,0);c.bezierCurveTo(-9,0,-8,8,-9,14);c.quadraticCurveTo(-10,18,-13,20);c.quadraticCurveTo(0,25,13,20);c.quadraticCurveTo(10,17,9,14);c.bezierCurveTo(8,8,8,0,2,0);c.fillStyle='#e1b15e';c.fill();c.strokeStyle='#896e41';c.lineWidth=1.4;c.stroke();
      curve(c,-4,3,-7,7,-4,13,-8,17,'#f8da8d',2.1);ellipse(c,0,20,11,2.2,'#bc8c4c');ellipse(c,0,22,2.6,2.5,'#8d7041');
      line(c,0,24,0,35,'#9d8962',1.2);path(c,[-1,33,-3,38,0,39,2,34],'#a7aa77');c.restore();
      if(night)glow(c,11,-66,31,'rgba(255,203,111,.20)','rgba(255,203,111,0)');
      for(let n of [-22,-19,-12,-3])sprig(c,n,-1,.88,'#6f8c5c','#fff1b4',n,t);
    }else{
      ellipse(c,0,1,15,2.6,'rgba(51,57,45,.17)');line(c,0,0,0,-62,'#7d6952',3);line(c,-1,0,-1,-61,'#c5a77d',.85);
      const s=Math.sin(t*3)*2;path(c,[1,-60,9,-61,20,-57+s,31,-57+s,25,-53+s,31,-48+s,18,-48+s,10,-53,1,-51],obj.active?'#61968c':'#d9bd83','#8f8866',.8);
      if(obj.active){path(c,[7,-57,9,-55,14,-58,10,-53,8,-53],'#fbf0ce');}
      ellipse(c,0,-64,2.6,2.8,'#e5c78c');sprig(c,-5,0,.75,'#789365',null,2,t);
    }
    c.restore();
  }
  function ambience(c,theme,cam,t){
    for(let i=0;i<(theme==='night'?9:11);i++){
      const x=mod(i*151+Math.sin(i+t*.22)*15+t*(theme==='night'?1:6)-cam*.72,1040)-40;
      const y=204+mod(i*37,190)+Math.sin(t*.7+i*13)*8;
      if(theme==='night'){const a=.24+.4*(.5+.5*Math.sin(i*11+t*1.8));ellipse(c,x,y,1.65,1.5,'rgba(255,222,139,'+a+')');}
      else{const a=.22+.22*(.5+.5*Math.sin(i+t));ellipse(c,x,y,1.7,.85,'rgba(255,244,199,'+a+')',-.6);}
    }
  }
  function draw(c,s,opts={}){
    if(!s){backdrop(c,'meadow',0,0);return;}
    const cam=s.cameraX||0,t=s.time||0,type=s.theme||'meadow',a=get(type);
    c.save();c.lineCap='round';c.lineJoin='round';backdrop(c,type,cam,t);
    for(const q of s.solids||[]){if(q.x-cam>W+12||q.x+q.w-cam< -12)continue;if(q.kind==='ground')ground(c,q,cam,t,a);else if(q.kind==='box')box(c,q,cam,t);else ledge(c,q,cam,a.p,type);}
    marker(c,s.checkpoint,cam,t,false,type==='night');marker(c,s.goal,cam,t,true,type==='night');
    for(const q of s.blooms||[])flowerItem(c,q,cam,t);for(const q of s.enemies||[])chestnut(c,q,cam,t);
    const p=s.player;if(p&&opts.drawDog){
      const sx=p.x-cam,sy=p.y;if(p.grounded)ellipse(c,sx+p.w/2,sy+p.h+1,p.w*.52,3.3,'rgba(62,58,44,.19)');
      c.save();if(p.invuln>0&&Math.floor(p.invuln*9)%2)c.globalAlpha=.58;
      opts.drawDog(c,p,sx,sy,t);c.restore();
    }
    ambience(c,type,cam,t);c.restore();
  }
  window.PupPainter={draw,backdrop};
})();
