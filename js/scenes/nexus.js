const CX=160,CY=122,RX=112,RY=66;
const COL=['#6b3a2e','#3d6a34','#8a3a74','#7a6aa8','#a02860','#3b3560','#a98aa8','#5a4a80','#c060a0','#503a68','#7a7a9a','#a05050'];
const LINES=['Está cerrada con llave.','Esta puerta no se abre. Todavía.','Del otro lado solo hay silencio.','No lleva a ningún lado... por ahora.'];
export function initNexus(cv,dlg,btnE,onEnter){
  const g=cv.getContext('2d'),C=window.CASA,K=C.keys;
  let on=false,walk=0,talks=0,newDoor=false,flash=0,fade=0,fd=0,msg=false,last=0,pa=false,li=0;
  const P={x:CX,y:CY+10,dir:'down',t:0,mv:false};
  const doors=COL.map((c,i)=>{const a=i/12*Math.PI*2+.26;return{c,x:CX+Math.cos(a)*(RX+8),y:CY+Math.sin(a)*(RY+8)};});
  const nd={c:'#9be8ff',x:CX,y:CY+RY+10,isNew:true};
  const all=()=>newDoor?[...doors,nd]:doors;
  const near=()=>{let b=null,bd=26;for(const d of all()){const h=Math.hypot(d.x-P.x,d.y-4-P.y);if(h<bd){bd=h;b=d;}}return b;};
  function act(){
    if(!on||fd)return;
    if(msg){msg=false;dlg.hidden=true;C.sfx('cancel');return;}
    const d=near();if(!d)return;
    if(d.isNew){C.sfx('ok');fd=1;return;}
    C.sfx('buzz');talks++;dlg.textContent=LINES[li++%LINES.length];dlg.hidden=false;msg=true;
  }
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(on&&(k==='e'||k==='enter'||k===' '))act();});
  btnE.addEventListener('pointerdown',()=>act());
  const sprite=(x,y,dir,t,moving)=>window.MADO.draw(g,x,y,dir,t,moving);
  function door(d){
    const x=Math.round(d.x-8),y=Math.round(d.y-28);
    if(d.isNew){g.shadowColor='#9be8ff';g.shadowBlur=14;}
    g.fillStyle='#120a1a';g.fillRect(x-1,y-1,18,30);g.fillStyle=d.c;g.fillRect(x,y,16,28);g.shadowBlur=0;
    g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x+3,y+3,10,8);g.fillRect(x+3,y+15,10,9);g.fillStyle='#e8d070';g.fillRect(x+12,y+14,2,2);
  }
  function draw(dt){
    g.fillStyle='#000';g.fillRect(0,0,320,240);
    g.strokeStyle='#363c36';g.lineWidth=2;
    for(const k of[1,.78,.5]){g.beginPath();g.ellipse(CX,CY,(RX+16)*k,(RY+16)*k,0,0,7);g.stroke();}
    for(let i=0;i<16;i++){const a=i/16*6.283;g.fillStyle=i%2?'#2a2e2a':'#232723';g.fillRect(Math.round(CX+Math.cos(a)*RX*.7-4),Math.round(CY+Math.sin(a)*RY*.7-2),8,4);}
    const list=all().map(d=>({y:d.y,f:()=>door(d)}));list.push({y:P.y,f:()=>sprite(P.x,P.y,P.dir,P.t,P.mv)});
    list.sort((a,b)=>a.y-b.y).forEach(o=>o.f());
    const n=near();if(n&&!msg&&!fd){g.fillStyle='#ffe9a0';g.font='6px "Press Start 2P",monospace';g.textAlign='center';g.fillText('E',Math.round(n.x),Math.round(n.y-34));}
    const gr=g.createRadialGradient(CX,CY,50,CX,CY,200);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.75)');g.fillStyle=gr;g.fillRect(0,0,320,240);
    if(flash>0){g.fillStyle='rgba(255,255,255,'+flash+')';g.fillRect(0,0,320,240);}
    if(fade>0){g.fillStyle='rgba(0,0,0,'+fade+')';g.fillRect(0,0,320,240);}
  }
  function step(dt){
    C.pollPad();const G=C.GP;
    const ap=[...(navigator.getGamepads?navigator.getGamepads():[])].find(x=>x&&x.connected),a=!!(ap&&ap.buttons[0]?.pressed);if(a&&!pa)act();pa=a;
    const dx=((K.arrowright||K.d||G.r)?1:0)-((K.arrowleft||K.a||G.l)?1:0),dy=((K.arrowdown||K.s||G.d)?1:0)-((K.arrowup||K.w||G.u)?1:0);
    P.mv=!!(dx||dy)&&!msg&&!fd;
    if(P.mv){
      const s=((K.shift||G.run)?95:60)*dt/(dx&&dy?1.414:1),ok=(x,y)=>((x-CX)/(RX-6))**2+((y-CY)/(RY-4))**2<=1;
      if(ok(P.x+dx*s,P.y))P.x+=dx*s;if(ok(P.x,P.y+dy*s))P.y+=dy*s;
      P.dir=dx?(dx<0?'left':'right'):(dy<0?'up':'down');P.t+=dt;walk+=dt;C.sfx('step');
    }
    if(!newDoor&&(walk>12||talks>=3)){newDoor=true;flash=1;C.sfx('item');}
    flash=Math.max(0,flash-dt*1.5);
    if(fd){fade+=dt*1.2;if(fade>=1){on=false;onEnter();return;}}
    draw(dt);
  }
  function loop(n){if(!on)return;const dt=Math.min(.05,(n-last)/1000);last=n;step(dt);requestAnimationFrame(loop);}
  return{start(fast){on=true;if(fast){newDoor=true;}last=performance.now();requestAnimationFrame(loop);}};
}
