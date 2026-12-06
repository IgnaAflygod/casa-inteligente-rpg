export function initTitle(el,hasSave,cb){
  const C=window.CASA,li=[...el.querySelectorAll('li')];let i=hasSave?1:0,on=true,pu=0,pd=0,pa=0;
  const paint=()=>{li.forEach((x,k)=>{x.classList.toggle('sel',k===i);x.classList.toggle('off',k===1&&!hasSave);});li[2].textContent='Sonido: '+(C.SND.on?'sí':'no');li[3].textContent='Botones táctiles: '+C.padLabel();};
  const mv=d=>{do{i=(i+d+li.length)%li.length;}while(i===1&&!hasSave);C.sfx('cursor');paint();};
  const pick=()=>{
    if(!on)return;
    if(i===2){C.setSound(!C.SND.on);paint();C.sfx('ok');return;}
    if(i===3){C.cyclePad();paint();C.sfx('ok');return;}
    on=false;clearInterval(tm);C.sfx('ok');(i===0?cb.onNew:cb.onContinue)();};
  addEventListener('keydown',e=>{if(!on)return;const k=e.key.toLowerCase();
    if(k==='arrowup'||k==='w')mv(-1);else if(k==='arrowdown'||k==='s')mv(1);else if(k==='enter'||k==='e'||k===' ')pick();});
  li.forEach((x,k)=>x.addEventListener('click',()=>{if(k===1&&!hasSave)return;i=k;paint();pick();}));
  const tm=setInterval(()=>{
    const p=[...(navigator.getGamepads?navigator.getGamepads():[])].find(x=>x&&x.connected);if(!p)return;
    const u=p.buttons[12]?.pressed||p.axes[1]<-.5,d=p.buttons[13]?.pressed||p.axes[1]>.5,a=p.buttons[0]?.pressed;
    if(u&&!pu)mv(-1);if(d&&!pd)mv(1);if(a&&!pa)pick();pu=u;pd=d;pa=a;},60);
  paint();
}
