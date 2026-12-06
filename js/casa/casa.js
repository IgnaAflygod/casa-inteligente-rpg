'use strict';
/* ============ MUNDO: mapa en baldosas rediseñado a partir del plano ============ */
const T=16, W=56, H=26;
const cv=document.getElementById('c');
const ctx=cv.getContext('2d');
let g=ctx;                                   // contexto activo (fondo estático o pantalla)
const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

const tiles=Array.from({length:H},()=>Array(W).fill(0));   // 1 = pared
const roomOf=Array.from({length:H},()=>Array(W).fill(''));
const blocked=Array.from({length:H},()=>Array(W).fill(false));
for(let x=0;x<W;x++){tiles[0][x]=1;tiles[H-1][x]=1;}
for(let y=0;y<H;y++){tiles[y][0]=1;tiles[y][W-1]=1;tiles[y][16]=1;tiles[y][41]=1;}
for(let x=0;x<=16;x++)tiles[12][x]=1;
for(let x=41;x<W;x++)tiles[12][x]=1;
for(let x=16;x<=32;x++)tiles[8][x]=1;
for(let y=0;y<=8;y++)tiles[y][32]=1;
const GAPS=[[16,9],[16,10],[16,14],[16,15],[27,8],[28,8],[41,9],[41,10],[41,20],[41,21]];
GAPS.forEach(([x,y])=>tiles[y][x]=0);
function fillRoom(name,x0,y0,x1,y1){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)roomOf[y][x]=name;}
fillRoom('estudio',1,1,15,11); fillRoom('garaje',1,13,15,24); fillRoom('cocina',17,1,31,7);
fillRoom('sala',17,9,40,24); fillRoom('sala',33,1,40,8); fillRoom('dorm1',42,1,54,11); fillRoom('dorm2',42,13,54,24);
GAPS.forEach(([x,y])=>roomOf[y][x]='sala');
const WINDOWS=[];
for(let x=5;x<=8;x++)WINDOWS.push([x,0]);
for(let x=24;x<=27;x++)WINDOWS.push([x,0]);
for(let x=36;x<=39;x++)WINDOWS.push([x,0]);          // ventana donde va el aire acondicionado
for(let y=16;y<=20;y++){WINDOWS.push([0,y]);WINDOWS.push([55,y]);}
for(let y=3;y<=7;y++)WINDOWS.push([55,y]);
const DOORTILES=[[28,25],[29,25]];            // puerta inteligente: pasable solo si está en Unlock
const GARAGETILES=[4,5,6,7,8,9,10];           // puerta del garaje en la pared inferior

/* ---- objetos del plano ---- */
// kind: dev = dispositivo de red/IoT, deco = mobiliario
const OBJ=[]; const BY={};
function add(id,name,x,y,w,h,kind,opt={}){
  const o=Object.assign({id,name,x,y,w,h,kind,cx:(x+w/2)*T,cy:(y+h/2)*T,wall:false,ceil:false},opt);
  OBJ.push(o);BY[id]=o;
  if(!o.wall&&!o.ceil&&!o.free) for(let j=0;j<h;j++)for(let i=0;i<w;i++)blocked[y+j][x+i]=true;
  return o;
}
// Estudio
add('rack','Rack de servidores',12,1,4,7,'deco');
add('desk','Escritorio',2,9,9,3,'deco');
add('pc','PC-Casa',3,9,2,2,'dev');
add('sbc','SBC0',7,9,2,2,'dev');
add('iotserver','Servidor-IoT',13,2,2,2,'dev');
add('radius','Servidor-RADIUS',13,5,2,2,'dev');
// Cocina
add('stove','Cocina',23,2,2,2,'deco');
add('fridge','Refrigerador',27,2,4,2,'deco');
// Sala
add('thermo','Termostato',20,8,2,1,'dev',{wall:true});
add('sideboard','Mueble del router',27,10,4,2,'deco');
add('router','Router-Casa',28,10,2,2,'dev',{free:true});
add('smoke','DetectorHumo',19,13,2,2,'dev',{ceil:true});
add('ap','AP-IoT',29,15,2,2,'dev',{ceil:true});
add('fan','Ventilador',23,15,3,3,'dev',{ceil:true});
add('furnace','Calefactor',22,23,4,2,'dev');
add('sidetable','Mesita',34,10,2,2,'deco');
add('lamp','Lámpara',34,10,2,2,'dev',{free:true});
add('shelf','Sofá',33,14,2,7,'deco');
add('tvtable','TV',39,15,2,3,'deco');
add('cam','Cámara',39,11,2,2,'dev',{ceil:true});
add('ac','AireAcond',36,1,4,2,'dev');
add('window','Ventana',36,25,4,1,'dev',{wall:true});
add('door','PuertaInteligente',28,25,2,1,'dev',{wall:true});
// Dormitorios
add('bed1','Cama',44,2,7,4,'deco');
add('nightstand1','Mesita de noche',42,3,2,2,'deco');
add('tablet','Tablet-Casa',42,3,2,2,'dev',{free:true});
add('wardrobe1','Armario',52,2,2,5,'deco');
add('desk1','Escritorio',44,22,5,2,'deco');
add('laptop','Laptop-Casa',45,22,2,2,'dev',{free:true});
add('bed2','Cama',44,16,7,4,'deco');
add('nightstand2','Mesita de noche',42,17,2,2,'deco');
add('nightstand3','Mesita de noche',42,5,2,2,'deco');
add('phone','Telefono-Casa',42,5,2,2,'dev',{free:true});
add('wardrobe2','Armario',52,15,2,5,'deco');
// Garaje
add('motion','Motion Sensor',11,16,2,2,'dev',{ceil:true});
add('car','Old Car',6,16,3,4,'dev');
add('garage','Garaje',4,25,7,1,'dev',{wall:true});

/* ---- enlaces de red (como en la topología de Packet Tracer) ---- */
const WIRED=[['router','radius'],['router','iotserver'],['router','pc'],['router','ap']];
const WIFI_USERS=[['router','laptop'],['router','tablet'],['router','phone']];
const WIFI_IOT=['lamp','ac','fan','furnace','thermo','smoke','door','window','cam','garage'].map(id=>['ap',id]);
const CABLES=[['sbc','motion'],['sbc','garage']];

/* ============ PIXEL ART: utilidades ============ */
const OUT='#121826';
const PAL={
  wood:['#b07a45','#d6a066','#7e502b'], woodD:['#8a5a30','#ad7843','#5c3a1c'],
  metal:['#a9b4c2','#dfe7f0','#707d8e'], white:['#eef2f7','#ffffff','#b6c0cd'],
  dark:['#2e3649','#4c5974','#1a2030'], blue:['#3b82d6','#82b8f4','#245aa0'],
  red:['#d9463f','#ff8a82','#9a2a25'], green:['#2fae6a','#74e3a6','#1c7a46'],
  cream:['#eadcc0','#fcf4e0','#bfae8c'], navy:['#2c4a7a','#4a6fa8','#1b3052']
};
// caja con borde, luz arriba-izquierda y sombra abajo-derecha
function box(x,y,w,h,p,o){R(x,y,w,h,o||OUT);R(x+1,y+1,w-2,h-2,p[0]);R(x+1,y+1,w-2,1,p[1]);R(x+1,y+1,1,h-2,p[1]);R(x+1,y+h-2,w-2,1,p[2]);R(x+w-2,y+1,1,h-2,p[2]);}
function disc(cx,cy,r,fill,out,hl){
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    const d=Math.sqrt(dx*dx+dy*dy);if(d>r+.2)continue;
    R(cx+dx,cy+dy,1,1,d>r-1?out:fill);
  }
  if(hl&&r>=3){R(cx-Math.floor(r/2),cy-Math.floor(r/2),Math.max(1,Math.floor(r/3)),1,hl);R(cx-Math.floor(r/2),cy-Math.floor(r/2)+1,1,Math.max(1,Math.floor(r/3)-1),hl);}
}
function ellipseShadow(cx,cy,rx,ry,a){g.fillStyle='rgba(0,0,0,'+a+')';for(let dy=-ry;dy<=ry;dy++){const w=Math.round(rx*Math.sqrt(1-(dy*dy)/(ry*ry)));g.fillRect(Math.round(cx-w),Math.round(cy+dy),w*2,1);}}
function dabLine(x0,y0,x1,y1,s,c){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))||1;for(let i=0;i<=n;i++){R(x0+(x1-x0)*i/n-(s>>1),y0+(y1-y0)*i/n-(s>>1),s,s,c);}}
const DIG={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111'};
function digits(str,x,y,c,s){s=s||1;let cx=x;for(const ch of str){if(DIG[ch]){const p=DIG[ch];for(let i=0;i<15;i++)if(p[i]==='1')R(cx+(i%3)*s,y+Math.floor(i/3)*s,s,s,c);cx+=4*s;}else if(ch==='-'){R(cx,y+2*s,3*s,s,c);cx+=4*s;}else cx+=3*s;}}
const hash=(x,y)=>((x*73856093)^(y*19349663))>>>0;

/* ---- suelos y paredes ---- */
function drawFloorTile(x,y){
  const r=roomOf[y][x]||'sala', px=x*T, py=y*T, ch=(x+y)&1, h=hash(x,y);
  if(r==='estudio'||r==='sala'){
    const c=r==='estudio'?['#b58259','#a97652','#8d6240','#c79a6e']:['#d0a672','#c49b69','#a98352','#e0bb88'];
    R(px,py,T,T,c[ch]);
    R(px,py+7,T,1,c[2]);R(px,py+15,T,1,c[2]);
    R(px+((h%7)+2),py,1,7,c[2]);R(px+(((h>>3)%7)+8),py+8,1,7,c[2]);
    R(px+(h%9)+3,py+3,4,1,c[3]);R(px+((h>>5)%9)+2,py+11,5,1,c[3]);R(px+1,py+1,2,1,c[3]);
  }else if(r==='cocina'){
    R(px,py,T,T,ch?'#ece8da':'#dcd7c4');R(px,py,T,1,'#b8b29b');R(px,py,1,T,'#b8b29b');R(px+1,py+1,T-2,1,'#f7f4ea');R(px+1,py+1,1,T-2,'#f7f4ea');
    R(px+((h%9)+4),py+((h>>4)%9)+4,2,1,'#c9c3ad');
  }else if(r==='garaje'){
    R(px,py,T,T,ch?'#9ea5ad':'#939aa2');
    R(px+(h%13),py+((h>>4)%13),2,1,'#7a828b');R(px+((h>>8)%13),py+((h>>12)%13),1,1,'#b9bfc6');R(px+((h>>3)%12)+1,py+((h>>9)%12)+1,3,1,'#868e97');
    if(h%11===0){R(px+3,py+5,5,1,'#6c747d');R(px+7,py+6,3,1,'#6c747d');}
  }else{
    R(px,py,T,T,ch?'#8399bd':'#788ea9');
    for(let i=0;i<5;i++)R(px+((h>>(i*2))%13)+1,py+((h>>(i*3+1))%13)+1,1,1,ch?'#96abd0':'#8aa0c2');
    R(px,py+15,T,1,'#6c7f9f');
  }
}
function drawWallTile(x,y){
  const px=x*T,py=y*T,below=y+1<H&&!tiles[y+1][x];
  R(px,py,T,T,'#566b8f');R(px,py,T,1,'#7e96bd');R(px,py+1,T,1,'#6a82a8');
  if(below){
    R(px,py+T-7,T,7,'#33425e');
    for(let r=0;r<2;r++){R(px,py+T-6+r*3,T,1,'#2a374f');const off=((x+r)&1)?0:5;R(px+off,py+T-6+r*3,1,3,'#2a374f');R(px+off+8,py+T-6+r*3,1,3,'#2a374f');}
    R(px,py+T-1,T,1,'#1c2538');
  }else{R(px+((x*3)&7),py+4,4,1,'#607797');R(px+((y*5)&7)+2,py+9,3,1,'#4c6285');}
}
function drawWindowTile(x,y){
  const px=x*T,py=y*T,vert=(x===0||x===W-1);
  R(px,py,T,T,'#e8edf3');R(px,py,T,1,'#fff');
  R(px+1,py+1,T-2,T-2,'#3c4a62');
  R(px+2,py+2,T-4,T-4,'#6fc7ea');R(px+2,py+2,T-4,3,'#a7e4fa');
  R(px+3,py+3,5,1,'#fff');R(px+9,py+5,3,1,'#fff');
  if(vert){R(px+2,py+T/2,T-4,1,'#e8edf3');}else{R(px+T/2,py+2,1,T-4,'#e8edf3');}
  R(px,py+T-3,T,3,'#cdb99a');R(px,py+T-1,T,1,'#9a8765');
}
/* ---- mobiliario estático ---- */
function drawDesk(o){const px=o.x*T,py=o.y*T,w=o.w*T,h=o.h*T;
  R(px,py,w,h,OUT);R(px+1,py+1,w-2,h-6,PAL.wood[0]);R(px+1,py+1,w-2,2,PAL.wood[1]);
  for(let i=0;i<w-4;i+=11)R(px+3+i,py+6+(i%3)*4,6,1,PAL.wood[2]);
  R(px+1,py+h-5,w-2,4,PAL.woodD[0]);R(px+1,py+h-5,w-2,1,PAL.woodD[1]);
  R(px+4,py+h-4,10,2,PAL.woodD[2]);R(px+w-14,py+h-4,10,2,PAL.woodD[2]);R(px+7,py+h-4,4,1,'#e0b970');R(px+w-11,py+h-4,4,1,'#e0b970');
}
function drawSmallDesk(o){drawDesk(o);}
function drawNightstand(o){const px=o.x*T,py=o.y*T;
  box(px+1,py+2,30,28,PAL.wood);R(px+3,py+4,26,14,PAL.wood[1]);R(px+3,py+4,26,1,'#f0c488');R(px+6,py+8,6,1,PAL.wood[0]);R(px+17,py+12,8,1,PAL.wood[0]);
  box(px+4,py+20,24,8,PAL.woodD);R(px+14,py+23,4,2,'#e8c46e');R(px+14,py+23,4,1,'#fff0b0');
}
function drawSidetable(o){drawNightstand(o);}
function drawBed(o){const px=o.x*T,py=o.y*T,w=o.w*T,h=o.h*T;
  R(px,py,w,h,OUT);R(px+1,py+1,w-2,h-2,PAL.woodD[0]);R(px+1,py+1,w-2,8,PAL.wood[0]);R(px+1,py+1,w-2,2,PAL.wood[1]);
  R(px+4,py+10,w-8,h-14,'#f4f6fb');
  R(px+4,py+26,w-8,h-30,'#4b79bd');R(px+4,py+26,w-8,2,'#7ea6e0');R(px+4,py+h-6,w-8,2,'#34599a');
  for(let i=0;i<w-10;i+=9){R(px+6+i,py+31,5,1,'#6c95d3');R(px+10+i,py+40,5,1,'#6c95d3');}
  box(px+8,py+11,22,13,PAL.white);R(px+12,py+16,12,1,'#c9d3e1');
  box(px+w-30,py+11,22,13,PAL.white);R(px+w-26,py+16,12,1,'#c9d3e1');
  R(px+4,py+25,w-8,1,'#cdd6e6');
}
function drawWardrobe(o){const px=o.x*T,py=o.y*T,w=o.w*T,h=o.h*T;
  R(px,py,w,h,OUT);R(px+1,py+1,w-2,h-2,'#7a4f2d');R(px+1,py+1,w-2,3,'#a47245');
  box(px+3,py+6,w/2-4,h-10,PAL.wood);box(px+w/2+1,py+6,w/2-4,h-10,PAL.wood);
  R(px+6,py+12,w/2-10,1,PAL.wood[2]);R(px+6,py+h-14,w/2-10,1,PAL.wood[2]);R(px+w/2+4,py+12,w/2-10,1,PAL.wood[2]);R(px+w/2+4,py+h-14,w/2-10,1,PAL.wood[2]);
  R(px+w/2-5,py+h/2-4,2,8,'#f0cf7a');R(px+w/2+3,py+h/2-4,2,8,'#f0cf7a');R(px+2,py+h-4,w-4,2,'#3d2614');
}
function drawFridge(o){const px=o.x*T,py=o.y*T;
  R(px,py,64,32,OUT);
  for(let i=0;i<2;i++){const bx=px+1+i*31;box(bx,py+1,31,30,PAL.white);R(bx+3,py+4,25,1,'#d9e1ec');R(bx+(i?4:23),py+8,3,16,PAL.metal[2]);R(bx+(i?4:23),py+8,1,16,PAL.metal[1]);R(bx+8,py+12,6,5,'#f58a8a');R(bx+16,py+19,5,4,'#7ec7f5');}
  R(px+2,py+29,60,2,'#9aa6b6');
}
function drawStove(o){const px=o.x*T,py=o.y*T;
  box(px+1,py+1,30,30,PAL.metal);R(px+3,py+3,26,16,'#2c3340');
  for(const[ax,ay]of[[9,8],[22,8],[9,16],[22,16]]){disc(px+ax,py+ay,5,'#3b4454','#10141c','#5a6578');disc(px+ax,py+ay,2,'#10141c','#10141c');}
  R(px+3,py+21,26,8,'#4a5568');R(px+5,py+22,22,5,'#202733');R(px+8,py+23,16,1,'#5e6a80');
  for(let i=0;i<4;i++)disc(px+6+i*7,py+20,1,'#e8c46e','#8a6a24');
}
function drawShelf(o){const px=o.x*T,py=o.y*T,w=32,h=112,cu=['#a45a95','#c47ab4','#6e3a66'];   // sofá vertical, mira hacia la TV (derecha)
  R(px,py,w,h,OUT);R(px+1,py+1,w-2,h-2,'#5b2e54');R(px+1,py+1,2,h-2,'#8a4c80');
  box(px+3,py+3,9,h-6,['#6e3a66','#8a4c80','#4a2444']);                                  // respaldo
  box(px+12,py+3,w-14,10,['#6e3a66','#c47ab4','#4a2444']);box(px+12,py+h-13,w-14,10,['#6e3a66','#c47ab4','#4a2444']);   // brazos
  for(let i=0;i<3;i++)box(px+12,py+14+i*29,w-14,27,cu);                                  // cojines del asiento
  box(px+16,py+19,10,8,['#e8b04c','#ffd27a','#b3802a']);
}
function drawRack(o){const px=o.x*T,py=o.y*T,w=64,h=112;
  R(px,py,w,h,OUT);R(px+1,py+1,w-2,h-2,'#2a3140');R(px+1,py+1,w-2,2,'#4c5974');
  R(px+3,py+4,4,h-12,'#1a2030');R(px+w-7,py+4,4,h-12,'#1a2030');
  for(let i=0;i<9;i++){R(px+3,py+8+i*11,4,1,'#8a96ab');R(px+w-7,py+8+i*11,4,1,'#8a96ab');}
  R(px+8,py+4,w-16,h-12,'#0e121b');
  for(let i=0;i<4;i++)R(px+8,py+54+i*10,w-16,1,'#232b3b');
  for(let i=0;i<w-16;i+=4)R(px+9+i,py+h-18,2,10,'#1b2233');     // ventilación inferior
  R(px+2,py+h-6,w-4,4,'#10141c');R(px+4,py+h-3,6,2,'#555e70');R(px+w-10,py+h-3,6,2,'#555e70');
}
function drawSideboard(o){const px=o.x*T,py=o.y*T;
  R(px,py,64,32,OUT);R(px+1,py+1,62,16,PAL.wood[0]);R(px+1,py+1,62,2,PAL.wood[1]);
  for(let i=0;i<60;i+=13)R(px+3+i,py+9,7,1,PAL.wood[2]);
  box(px+3,py+18,28,11,PAL.woodD);box(px+33,py+18,28,11,PAL.woodD);R(px+15,py+22,4,2,'#e8c46e');R(px+45,py+22,4,2,'#e8c46e');
  R(px+3,py+29,4,2,'#3d2614');R(px+57,py+29,4,2,'#3d2614');
}
function drawTvTable(o){const px=o.x*T,py=o.y*T;
  R(px,py,32,48,OUT);R(px+1,py+1,30,46,PAL.woodD[0]);R(px+1,py+1,30,2,PAL.wood[1]);R(px+4,py+30,24,14,PAL.woodD[2]);R(px+8,py+32,16,10,PAL.wood[2]);
  // TV de perfil, pantalla hacia la sala
  box(px+16,py+4,8,34,PAL.dark);R(px+17,py+6,2,30,'#5f86b8');R(px+17,py+6,2,6,'#a5c8f0');R(px+20,py+5,3,32,'#1a2030');
  R(px+12,py+16,4,10,'#10141c');
}
function drawParking(){
  const x0=4*T,y0=15*T,x1=14*T,y1=22*T;
  g.fillStyle='rgba(232,208,74,.8)';
  for(let x=x0;x<x1;x+=8){g.fillRect(x,y0,5,2);g.fillRect(x,y1,5,2);}
  for(let y=y0;y<y1;y+=8){g.fillRect(x0,y,2,5);g.fillRect(x1,y,2,5);}
  for(const[cx,cy]of[[x0,y0],[x1,y0],[x0,y1],[x1,y1]])disc(cx+1,cy+1,4,'#cfd5dc','#5a626b','#fff');
}
/* ---- construir el fondo ---- */
const bg=document.createElement('canvas');bg.width=W*T;bg.height=H*T;
const bgx=bg.getContext('2d');
g=bgx;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){tiles[y][x]?drawWallTile(x,y):drawFloorTile(x,y);}
// oclusión ambiental: sombra del piso junto a las paredes
for(let y=1;y<H;y++)for(let x=1;x<W;x++){
  if(tiles[y][x])continue;
  if(tiles[y-1][x]){R(x*T,y*T,T,4,'rgba(10,16,30,.28)');R(x*T,y*T+4,T,2,'rgba(10,16,30,.12)');}
  if(tiles[y][x-1])R(x*T,y*T,3,T,'rgba(10,16,30,.18)');
}
WINDOWS.forEach(([x,y])=>drawWindowTile(x,y));
for(let x=36;x<=39;x++)R(x*T,25*T,T,T,'#2d3a50');
DOORTILES.forEach(([x,y])=>R(x*T,y*T,T,T,'#2d3a50'));
GARAGETILES.forEach(x=>R(x*T,25*T,T,T,'#2d3a50'));
drawParking();
const STATIC={desk:drawDesk,desk1:drawSmallDesk,rack:drawRack,bed1:drawBed,bed2:drawBed,wardrobe1:drawWardrobe,wardrobe2:drawWardrobe,fridge:drawFridge,stove:drawStove,tvtable:drawTvTable,shelf:drawShelf,sideboard:drawSideboard,nightstand1:drawNightstand,nightstand2:drawNightstand,nightstand3:drawNightstand,sidetable:drawSidetable};
// sombras de muebles
OBJ.filter(o=>o.kind==='deco').forEach(o=>{R(o.x*T+2,(o.y+o.h)*T,o.w*T-2,3,'rgba(10,16,30,.25)');});
OBJ.filter(o=>o.kind==='deco').forEach(o=>STATIC[o.id]&&STATIC[o.id](o));
g=ctx;

/* ============ APARATOS (sprites con sombreado) ============ */
let ST=null;                                   // estado (lo define el motor)
let NOW=0;                                     // reloj de animación (s)
const blink=(p=0.6)=>Math.floor(NOW/p)%2===0;
const DRAW={
pc(o){const x=o.x*T,y=o.y*T,on=ST.pcOn!==false;
  box(x+22,y+3,9,20,PAL.dark);R(x+24,y+6,5,1,'#0d1119');R(x+24,y+9,5,1,'#0d1119');R(x+24,y+12,5,1,'#0d1119');R(x+25,y+19,3,2,blink(1.4)?'#7dff9a':'#2b5a3a');
  box(x+1,y+2,21,16,PAL.dark);R(x+3,y+4,17,12,'#1f6fc8');R(x+3,y+4,17,1,'#6fb4ff');R(x+4,y+6,7,6,'#e9f2ff');R(x+4,y+6,7,1,'#7fa8e0');R(x+13,y+6,5,4,'#ffd36a');R(x+13,y+11,5,3,'#7dd89a');R(x+3,y+15,17,1,'#12396b');R(x+4,y+15,3,1,'#59a8ff');R(x+5,y+5,1,2,'#ffffffaa');
  R(x+9,y+18,5,2,PAL.metal[2]);box(x+5,y+19,13,3,PAL.metal);
  box(x+2,y+23,19,6,PAL.white);for(let r=0;r<2;r++)for(let c=0;c<8;c++)R(x+4+c*2,y+25+r*2,1,1,'#97a3b4');
  box(x+24,y+25,5,6,PAL.white);R(x+26,y+25,1,3,'#97a3b4');},
sbc(o){const x=o.x*T,y=o.y*T;
  ellipseShadow(x+16,y+30,14,2,.22);
  box(x+1,y+6,30,22,['#139a62','#35d08e','#0b5d3c'],'#052d1d');
  for(let i=0;i<14;i++){R(x+3+i*2,y+8,1,3,'#f0d070');R(x+3+i*2,y+8,1,1,'#fff3b0');}
  box(x+10,y+13,10,9,PAL.dark);R(x+12,y+15,6,1,'#8d9bb4');R(x+12,y+17,4,1,'#5e6c85');R(x+12,y+19,5,1,'#5e6c85');
  box(x+22,y+12,8,6,PAL.metal);box(x+22,y+19,8,6,PAL.metal);R(x+24,y+14,4,2,'#222a38');R(x+24,y+21,4,2,'#222a38');
  R(x+4,y+21,3,3,blink(.4)?'#ffe45e':'#6a5f2a');R(x+4,y+15,4,4,'#202838');R(x+5,y+16,2,2,'#d0d8e6');
  R(x+5,y+28,2,4,'#f5c542');R(x+11,y+28,2,4,'#f5c542');R(x+5,y+28,2,1,'#fff0a0');},
server(o){const x=o.x*T,y=o.y*T,iot=o.id==='iotserver',acc=iot?'#34d0c3':'#f7a640';
  box(x+1,y+1,30,30,['#3a465f','#5d6f92','#232c3f']);
  for(let i=0;i<3;i++){const by=y+4+i*9;box(x+3,by,26,7,['#1a2030','#333f58','#0e121b']);
    for(let k=0;k<4;k++){R(x+5+k*5,by+2,4,3,'#0d1119');R(x+5+k*5,by+2,4,1,'#2b354b');}
    R(x+25,by+2,2,1,blink(.5+i*.17)?'#6dffa0':'#2c6b43');R(x+25,by+4,2,1,acc);}
  R(x+3,y+30-1,26,1,acc);R(x+4,y+2,6,1,acc);},
router(o){const x=o.x*T,y=o.y*T;
  ellipseShadow(x+16,y+29,14,2,.25);
  box(x+6,y+1,4,14,PAL.dark);R(x+7,y,2,3,'#555f77');box(x+22,y+1,4,14,PAL.dark);R(x+23,y,2,3,'#555f77');
  box(x+2,y+13,28,14,PAL.white);R(x+3,y+15,26,3,'#2a7bd6');R(x+3,y+15,26,1,'#7ab4f5');
  for(let i=0;i<5;i++)R(x+6+i*4,y+21,2,2,blink(.3+i*.1)?'#4cd08a':'#2c6b43');
  for(let i=0;i<4;i++)R(x+8+i*5,y+25,3,2,'#2a3345');
  if(ST.wifi.user){for(let k=0;k<3;k++){R(x+13-k*2,y-3-k*2,10+k*4,1,'#8de3ff');}}},
ap(o){const x=o.x*T,y=o.y*T;
  ellipseShadow(x+16,y+27,12,3,.3);
  disc(x+16,y+14,13,'#f2f5f9','#6f7b8e','#ffffff');disc(x+16,y+14,9,'#dfe6ee','#a8b3c2');disc(x+16,y+14,5,'#c4ced9','#8a96a8','#f4f8fc');
  R(x+15,y+13,2,2,blink(.35)?'#4cd08a':'#2c6b43');
  for(let k=0;k<3;k++)R(x+8+k*0,y+1-k*0,1,1,'#fff');
  R(x+9,y+0,14,1,'#ffd36a');R(x+11,y-2,10,1,'#ffd36a');},
thermo(o){const x=o.x*T,y=o.y*T,off=ST.thermoStatus==='Off';
  box(x+1,y+1,30,14,[ '#dde2ea','#ffffff','#9aa5b6']);
  box(x+4,y+3,17,10,off?['#8a968c','#a0aca0','#6a766c']:['#a8dc9c','#c6f0b8','#7fb874'],'#33513a');
  if(!off){digits(String(Math.round(ST.temp)),x+6,y+4,'#1d3a22',2);R(x+17,y+4,2,2,'#1d3a22');R(x+18,y+4,1,1,'#a8dc9c');}
  const cool=ST.ac&&!off,heat=ST.furnace&&!off;
  R(x+23,y+4,6,3,cool?'#2a7bd6':'#7f93b3');R(x+23,y+4,6,1,cool?'#8ec0ff':'#a9b8cf');R(x+23,y+9,6,3,heat?'#e03c3c':'#b88a8a');R(x+23,y+9,6,1,heat?'#ff9a90':'#d9b5b5');},
smoke(o){const x=o.x*T,y=o.y*T,al=ST.level>40;
  ellipseShadow(x+16,y+28,11,3,.3);
  disc(x+16,y+14,12,'#f3f5f8','#6f7b8e','#ffffff');disc(x+16,y+14,9,'#dde3ea','#aab4c2');
  for(let a=0;a<12;a++){const an=a/12*Math.PI*2;R(x+16+Math.cos(an)*6.5,y+14+Math.sin(an)*6.5,2,1,'#8a96a8');}
  disc(x+16,y+14,3,'#fbfcfd','#a3adbb','#fff');
  R(x+22,y+7,3,3,al?(blink(.25)?'#ff3b3b':'#7a1d1d'):'#35b36a');R(x+22,y+7,3,1,al?'#ffaaa0':'#8fe8b4');
  if(ST.level>0.05)for(let i=0;i<4;i++)R(x+8+((NOW*9+i*7)%14),y-2-((NOW*8+i*5)%8),3,2,'rgba(225,225,235,.7)');},
fan(o){const x=o.x*T,y=o.y*T,cx=x+24,cy=y+24,sp=ST.fan==='High'?7:ST.fan==='Low'?3:0;
  ellipseShadow(cx,cy+8,20,12,.2);
  const ang=sp?NOW*sp:Math.PI/4;
  for(let k=0;k<4;k++){const a=ang+k*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
    dabLine(cx+c*5,cy+s*5,cx+c*21,cy+s*21,5,'#3a2a1c');dabLine(cx+c*5,cy+s*5,cx+c*20,cy+s*20,3,k%2?'#b58355':'#c99565');}
  if(sp){g.fillStyle='rgba(255,255,255,.08)';for(let r=0;r<4;r++)g.fillRect(cx-21+r,cy-21+r,42-r*2,42-r*2);}
  disc(cx,cy,6,'#efe2c4','#5a4a30','#fff');disc(cx,cy,2,'#c9b98c','#7a6a48');},
furnace(o){const x=o.x*T,y=o.y*T,on=ST.furnace;
  R(x,y,64,32,OUT);R(x+1,y+3,62,26,'#d4dbe5');R(x+1,y+3,62,2,'#fff');
  for(let i=0;i<10;i++){const fx=x+3+i*6;box(fx,y+5,5,22,on?['#ffd4b0','#fff0e0','#ee9a6a']:['#eef2f7','#ffffff','#b6c0cd']);R(fx+1,y+8,3,1,on?'#f0905a':'#c8d1de');R(fx+1,y+14,3,1,on?'#f0905a':'#c8d1de');R(fx+1,y+20,3,1,on?'#f0905a':'#c8d1de');}
  box(x+2,y+1,60,4,PAL.metal);box(x+2,y+27,60,4,PAL.metal);
  disc(x+57,y+16,3,'#d9463f','#6a1a16','#ff9a92');R(x+4,y+30,3,2,'#555e70');R(x+57,y+30,3,2,'#555e70');
  if(on){g.fillStyle='rgba(255,120,40,.18)';g.fillRect(x,y+3,64,28);
    for(let i=0;i<9;i++){const k=(NOW*9+i*4)%12;R(x+4+i*7+Math.round(Math.sin(NOW*5+i)*1.5),y-2-k,2,3,'rgba(255,170,90,'+(0.8-k/16)+')');}
    R(x+2,y+31,60,1,'rgba(255,130,50,.8)');}},
lamp(o){const x=o.x*T,y=o.y*T,st=ST.lamp;
  if(st!=='Off'){const a=st==='On'?0.55:0.26,r=st==='On'?62:40;const gr=g.createRadialGradient(x+16,y+10,3,x+16,y+10,r);gr.addColorStop(0,'rgba(255,238,140,'+a+')');gr.addColorStop(1,'rgba(255,238,140,0)');g.fillStyle=gr;g.fillRect(x+16-r,y+10-r,r*2,r*2);}
  disc(x+16,y+24,5,'#4a4f5c','#1a1f2a','#767d8e');R(x+15,y+12,3,12,'#7a8294');R(x+15,y+12,1,12,'#a8b0c2');
  const sh=st==='Off'?['#cdb86a','#e8d890','#9a8a48']:st==='Dim'?['#ecd65e','#fff0a0','#bfa830']:['#fff27a','#ffffcc','#f0d030'];
  for(let r=0;r<10;r++){const w=10+r*1.2,sx=x+16-w/2;R(sx,y+2+r,w,1,r===0?sh[1]:r>8?sh[2]:sh[0]);R(sx,y+2+r,1,1,OUT);R(sx+w-1,y+2+r,1,1,OUT);}
  R(x+10,y+1,12,1,OUT);R(x+8,y+12,16,1,OUT);},
ac(o){const x=o.x*T,y=o.y*T,on=ST.ac;
  R(x,y+28,64,4,'#c9b79a');R(x,y+31,64,1,'#8a7858');
  box(x+2,y+2,60,27,PAL.white);
  box(x+5,y+6,36,18,['#c5cfdb','#e6ecf3','#8e9aab']);
  for(let i=0;i<5;i++){R(x+7,y+9+i*3,32,1,'#7e8a9c');R(x+7,y+10+i*3,32,1,'#e8eef5');}
  box(x+44,y+5,16,7,PAL.dark);R(x+46,y+7,3,3,on?'#4cd08a':'#4a5566');R(x+51,y+7,7,3,on?'#7fe0ff':'#2a3345');
  for(let i=0;i<4;i++){R(x+45,y+15+i*3,14,1,'#5a6678');R(x+45,y+16+i*3,14,1,'#e0e6ee');}
  if(on){for(let i=0;i<9;i++){const k=(NOW*14+i*7)%28;R(x+7+i*4+(i%2)*2,y+30+k*.9,2,2,'rgba(130,210,255,'+(0.8-k/36)+')');}
    g.fillStyle='rgba(120,200,255,.10)';g.fillRect(x+3,y+7,34,16);}},
cam(o){const x=o.x*T,y=o.y*T;
  ellipseShadow(x+16,y+29,9,3,.3);
  box(x+11,y,10,5,PAL.metal);R(x+15,y+4,3,6,PAL.dark[0]);
  disc(x+16,y+17,9,'#1d2331','#07090e','#5f6c88');disc(x+16,y+17,5,'#0a0d14','#2b3448','#6f8cc0');R(x+14,y+15,2,2,ST.camOn?'#cfe3ff':'#1a2030');
  R(x+23,y+11,3,3,ST.camOn&&blink(.8)?'#ff3b3b':'#3a1414');},
door(o){const x=o.x*T,y=o.y*T,unl=ST.door==='Unlock';
  R(x,y,32,16,'#f0f3f7');R(x+1,y+1,30,15,OUT);R(x+2,y+2,28,14,unl?'#0d111a':'#8a5a30');
  if(!unl){R(x+2,y+2,28,2,'#b27a45');for(const px of[4,17]){box(px,y+5,11,9,PAL.wood);R(px+2,y+7,7,1,PAL.wood[2]);}
    R(x+14,y+8,4,4,'#f0cf7a');R(x+14,y+8,4,1,'#fff3b0');}
  else{R(x+2,y+2,18,14,'#9a6a3c');R(x+2,y+2,18,2,'#c4905a');box(x+5,y+5,12,9,PAL.wood);R(x+22,y+4,8,12,'#f2d98c');R(x+23,y+6,6,10,'#fff3c0');}
  box(x+22,y+3,8,6,PAL.dark);R(x+24,y+4,4,2,unl?'#2fe07a':'#ff4a4a');R(x+23,y+7,6,1,'#7f8ba4');
},
window(o){const x=o.x*T,y=o.y*T,op=ST.windowOpen;
  R(x,y,64,16,'#e8edf3');R(x+1,y+1,62,15,OUT);
  for(let i=0;i<2;i++){const px=x+3+i*30;R(px,y+2,28,12,'#e8edf3');R(px+1,y+3,26,10,(op&&i===1)?'#223049':'#6fc7ea');
    if(!(op&&i===1)){R(px+1,y+3,26,3,'#a7e4fa');R(px+4,y+4,6,1,'#fff');R(px+13,y+8,6,1,'#fff');}}
  R(x+31,y+2,2,12,'#e8edf3');
  if(op){R(x+33,y+3,26,4,'#c8f0ff');R(x+34,y+7,24,2,'#ffffff55');}
  R(x+1,y+2,6,13,'#e8b86a');R(x+1,y+2,2,13,'#fcd88e');R(x+57,y+2,6,13,'#e8b86a');R(x+61,y+2,2,13,'#b88a40');
  if(op){R(x+57+Math.round(Math.sin(NOW*3)*2),y+2,6,13,'#e8b86a');}
  R(x,y+14,64,2,'#cdb99a');},
garage(o){const x=o.x*T,y=o.y*T,p=ST.garage.prog;
  R(x,y,112,16,'#e8edf3');R(x+1,y+1,110,15,OUT);R(x+2,y+2,108,13,'#0b0f17');
  const h=Math.round((1-p)*13);
  R(x+2,y+2,108,h,'#b4bcc7');
  for(let s=0;s<4;s++){const sy=y+2+s*3;if(sy<y+2+h){R(x+2,sy,108,1,'#8a929e');R(x+2,sy+1,108,1,'#cfd6df');}}
  for(let i=0;i<108;i+=27)if(h>0)R(x+2+i,y+2,1,h,'#9aa2ae');
  if(h>5){for(let i=0;i<4;i++)R(x+10+i*26,y+4,14,3,'#6fc7ea');R(x+53,y+10,6,2,'#4a5566');}
  R(x+103,y+3,6,2,p>0.5?'#2fe07a':'#ff4a4a');},
motion(o){const x=o.x*T,y=o.y*T,m=ST.motion;
  ellipseShadow(x+16,y+28,10,3,.28);
  disc(x+16,y+14,12,'#f3f5f8','#6f7b8e','#fff');disc(x+16,y+14,8,m?'#9cf0c0':'#cfe7dc','#5f8a76');
  for(let r=2;r<8;r+=2){g.strokeStyle='rgba(60,110,90,.6)';g.lineWidth=1;g.strokeRect(x+16-r+.5,y+14-r+.5,r*2-1,r*2-1);}
  R(x+15,y+13,2,2,m?'#ffffff':'#6a9a82');R(x+22,y+6,3,3,m?'#46f08c':'#2e6b49');
  if(m){for(let r=0;r<2;r++){const k=(NOW*2+r*.5)%1,s=10+k*30;g.strokeStyle='rgba(70,240,140,'+(1-k)+')';g.lineWidth=2;g.beginPath();g.arc(x+16,y+14,s/2,0,Math.PI*2);g.stroke();}}},
laptop(o){const x=o.x*T,y=o.y*T;
  box(x+4,y+17,26,11,PAL.metal);for(let r=0;r<3;r++)for(let c=0;c<9;c++)R(x+6+c*2+(r%2),y+19+r*2,1,1,'#586377');R(x+13,y+25,8,2,'#8a96a8');
  box(x+5,y+2,24,16,PAL.dark);R(x+7,y+4,20,12,'#1f6fc8');R(x+7,y+4,20,2,'#6fb4ff');R(x+9,y+8,7,6,'#e9f2ff');
  R(x+19,y+8,6,2,'#ffd36a');R(x+19,y+12,6,2,'#7dd89a');
  if(ST.wifi.user){R(x+22,y+4,1,1,'#fff');R(x+23,y+5,1,1,'#fff');R(x+24,y+4,1,1,'#fff');}},
tablet(o){const x=o.x*T,y=o.y*T;
  ellipseShadow(x+16,y+26,9,2,.22);
  box(x+7,y+1,18,24,PAL.dark);R(x+9,y+3,14,19,'#2c86d8');R(x+9,y+3,14,2,'#7fc0ff');
  for(let r=0;r<3;r++)for(let c=0;c<3;c++)R(x+10+c*4,y+7+r*5,3,3,['#ffd36a','#7dd89a','#ff9a8a','#e9f2ff'][(r+c)%4]);
  R(x+15,y+23,2,1,'#8a96a8');R(x+8,y+25,16,2,PAL.metal[2]);},
phone(o){const x=o.x*T,y=o.y*T;
  ellipseShadow(x+16,y+27,7,2,.22);
  if(ST.wifi.user){g.fillStyle='rgba(120,220,255,.16)';g.fillRect(x+4,y,24,26);}
  box(x+10,y+1,12,25,PAL.dark);R(x+12,y+3,8,18,'#2c86d8');R(x+12,y+3,8,2,'#7fc0ff');
  for(let r=0;r<3;r++)for(let c=0;c<2;c++)R(x+13+c*4,y+7+r*4,3,3,['#ffd36a','#7dd89a','#ff9a8a'][(r+c)%3]);
  R(x+15,y+22,2,2,'#8a96a8');R(x+17,y+3,2,1,'#fff');}
};
DRAW.car=function(o){const x=o.x*T,y=o.y*T,on=ST.carOn,sh=Math.sin(NOW*40)*(on?.6:0);
  ellipseShadow(x+24,y+61,22,4,.3);
  if(on){const gr=g.createLinearGradient(0,y+60,0,y+100);gr.addColorStop(0,'rgba(255,246,168,.38)');gr.addColorStop(1,'rgba(255,246,168,0)');g.fillStyle=gr;g.fillRect(x+4,y+60,40,40);}
  for(const[wx,wy]of[[0,8],[43,8],[0,40],[43,40]]){R(x+wx,y+wy+sh,5,14,'#0b0e15');R(x+wx+1,y+wy+1+sh,3,12,'#2a3040');}
  box(x+3,y+2+sh,42,58,['#c23a3a','#ec7068','#86201f']);
  R(x+6,y+4+sh,36,6,'#d84a46');R(x+8,y+12+sh,32,1,'#86201f');R(x+22,y+4+sh,4,8,'#a02a29');
  box(x+7,y+14+sh,34,10,['#35506e','#8fc4ee','#1f3248']);R(x+10,y+16+sh,8,2,'#d6eeff');
  R(x+7,y+26+sh,34,14,'#a82e2e');R(x+7,y+26+sh,34,1,'#e86a62');R(x+10,y+30+sh,28,1,'#86201f');
  box(x+7,y+41+sh,34,8,['#35506e','#8fc4ee','#1f3248']);
  R(x+6,y+52+sh,10,5,on?'#fffbc0':'#e6dca0');R(x+32,y+52+sh,10,5,on?'#fffbc0':'#e6dca0');R(x+6,y+52+sh,10,1,'#fff');R(x+32,y+52+sh,10,1,'#fff');
  R(x+6,y+3+sh,6,3,on?'#ff4a4a':'#8a2a2a');R(x+36,y+3+sh,6,3,on?'#ff4a4a':'#8a2a2a');
  R(x+19,y+56+sh,10,3,'#e8edf3');R(x+21,y+57+sh,6,1,'#3a4560');
  R(x+1,y+22+sh,3,5,'#86201f');R(x+44,y+22+sh,3,5,'#86201f');};
DRAW.iotserver=DRAW.server;DRAW.radius=DRAW.server;

/* ---- personaje ---- */
function drawPlayer(P,t){MADO.draw(ctx,P.x,P.y,P.dir,P.t,P.moving);}

/* ============ CONTENIDO (todo sale del informe del Proyecto 9) ============ */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const USERS={padre:'padre802.11',madre:'madre802.11',hijo1:'hijo1802.11'};
const RESIDUAL=0.0000004;

const INFO={
router:{cat:'Red y seguridad',title:'Router-Casa · Linksys WRT300N',pages:[
 'Este es el Router-Casa, un Linksys WRT300N. Lo pusimos en el centro de la casa para que el WiFi cubra todos los ambientes. Es el núcleo de la red: IP 192.168.10.1, puerta de enlace de 192.168.10.0/24.',
 'Hace tres trabajos: reparte IP por DHCP (pool desde 192.168.10.100, hasta 100 usuarios), emite el SSID CasaInteligente con WPA2-Enterprise y cifrado AES, y hace de autenticador.',
 'Ojo: el router NO guarda usuarios. Solo reenvía las credenciales al Servidor-RADIUS (192.168.10.10, puerto 1645) con la clave compartida Casa2026. Eso lo configuramos en Wireless > Wireless Security.']},
radius:{cat:'Red y seguridad',title:'Servidor-RADIUS · 192.168.10.10',pages:[
 'Servidor-RADIUS (Server-PT): IP estática 192.168.10.10, conectado al Ethernet 1 del router. Aquí activamos el servicio AAA.',
 'En Network Configuration registramos al cliente: nombre Router-Casa, IP 192.168.10.1, tipo Radius y clave Casa2026 (valor de laboratorio, igual en el servidor y en el router).',
 'Después creamos los usuarios de la familia. Apúntalos para tu Control IoT: padre / padre802.11 · madre / madre802.11 · hijo1 / hijo1802.11.',
 'Packet Tracer fija el puerto en 1645, el valor histórico; el estándar actual es 1812. Lo importante es que el router y el servidor usen el mismo. Si alguien se va, se borra solo su usuario y nadie más tiene que cambiar nada.']},
iotserver:{cat:'Red y seguridad',title:'Servidor-IoT · 192.168.10.11',pages:[
 'Servidor-IoT (Server-PT): IP estática 192.168.10.11 en el Ethernet 2 del router. Registra los dispositivos en modo Remote Server y ejecuta las reglas condicionales.',
 'Se maneja desde el navegador de la tablet o el teléfono en http://192.168.10.11/home.html. Tiene IP fija porque los dispositivos IoT apuntan a ella: si cambiara, dejarían de reportar.']},
pc:{cat:'Red y seguridad',title:'PC-Casa · equipo de administración',pages:[
 'PC-Casa (PC-PT): va por cable al Ethernet 3 del router y recibe su IP por DHCP. Es nuestro equipo de administración: una conexión estable para configurar el servidor IoT y revisar los dispositivos.']},
ap:{cat:'Red y seguridad',title:'AP-IoT · SSID HomeGateway',pages:[
 'AP-IoT (AccessPoint-PT): conectado por cable al Ethernet 4 del router. Emite el SSID HomeGateway y por ahí se conectan los dispositivos IoT.',
 'Lo separamos de la red de usuarios porque los dispositivos IoT suelen tener menos seguridad: si uno falla o lo comprometen, el daño queda limitado.',
 'Punto débil que reconocemos: HomeGateway quedó sin autenticación en esta prueba. La mejora propuesta es protegerla con WPA2-PSK.']},
laptop:{cat:'Clientes WiFi',title:'Laptop-Casa · WPA2-Enterprise',pages:[
 'Laptop-Casa (Laptop-PT con tarjeta WPC300N). Se conecta por WiFi al SSID CasaInteligente con WPA2-Enterprise: pone su usuario y contraseña y recibe una IP 192.168.10.x por DHCP.']},
tablet:{cat:'Clientes WiFi',title:'Tablet-Casa · panel de climatización',pages:[
 'Tablet-Casa (TabletPC-PT). También entra con WPA2-Enterprise. En el Ejercicio 2, desde su panel IoT se consulta y controla la climatización: aire, ventilador y calefactor.']},
phone:{cat:'Clientes WiFi',title:'Telefono-Casa · tu Control IoT',pages:[
 'Telefono-Casa (SMARTPHONE-PT). Se conectó con WPA2-Enterprise y respondió al ping hacia el servidor IoT (192.168.10.11). Tu Control IoT hace el papel de este teléfono.',
 'En el Ejercicio 3 lo usamos para encender y apagar la lámpara de forma inalámbrica. Pulsa C para abrir tu Control IoT.']},
thermo:{cat:'Sensores',title:'Termostato · sensor de temperatura',pages:[
 'Termostato (Thermostat): sensor que mide la temperatura y es la referencia de las reglas del aire, el ventilador y el calefactor, para que no funcionen cuando no hace falta.',
 'En la simulación su lectura quedó congelada, así que modificamos main.js: en mouseEvent la temperatura pasa de 20 a 28, a 15 y vuelve a 20 en cada clic, y luego se reporta al servidor con sendReport().']},
smoke:{cat:'Sensores',title:'DetectorHumo · sensor de humo',pages:[
 'DetectorHumo (Smoke Detector): toma la variable de entorno Smoke y activa su alarma interna cuando el nivel supera 40. Reporta el nivel al servidor IoT para actuar sin esperar a que alguien lo note.',
 'La guía dice Alt + clic, pero en Packet Tracer 9.0.1 no cambió el nivel y se quedó en 0. Por eso agregamos al programa del detector una propiedad smoke_test para simular el humo.',
 'Con smoke_test en 60 el sensor supera el umbral de alarma, reporta el nivel y la regla Emergencia desbloquea la puerta.']},
cam:{cat:'Sensores',title:'Cámara · Webcam',pages:['Cámara (Webcam): sensor que vigila la vivienda y apoya la seguridad perimetral. Es uno de los 10 dispositivos registrados en el servidor IoT.']},
motion:{cat:'Sensores',title:'Motion Sensor · garaje',pages:[
 'Motion Sensor: sensor conectado por cable (IoT Custom Cable) al pin D0 de la placa SBC. Detecta la llegada de una persona o de un vehículo al garaje y da la señal para abrirlo.',
 'En Packet Tracer se activa con Alt + mover el mouse sobre él. Aquí basta con acercarte.']},
ac:{cat:'Actuadores',title:'AireAcond · Air Conditioner',pages:[
 'AireAcond (Air Conditioner): actuador. Regla Encender AC: Termostato Temperature >= 25 °C y Status is not Off. Regla Apagar AC: Temperature < 25 °C.',
 'Enfría los ambientes cuando sube la temperatura, sin que nadie tenga que encenderlo.']},
fan:{cat:'Actuadores',title:'Ventilador · Fan',pages:[
 'Ventilador (Fan): actuador, alternativa de menor consumo al aire acondicionado. Con Temperature >= 25 °C y el termostato no Off, queda en High; con Temperature < 25 °C se apaga.']},
furnace:{cat:'Actuadores',title:'Calefactor · Furnace',pages:[
 'Calefactor (Furnace): actuador. Se enciende con Temperature <= 18 °C y el termostato no Off, y se apaga con Temperature > 18 °C. Es útil en climas fríos.']},
lamp:{cat:'Actuadores',title:'Lámpara · Light',pages:[
 'Lámpara (Light): actuador con estados Off, Dim y On. En el Ejercicio 3 se enciende y se apaga desde el panel IoT del teléfono, de forma inalámbrica.',
 'Sirve para no dejar luces encendidas y reducir el consumo de energía. Pruébala desde tu Control IoT.']},
door:{cat:'Actuadores',title:'PuertaInteligente · Door',pages:[
 'PuertaInteligente (Door): puerta con seguro (Lock/Unlock) controlable a distancia. La regla Emergencia dice: DetectorHumo Level > 0.05 → PuertaInteligente Lock a Unlock.',
 'El umbral 0.05 queda por encima del humo residual (cerca de 0,0000004) y muy por debajo de un humo real (smoke_test = 60). Con Level > 0 la regla siempre se cumplía y la puerta no podía volver a bloquearse.',
 'El bloqueo se hace de forma manual desde el administrador IoT: en una emergencia real, una puerta que se vuelve a cerrar sola puede dificultar la evacuación.']},
window:{cat:'Actuadores',title:'Ventana · Window',pages:['Ventana (Window): actuador. Permite ventilar de forma remota y controla un punto de entrada de la vivienda. Se maneja desde el Control IoT.']},
car:{cat:'Garaje',title:'Old Car · IoT3',pages:[
 'Old Car (Carro Viejo): aparece en el plano como IoT3 y es parte de los dispositivos IoT del garaje. Representa el vehículo que llega a casa.',
 'Cuando el vehículo se acerca, el Motion Sensor lo detecta, la placa SBC recibe la señal en D0 y abre el garaje por D1. Aquí puedes encender y apagar su motor: encendido libera humo al entorno, el DetectorHumo lo mide y la regla Emergencia desbloquea la puerta.']},
garage:{cat:'Actuadores',title:'Garaje · Garage Door',pages:[
 'Garaje (Garage Door): actuador que automatiza el acceso de vehículos. No lo controla una regla del servidor sino la placa SBC, por el pin D1.']},
sbc:{cat:'Placa SBC',title:'SBC0 · control local con Python',pages:[
 'SBC0 (SBC-PT): una placa programable, como una Raspberry Pi. La conectamos con dos IoT Custom Cable: el pin D0 recibe la señal del sensor de movimiento y el pin D1 envía la orden a la puerta del garaje.',
 'Su programa en Python configura D0 como entrada y D1 como salida y, cada 200 milisegundos, revisa el sensor. Si detecta movimiento abre el garaje y espera 4 segundos; si no hay movimiento, lo cierra.',
 'La ventaja frente a una regla del servidor: la decisión se toma de inmediato, por cable, y sigue funcionando aunque fallen el servidor o el WiFi. Mira el programa en la pestaña SBC.']},
};
INFO.pc.pages.push('Es además nuestro equipo auxiliar: si los tres usuarios no pueden conectarse por WiFi, desde esta PC (cableada al router) se entra igual al Control IoT, ver los dispositivos y controlarlos. Acércate y examínala.');
INFO.iotserver.pages.push('Desde su consola local también puedes abrir las reglas (Conditions) sin conectarte por WiFi.');
INFO.router.pages.push('Examínalo para abrir su configuración: SSID, tipo de seguridad (WPA2-Enterprise) y cifrado (AES).');
const DECO={desk:'Escritorio del estudio, tomado del plano. Sobre él están la PC-Casa y la placa SBC.',rack:'Rack del estudio, donde van los servidores. El Servidor-IoT y el Servidor-RADIUS están dentro.',stove:'La cocina del plano. No es un dispositivo IoT.',fridge:'REFRIG. del plano de la cocina. No es un dispositivo IoT.',shelf:'El sofá de la sala, frente a la TV. Es el único sofá del plano base.',tvtable:'La TV de la sala, tomada del plano. No está conectada al servidor IoT.',sideboard:'Mueble donde está el Router-Casa, el centro de la red.',sidetable:'Mesita de la sala. Sobre ella está la lámpara inteligente.',nightstand1:'Mesita de noche del Dormitorio 1. Sobre ella está la Tablet-Casa.',nightstand2:'Mesita de noche del Dormitorio 2.',nightstand3:'Segunda mesita de noche del Dormitorio 1. Sobre ella está el teléfono.',desk1:'Escritorio del Dormitorio 2. Sobre él está la Laptop-Casa.',bed1:'La cama del Dormitorio 1.',bed2:'La cama del Dormitorio 2.',wardrobe1:'ARM. del plano: armario del Dormitorio 1.',wardrobe2:'ARM. del plano: armario del Dormitorio 2.'};

const MIS=[
 {id:'wifi',t:'Conéctate con tu usuario',d:'Abre el Control IoT (C) e inicia sesión en CasaInteligente con un usuario del servidor RADIUS.'},
 {id:'fire',t:'Ejercicio 1 · Protocolo de emergencia',d:'Provoca humo con el Simulador de eventos enciende el motor del Old Car o pon smoke_test = 60 en el detector del techo y mira cómo la puerta pasa de Lock a Unlock.'},
 {id:'clima',t:'Ejercicio 2 · Climatización',d:'Usa el termostato o el Simulador de eventos: con 28 °C se activan aire y ventilador; con 15 °C, el calefactor.'},
 {id:'luz',t:'Ejercicio 3 · Iluminación',d:'Desde el Control IoT enciende y luego apaga la lámpara, de forma inalámbrica.'},
 {id:'garage',t:'Garaje con placa SBC',d:'Acércate al sensor de movimiento (o usa el Simulador) y observa cómo la placa abre la puerta del garaje y luego la cierra.'}
];
const OBJS=[
 ['IP estática y DHCP',()=>NOTES.router&&NOTES.iotserver],
 ['AAA con RADIUS',()=>NOTES.radius],
 ['WPA2-Enterprise',()=>MD.wifi],
 ['IoT en Remote Server',()=>NOTES.iotserver&&NOTES.ap],
 ['Reglas condicionales',()=>MD.fire||MD.clima],
 ['Control remoto',()=>MD.luz]
];
const PY=[
'from gpio import *','from time import *','',
'PIN_SENSOR = 0  # D0: Entrada desde el Motion Detector','PIN_GARAJE = 1  # D1: Salida hacia la Puerta de Garaje','',
'def setup():','    pinMode(PIN_SENSOR, IN)','    pinMode(PIN_GARAJE, OUT)','    print("Sistema de Garaje Automatizado iniciado. Esperando movimiento...")','',
'def loop():','    if digitalRead(PIN_SENSOR) > 0 or analogRead(PIN_SENSOR) > 0:','        print("Movimiento detectado -> Abriendo puerta de garaje...")','        digitalWrite(PIN_GARAJE, HIGH)   # Orden digital estandar','        customWrite(PIN_GARAJE, 1)       # Orden directa para puertas en PT','        delay(4000)','    else:','        digitalWrite(PIN_GARAJE, LOW)','        customWrite(PIN_GARAJE, 0)','','    delay(200)','',
'if __name__ == "__main__":','    setup()','    while True:','        loop()'];
const JS_THERMO=['function mouseEvent (pressed, x, y, firstPress) {','    if (firstPress) {','        if (temperature == 20) {','            temperature = 28;','        } else if (temperature == 28) {','            temperature = 15;','        } else {','            temperature = 20;','        }','        measurementSystemChangeEvent();','        sendReport();','    }','}'];

/* ============ ESTADO ============ */
const S={wired:null,camOn:true,carOn:false,temp:20,thermoStatus:'Auto',ac:false,fan:'Off',furnace:false,lamp:'Off',windowOpen:false,door:'Lock',
  level:0,smokeTest:0,hadSmoke:false,lastRep:0,
  garage:{open:false,prog:0,wasOpen:false},motion:false,motionPulse:0,
  wifi:{user:null,ip:null},thr:0.05,netView:false,evac:false};
ST=S;
const P={x:28.5*T,y:23.6*T,dir:'up',moving:false,t:0};
let NOTES={},MD={},FLAG={lampOn:false,coolDone:false,heatDone:false,knowsUsers:false,seen:false};
const KEY='casa-rpg-v1';
function load(){try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j){NOTES=j.notes||{};MD=j.mis||{};FLAG.knowsUsers=!!j.knows;FLAG.seen=!!j.seen;}}catch(e){}}
function save(){try{localStorage.setItem(KEY,JSON.stringify({notes:NOTES,mis:MD,knows:FLAG.knowsUsers,seen:FLAG.seen}));}catch(e){}}
load();

/* ============ REGLAS DEL SERVIDOR IoT (las 7 del informe) ============ */
const RULES=[
 {id:'emer',name:'Emergencia',sensor:'smoke',actor:'door',cond:()=>`DetectorHumo Level > ${S.thr}`,act:'PuertaInteligente: Lock → Unlock',test:()=>S.level>S.thr,would:()=>S.door==='Lock',doit:()=>{S.door='Unlock';}},
 {id:'acon',name:'Encender AC',sensor:'thermo',actor:'ac',cond:()=>'Temperature >= 25.0 °C y Status is not Off',act:'AireAcond On = true',test:()=>S.temp>=25&&S.thermoStatus!=='Off',would:()=>!S.ac,doit:()=>{S.ac=true;}},
 {id:'fanon',name:'Encender Ventilador',sensor:'thermo',actor:'fan',cond:()=>'Temperature >= 25.0 °C y Status is not Off',act:'Ventilador Status = High',test:()=>S.temp>=25&&S.thermoStatus!=='Off',would:()=>S.fan!=='High',doit:()=>{S.fan='High';}},
 {id:'heaton',name:'Encender Calefactor',sensor:'thermo',actor:'furnace',cond:()=>'Temperature <= 18.0 °C y Status is not Off',act:'Calefactor On = true',test:()=>S.temp<=18&&S.thermoStatus!=='Off',would:()=>!S.furnace,doit:()=>{S.furnace=true;}},
 {id:'acoff',name:'Apagar AC',sensor:'thermo',actor:'ac',cond:()=>'Temperature < 25.0 °C',act:'AireAcond On = false',test:()=>S.temp<25,would:()=>S.ac,doit:()=>{S.ac=false;}},
 {id:'fanoff',name:'Apagar Ventilador',sensor:'thermo',actor:'fan',cond:()=>'Temperature < 25.0 °C',act:'Ventilador Status = Off',test:()=>S.temp<25,would:()=>S.fan!=='Off',doit:()=>{S.fan='Off';}},
 {id:'heatoff',name:'Apagar Calefactor',sensor:'thermo',actor:'furnace',cond:()=>'Temperature > 18.0 °C',act:'Calefactor On = false',test:()=>S.temp>18,would:()=>S.furnace,doit:()=>{S.furnace=false;}}
];
RULES.forEach(r=>{r.enabled=true;r.pending=false;r.last=0;});

/* ============ MOTOR ============ */
const TM=[];const later=(s,fn)=>TM.push({t:s,fn});
const LOG=[];
const hms=()=>new Date().toLocaleTimeString('es-BO',{hour12:false});
function logLine(msg){LOG.unshift({t:hms(),msg});if(LOG.length>80)LOG.pop();if(PANE==='iot'&&IOTTAB==='log')renderIot();}
const pulses=[];
const ctr=id=>id==='player'?[P.x,P.y-8]:[BY[id].cx,BY[id].cy];
function pulse(ids,col,dur){pulses.push({ids,col:col||'#ffe45e',dur:dur||1.1,t:0});}
function chain(sensor,actor){pulse([sensor,'ap','router','iotserver'],'#ffe45e',0.9);later(0.95,()=>pulse(['iotserver','router','ap',actor],'#7dffb0',0.9));}
function runRules(sensor){
  for(const r of RULES){
    if(r.sensor!==sensor||!r.enabled||r.pending)continue;
    if(!r.test()||!r.would())continue;
    r.pending=true;chain(r.sensor,r.actor);
    logLine(`${BY[r.sensor].name} reporta al servidor. Se cumple la regla «${r.name}».`);
    later(1.9,()=>{r.pending=false;if(r.enabled&&r.test()&&r.would()){r.doit();r.last=Date.now();ruleFired(r);}});
  }
}
function ruleFired(r){
  logLine(`Regla «${r.name}»: ${r.act}`);
  banner('REGLA CUMPLIDA · '+r.name,r.cond()+'  →  '+r.act,3600);
  if(r.id==='emer'){done('fire');if(S.thr===0)later(.2,()=>toast('Con Level > 0 la regla sigue cumplida: la puerta no puede quedar bloqueada.','bad'));}
  if(r.id==='acon'||r.id==='fanon'){FLAG.coolDone=true;}
  if(r.id==='heaton'){FLAG.heatDone=true;}
  if(FLAG.coolDone&&FLAG.heatDone)done('clima');
  refresh();
}
let bannerT=0;
function banner(t,m,ms){sfx('alert');const b=$('#banner');b.innerHTML='<b>'+esc(t)+'</b>'+esc(m);b.hidden=false;bannerT=(ms||3000)/1000;}
function toast(msg,cls){const d=document.createElement('div');d.className='toast '+(cls||'');d.textContent=msg;const w=$('#toasts');w.appendChild(d);while(w.children.length>3)w.firstChild.remove();setTimeout(()=>d.remove(),4800);}
function done(id){if(MD[id])return;MD[id]=true;sfx('item');save();const m=MIS.find(x=>x.id===id);toast('✔ Misión cumplida: '+m.t,'good');refresh();
  if(MIS.every(x=>MD[x.id]))setTimeout(showFinal,1800);}
function learn(id){if(NOTES[id])return;NOTES[id]=true;sfx('note');save();toast('Bitácora actualizada: '+INFO[id].title,'');refresh();}

/* humo */
function levelFmt(v){return v===0?'0':v<0.001?v.toFixed(7):v<1?v.toFixed(4):v.toFixed(0);}
function updateSmoke(dt){
  let target;
  if(S.smokeTest>0)target=S.smokeTest;else if(S.carOn)target=0.18;else target=S.hadSmoke?RESIDUAL:0;
  if(S.carOn||S.smokeTest>0)S.hadSmoke=true;
  const rate=S.smokeTest>0?4:(target>S.level?0.7:1.2);
  S.level+=(target-S.level)*Math.min(1,dt*rate);
  if(Math.abs(target-S.level)<(target>1?0.5:0.0004))S.level=target;
  if(Math.abs(S.level-S.lastRep)>Math.max(0.003,S.lastRep*0.05)||(S.level===target&&S.lastRep!==S.level)){
    S.lastRep=S.level;runRules('smoke');
  }
}
/* sensor de movimiento y SBC */
const SB={steps:[],timer:0,line:-1,out:[],d0:0,d1:0};
const L={main:24,setupc:25,pinin:8,pinout:9,pstart:10,iff:13,pr:14,dh:15,c1:16,d4:17,dl:19,c0:20,d2:22};
function sbcOut(s){SB.out.push(s);if(SB.out.length>7)SB.out.shift();const c=$('#cons');if(c){c.innerHTML=SB.out.map(esc).join('<br>');c.scrollTop=1e5;}}
function setLine(n){SB.line=n;document.querySelectorAll('#pane-sbc .code div').forEach(d=>d.classList.toggle('hi',+d.dataset.n===n));}
function sbcInit(){SB.steps=[{line:L.main,dur:.4},{line:L.setupc,dur:.3},{line:L.pinin,dur:.3},{line:L.pinout,dur:.3},{line:L.pstart,dur:.5,fn:()=>sbcOut('Sistema de Garaje Automatizado iniciado. Esperando movimiento...')}];}
function sbcBuild(){
  const m=S.motion;SB.d0=m?1:0;
  SB.steps=[{line:L.iff,dur:.2}];
  if(m)SB.steps.push({line:L.pr,dur:.2,fn:()=>sbcOut('Movimiento detectado -> Abriendo puerta de garaje...')},{line:L.dh,dur:.2,fn:()=>{SB.d1=1;S.garage.open=true;pulse(['sbc','garage'],'#f5c542',.8);}},{line:L.c1,dur:.2},{line:L.d4,dur:4});
  else SB.steps.push({line:L.dl,dur:.2,fn:()=>{SB.d1=0;S.garage.open=false;}},{line:L.c0,dur:.2});
  SB.steps.push({line:L.d2,dur:.2});
}
function sbcUpdate(dt){
  SB.timer-=dt;if(SB.timer>0)return;
  if(!SB.steps.length)sbcBuild();
  const st=SB.steps.shift();setLine(st.line);if(st.fn)st.fn();SB.timer=st.dur;
}
function updateGarage(dt){
  const G=S.garage;G.prog=clamp(G.prog+(G.open?1:-1)*dt*0.9,0,1);
  if(G.prog>=0.99)G.wasOpen=true;
  if(G.prog<=0.01&&G.wasOpen){G.wasOpen=false;done('garage');}
}
/* termostato (clic) */
function thermoClick(){
  S.temp=S.temp===20?28:S.temp===28?15:20;
  logLine('Termostato: Temperature = '+S.temp.toFixed(1)+' °C (sendReport)');
  pulse(['thermo','ap','router','iotserver'],'#ffe45e',.9);
  later(.9,()=>runRules('thermo'));
  refresh();
}
function simEvent(k){
  if(k==='smoke')setSmokeTest(60);else if(k==='smoke0')setSmokeTest(0);
  else if(k==='motion'){S.motionPulse=3;logLine('Simulador: movimiento en el garaje');}
  else if(/^t\d+$/.test(k)){S.temp=+k.slice(1);logLine('Termostato: Temperature = '+S.temp.toFixed(1)+' °C (sendReport)');pulse(['thermo','ap','router','iotserver'],'#ffe45e',.9);later(.9,()=>runRules('thermo'));refresh();}
}
function carToggle(){S.carOn=!S.carOn;logLine('Old Car (IoT3): motor '+(S.carOn?'encendido':'apagado'));refresh();}
function setSmokeTest(v){S.smokeTest=v;logLine('DetectorHumo: smoke_test = '+v);refresh();}

/* ---- partículas ---- */
const parts=[];
function spawn(x,y,vx,vy,life,col,s){parts.push({x,y,vx,vy,l:life,m:life,c:col,s:s||2});}
function updateParts(dt){
  if(S.carOn&&Math.random()<dt*24)spawn(6*T+16+Math.random()*10,16*T-2,(Math.random()-.5)*12,-14-Math.random()*10,2.4,'62,62,68',3);
  if(S.carOn&&Math.random()<dt*10)spawn(6*T+14+Math.random()*14,16*T-6,(Math.random()-.5)*16,-8-Math.random()*8,3,'150,150,160',4);
  if(S.level>0.05&&Math.random()<dt*10)spawn(20*T+4+Math.random()*8,13*T+2,(Math.random()-.5)*6,-8,1.8,'200,200,210',2);
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.l<=0)parts.splice(i,1);}
}
/* ============ INTERFAZ ============ */
const el=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e;};
let PANE='mis',IOTTAB='dev',STARTED=false,OV=false,DLG=null,RESET_ARM=0,MENU=false;

/* ---- etiquetas del plano (DOM, nítidas) ---- */
const LBL=[],CAM={x:0,y:0};
function buildLabels(){
  [['ESTUDIO',8,5],['COCINA',20,6.5],['GARAJE',8,14],['SALA',21,18],['DORMITORIO 1',48,8.6],['DORMITORIO 2',48,21.6],['ENTRADA',32.5,23.2],['REFRIG.',29,4.6],['ARM.',53,7.6],['ARM.',53,20.6],['TV',40,18.6],['SOFÁ',20,23.6]].forEach(a=>LBL.push({t:a[0],x:a[1]*T,y:a[2]*T,c:'room'}));
  OBJ.filter(o=>o.kind==='dev').forEach(o=>LBL.push({t:o.name,x:o.cx,y:Math.max(o.cy-o.h*T/2-8,10),c:'dev'}));
}
function camUpdate(){CAM.x=clamp(Math.round(P.x-160),0,W*T-320);CAM.y=clamp(Math.round(P.y-8-120),0,H*T-240);}
function drawLabels(){
  ctx.font='6px "Press Start 2P",monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const l of LBL){
    if(l.c==='dev'&&!S.netView)continue;
    const x=Math.round(l.x-CAM.x),y=Math.round(l.y-CAM.y);if(x<-70||x>390||y<-10||y>250)continue;
    if(l.c==='dev'){const w=ctx.measureText(l.t).width+6;ctx.fillStyle='rgba(11,18,32,.85)';ctx.fillRect(x-w/2,y-5,w,10);ctx.fillStyle='#d8f3ff';}
    else ctx.fillStyle='rgba(255,255,255,.55)';
    ctx.fillText(l.t,x,y);
  }
}

/* ---- diálogo con efecto de escritura ---- */
function say(who,pages,opts){DLG={who,pages:[].concat(pages),i:0,n:0,fin:false,opts:opts||null,tx:null};showPage();}
function showPage(){const d=$('#dialog');d.hidden=false;d.textContent='';const w=el('div','who');w.textContent=DLG.who;const tx=el('div','txt');d.append(w,tx);DLG.tx=tx;DLG.n=0;DLG.fin=false;}
function tickDlg(dt){
  if(!DLG||DLG.fin)return;
  const full=DLG.pages[DLG.i];DLG.n+=dt*70;
  if(DLG.n>=full.length){DLG.n=full.length;DLG.tx.textContent=full;finishPage();return;}
  DLG.tx.textContent=full.slice(0,Math.floor(DLG.n));
}
function finishPage(){
  DLG.fin=true;const d=$('#dialog');const last=DLG.i===DLG.pages.length-1;
  if(last&&DLG.opts){const o=el('div','opts');DLG.opts.forEach((op,k)=>{const b=el('button');b.textContent=(k+1)+'. '+op.label;b.dataset.opt=k;o.append(b);});d.append(o);}
  else{const m=el('span','more');m.textContent='▼ E';d.append(m);}
}
function closeDlg(){DLG=null;const d=$('#dialog');d.hidden=true;d.textContent='';}
function advance(){
  if(!DLG)return;
  if(!DLG.fin){DLG.n=1e9;tickDlg(0);return;}
  if(DLG.i<DLG.pages.length-1){DLG.i++;sfx('cursor');showPage();}
  else if(!DLG.opts){sfx('cancel');closeDlg();}
}
function choose(k){if(!DLG||!DLG.fin||!DLG.opts)return;const op=DLG.opts[k];if(!op)return;sfx('ok');closeDlg();if(op.fn)op.fn();}

/* ---- interacción con objetos ---- */
function nearObj(){
  const px=P.x,py=P.y-5;let best=null,bd=14;
  for(const o of OBJ){
    const dx=Math.max(o.x*T-px,0,px-(o.x+o.w)*T),dy=Math.max(o.y*T-py,0,py-(o.y+o.h)*T);
    const d=Math.hypot(dx,dy)+(o.kind==='deco'?3:0);
    if(d<bd){bd=d;best=o;}
  }
  if(best&&best.kind==='deco'){   // un mueble que contiene equipos (rack, mueble del router, escritorio...): elige el equipo más cercano
    const b=best,inn=OBJ.filter(o=>o.kind==='dev'&&o.x>=b.x&&o.y>=b.y&&o.x+o.w<=b.x+b.w&&o.y+o.h<=b.y+b.h);
    if(inn.length)best=inn.reduce((a,c)=>Math.hypot(c.cx-px,c.cy-py)<Math.hypot(a.cx-px,a.cy-py)?c:a);
  }
  return best;
}
const EXIT={label:'Salir'};
/* Control manual al acercarte a un equipo (sin pasar por la red) */
function localAct(label,fn){logLine('Control manual en el equipo → '+label);sfx('cursor');fn();refresh();}
const MANUAL={
 lamp:()=>[S.lamp==='Off'?'Encender la lámpara':'Apagar la lámpara',()=>{const v=S.lamp==='Off'?'On':'Off';S.lamp=v;if(v!=='Off')FLAG.lampOn=true;else if(FLAG.lampOn)done('luz');}],
 ac:()=>[S.ac?'Apagar el aire acondicionado':'Encender el aire acondicionado',()=>{S.ac=!S.ac;}],
 fan:()=>[S.fan==='Off'?'Encender el ventilador (Low)':S.fan==='Low'?'Subir el ventilador a High':'Apagar el ventilador',()=>{S.fan=S.fan==='Off'?'Low':S.fan==='Low'?'High':'Off';}],
 furnace:()=>[S.furnace?'Apagar el calefactor':'Encender el calefactor',()=>{S.furnace=!S.furnace;}],
 thermo:()=>[S.thermoStatus==='Off'?'Encender el termostato (Auto)':'Apagar el termostato',()=>{S.thermoStatus=S.thermoStatus==='Off'?'Auto':'Off';runRules('thermo');}],
 door:()=>[S.door==='Lock'?'Desbloquear la puerta (Unlock)':'Bloquear la puerta (Lock)',()=>{S.door=S.door==='Lock'?'Unlock':'Lock';if(S.door==='Lock'){logLine('La puerta se bloqueó de forma manual.');runRules('smoke');}}],
 window:()=>[S.windowOpen?'Cerrar la ventana':'Abrir la ventana',()=>{S.windowOpen=!S.windowOpen;}],
 cam:()=>[S.camOn?'Apagar la cámara':'Encender la cámara',()=>{S.camOn=!S.camOn;}]
};
function wiredOpen(id,name,ip,tab){
  S.wired={id,name,ip};IOTTAB=tab;sfx('ok');
  logLine('Sesión del Control IoT iniciada desde '+name+' (sin pasar por el WiFi).');openTab('iot');refresh();
}
function showUsers(){
  FLAG.knowsUsers=true;save();learn('radius');
  const rows=Object.entries(USERS).map(([u,pw])=>`<div class="row"><span><b>${esc(u)}</b></span><span>${esc(pw)}</span></div>`).join('');
  overlay(`<h2>Servidor-RADIUS · usuarios (AAA)</h2><p>Estos usuarios y contraseñas son los únicos que el router acepta por WiFi:</p><div class="card-iot"><header><span>Usuario</span><span>Contraseña</span></header>${rows}</div>
  <p class="muted">El router (cliente RADIUS 192.168.10.1) se autentica con la clave compartida <b>Casa2026</b> en el puerto 1645.</p><div class="row"><button class="btn pri" data-ov="close">CERRAR</button></div>`);
}
function showRouterCfg(){
  const row=(l,r)=>`<div class="row"><span>${l}</span><span>${r}</span></div>`;
  overlay(`<h2>Router-Casa · Linksys WRT300N</h2><div class="row"><button class="btn pri" data-ov="close">CERRAR</button></div>
  <div class="card-iot"><header><span>Wireless · Basic</span><span>2.4 GHz</span></header>${row('SSID (nombre)','<b>CasaInteligente</b>')}${row('SSID Broadcast','Enabled')}</div>
  <div class="card-iot"><header><span>Wireless Security</span><span></span></header>${row('Security Mode','<b>WPA2-Enterprise</b>')}${row('Encryption','AES')}${row('RADIUS Server','192.168.10.10 : 1645')}${row('Shared Secret','<span data-v="0">••••••••</span> <button class="btn" onclick="const e=this.previousElementSibling;e.dataset.v=e.dataset.v===\'1\'?\'0\':\'1\';e.textContent=e.dataset.v===\'1\'?\'Casa2026\':\'••••••••\';this.textContent=e.dataset.v===\'1\'?\'Ocultar\':\'Mostrar\'">Mostrar</button>')}</div>
  <div class="card-iot"><header><span>Setup</span><span>LAN</span></header>${row('Router IP','192.168.10.1 / 24')}${row('DHCP','desde 192.168.10.100')}</div>
  <p class="muted">WPA2-Enterprise no usa una contraseña WiFi única: cada persona entra con su usuario del RADIUS. Aquí la clave es la que comparten el router y el RADIUS.</p>
  `);
  learn('router');
}
function actionsFor(id){
  const base=actionsFor0(id),mm=MANUAL[id];if(!mm)return base;
  const[l,f]=mm();return[{label:l,fn:()=>localAct(l,f)},...(base||[]).filter(x=>x!==EXIT),EXIT];
}
function actionsFor0(id){
  switch(id){
    case 'thermo':return [{label:'Hacer clic (cambia la temperatura)',fn:thermoClick},{label:'Ver código main.js',fn:()=>showCode('Termostato · main.js (JavaScript)',JS_THERMO)},EXIT];
    case 'smoke':return [{label:S.smokeTest?'Quitar smoke_test (volver a 0)':'Poner smoke_test = 60',fn:()=>setSmokeTest(S.smokeTest?0:60)},EXIT];
    case 'car':return [{label:S.carOn?'Apagar el motor':'Encender el motor',fn:carToggle},EXIT];
    case 'motion':return [{label:'Pasar la mano por el sensor',fn:()=>{S.motionPulse=3;}},EXIT];
    case 'pc':return [{label:'Entrar al Control IoT desde esta PC (cableada)',fn:()=>wiredOpen('pc','PC-Casa (cable)','por cable · Ethernet 3 del router','dev')},EXIT];
    case 'iotserver':return [{label:'Abrir sus reglas (Conditions) en la consola',fn:()=>wiredOpen('iotserver','Servidor-IoT (consola)','consola local · 192.168.10.11','cond')},EXIT];
    case 'radius':return [{label:'Ver los usuarios del servidor (AAA)',fn:showUsers},EXIT];
    case 'router':return [{label:'Abrir la configuración del router',fn:showRouterCfg},EXIT];
    case 'sbc':return [{label:'Ver el programa Python',fn:()=>openTab('sbc')},EXIT];
    case 'lamp':case 'phone':case 'tablet':case 'laptop':return [{label:'Abrir mi Control IoT',fn:()=>openTab('iot')},EXIT];
    default:return null;
  }
}
function talk(o){
  sfx('ok');const id=o.id;
  if(o.kind==='deco'){say('Tú',DECO[id]);return;}
  const info=INFO[id],first=!NOTES[id];
  learn(id);
  if(id==='radius'){FLAG.knowsUsers=true;save();}
  let pages=info.pages.slice();
  if(id==='door')pages.push('Estado ahora: '+S.door+(S.door==='Lock'?' (bloqueada).':' (desbloqueada, la evacuación queda libre).'));
  const opts=actionsFor(id);
  if(!first&&opts)say('Tú',[info.title+': ya lo revisaste. ¿Qué hacemos?'],opts.concat([{label:'Leer de nuevo',fn:()=>say('Tú',pages,opts)}]));
  else say('Tú',pages,opts);
}
function onAct(){if(!STARTED||OV||MENU)return;if(DLG){advance();return;}const o=nearObj();if(o)talk(o);}

/* ---- paneles ---- */
function openTab(n){
  sfx('cursor');setMenu(true,1);PANE=n;
  document.querySelectorAll('#tabs .tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===n)));
  ['mis','iot','sbc','log'].forEach(k=>{$('#pane-'+k).hidden=k!==n;});
  refresh();
}
function refresh(){
  ({mis:renderMis,iot:renderIot,sbc:renderSbc,log:renderLog})[PANE]();
  updateChips(true);
}
function renderMis(){
  const n=Object.keys(NOTES).length,tot=Object.keys(INFO).length,pct=Math.round(n/tot*100);
  $('#pane-mis').innerHTML=`<h2>Tus misiones</h2><ul class="mis">${MIS.map(m=>`<li class="${MD[m.id]?'done':''}"><span class="ck">${MD[m.id]?'✓':''}</span><div><b>${esc(m.t)}</b><small>${esc(m.d)}</small></div></li>`).join('')}</ul>
  <h2>Objetivos del proyecto</h2><div class="obj">${OBJS.map(o=>`<span class="${o[1]()?'on':''}">${o[1]()?'✓ ':''}${esc(o[0])}</span>`).join('')}</div>
  <h2>Bitácora ${n}/${tot}</h2><div class="bar"><i style="width:${pct}%"></i></div>
  <h2>Simulador de eventos</h2><p class="muted">Provoca los eventos del informe y mira cómo reaccionan los aparatos por las reglas del servidor.</p>
  <div class="sim">${[['smoke','Humo (smoke_test = 60)'],['smoke0','Quitar humo'],['t28','Temperatura 28 °C'],['t20','Temperatura 20 °C'],['t15','Temperatura 15 °C'],['motion','Movimiento en el garaje']].map(a=>`<button class="btn" data-sim="${a[0]}">${a[1]}</button>`).join('')}</div>
  <p class="muted">Examina cada equipo con <span class="key">E</span>: tu personaje cuenta cómo se construyó. Tu progreso se guarda solo en este navegador, así que nadie más ve ni cambia tu casa.</p>`;
}
const seg=(act,cur,opts)=>`<span class="seg">${opts.map(o=>`<button data-act="${act}:${o}" aria-pressed="${cur===o}">${o}</button>`).join('')}</span>`;
function renderIot(){
  const p=$('#pane-iot');
  if(!S.wifi.user&&!S.wired){
    p.innerHTML=`<h2>Teléfono-Casa · WiFi</h2>
    <p>Red: <b>CasaInteligente</b> (WPA2-Enterprise, AES). Para entrar necesitas el usuario y la contraseña que existen en el servidor RADIUS.</p>
    <div class="field"><label for="u">Usuario</label><input id="u" autocomplete="off" autocapitalize="none" spellcheck="false"></div>
    <div class="field"><label for="pw">Contraseña</label><input id="pw" type="password" autocomplete="off"></div>
    <button class="btn pri" id="go">CONECTAR</button>
    <p class="muted" style="margin-top:10px">${FLAG.knowsUsers?'Revisa tu bitácora: el Servidor-RADIUS te dio los usuarios.':'Pista: los usuarios se crean en el Servidor-RADIUS, en el estudio.'}</p>
    <ul class="steps" id="steps"></ul>`;
    return;
  }
  const sub=`<div class="who-line"><span>Conectado como <b>${esc(S.wifi.user||S.wired.name)}</b> · ${S.wifi.user?'IP '+esc(S.wifi.ip):esc(S.wired.ip)}</span><button class="btn" data-act="logout:x">Salir</button></div>
  <div class="sub-tabs">${[['dev','Devices'],['cond','Conditions'],['log','Registro']].map(a=>`<button data-act="sub:${a[0]}" aria-pressed="${IOTTAB===a[0]}">${a[1]}</button>`).join('')}</div>`;
  let body='';
  if(IOTTAB==='dev'){
    const card=(n,ty,rows)=>`<div class="card-iot"><header><span>${n}</span><span>${ty}</span></header>${rows}</div>`;
    const row=(l,r)=>`<div class="row"><span>${l}</span><span>${r}</span></div>`;
    body=card('Lámpara','Light',row('Status',seg('lamp',S.lamp,['Off','Dim','On'])))
     +card('AireAcond','AC',row('On',seg('ac',S.ac?'On':'Off',['Off','On'])))
     +card('Ventilador','Ceiling Fan',row('Status',seg('fan',S.fan,['Off','Low','High'])))
     +card('Termostato','Thermostat',row('Status',seg('therm',S.thermoStatus,['Off','Cooling','Heating','Auto']))+row('Temperature','<b id="lv-temp"></b>'))
     +card('Calefactor','Furnace',row('On',seg('furn',S.furnace?'On':'Off',['Off','On'])))
     +card('DetectorHumo','Smoke Detector',row('Alarm','<span class="led" id="lv-alarm"></span>')+row('Level','<b id="lv-level"></b>'))
     +card('PuertaInteligente','Door',row('Lock',seg('door',S.door,['Lock','Unlock'])))
     +card('Ventana','Window',row('Open',seg('win',S.windowOpen?'Open':'Closed',['Closed','Open'])))
     +card('Cámara','Webcam',row('Estado',seg('cam',S.camOn?'On':'Off',['Off','On'])))
     +card('Garaje','Garage Door',row('Open','<span class="led" id="lv-garage"></span>')+row('<small class="muted">Lo controla la placa SBC, no el servidor.</small>',''));
  }else if(IOTTAB==='cond'){
    body=`<p class="muted">Reglas del servidor IoT (las 7 del informe). Puedes activarlas o desactivarlas.</p><table class="rules"><tr><th>On</th><th>Regla</th><th>Si… entonces…</th></tr>${RULES.map(r=>`<tr class="${Date.now()-r.last<4000?'fired':''}"><td><button class="btn" style="min-height:26px;padding:0 6px" data-act="rule:${r.id}">${r.enabled?'Sí':'No'}</button></td><td>${esc(r.name)}</td><td>${esc(r.cond())}<br>→ ${esc(r.act)}${r.id==='emer'?`<br><label for="thr">Umbral: </label><select id="thr" data-chg="thr" style="font:inherit"><option value="0.05"${S.thr===0.05?' selected':''}>0.05</option><option value="0"${S.thr===0?' selected':''}>0 (original)</option></select>`:''}</td></tr>`).join('')}</table>
    <p class="muted" style="margin-top:8px">Prueba el umbral 0: el humo residual (0,0000004) mantiene la regla cumplida y la puerta no puede volver a bloquearse.</p>`;
  }else{
    body=`<div class="logbox">${LOG.length?LOG.map(l=>`<div><span class="t">[${l.t}]</span> ${esc(l.msg)}</div>`).join(''):'<div class="t">Sin eventos todavía.</div>'}</div>`;
  }
  p.innerHTML=sub+body;
}
function renderSbc(){
  const code=PY.map((ln,i)=>{const k=ln.indexOf('#');const t=k>=0?esc(ln.slice(0,k))+'<span class="cm">'+esc(ln.slice(k))+'</span>':esc(ln);return `<div data-n="${i+1}"><span class="n">${i+1}</span>${t||' '}</div>`;}).join('');
  $('#pane-sbc').innerHTML=`<h2>SBC0 · programa en Python</h2><p class="muted">Corre en la placa. La línea resaltada es la que se ejecuta ahora.</p>
  <div class="pins"><span>D0 sensor: <b id="pin0">0</b></span><span>D1 puerta: <b id="pin1">0</b></span></div>
  <div class="code">${code}</div><h2>Consola</h2><div class="cons" id="cons">${SB.out.map(esc).join('<br>')}</div>`;
  setLine(SB.line);
}
function renderLog(){
  const cats=[...new Set(Object.values(INFO).map(i=>i.cat))];
  const n=Object.keys(NOTES).length,tot=Object.keys(INFO).length;
  let h=`<h2>Bitácora ${n}/${tot}</h2><div class="bar"><i style="width:${Math.round(n/tot*100)}%"></i></div>`;
  cats.forEach(c=>{
    h+=`<div class="cat">${esc(c.toUpperCase())}</div>`;
    Object.entries(INFO).filter(([,v])=>v.cat===c).forEach(([id,v])=>{
      if(!NOTES[id]){h+=`<div class="note lock"><button disabled><span>???</span><span>sin descubrir</span></button></div>`;return;}
      const open=NOTEOPEN[id];
      h+=`<div class="note"><button data-note="${id}" aria-expanded="${!!open}"><span>${esc(v.title)}</span><span>${open?'−':'+'}</span></button>${open?`<div class="body">${v.pages.map(esc).join('<br><br>')}</div>`:''}</div>`;
    });
  });
  $('#pane-log').innerHTML=h;
}
const NOTEOPEN={};

/* ---- chips de estado ---- */
let chipsHTML='';
function updateChips(force){
  const w=S.wifi.user?`<i>${esc(S.wifi.user)} · ${esc(S.wifi.ip)}</i>`:S.wired?`<i>${esc(S.wired.name)}</i>`:'<i>sin conexión</i>';
  const html=`<span class="chip ${S.wifi.user?'ok':'warn'}"><b>WIFI</b>${w}</span>
  <span class="chip ${S.temp>=25?'bad':S.temp<=18?'warn':'ok'}"><b>TEMP</b><i>${S.temp} °C</i></span>
  <span class="chip ${S.level>S.thr?'bad':'ok'}"><b>HUMO</b><i>${levelFmt(S.level)}</i></span>
  <span class="chip ${S.door==='Unlock'?'ok':'warn'}"><b>PUERTA</b><i>${S.door}</i></span>
  <span class="chip ${S.garage.open?'ok':''}"><b>GARAJE</b><i>${S.garage.open?'abierto':'cerrado'}</i></span>`;
  if(force||html!==chipsHTML){chipsHTML=html;$('#chips').innerHTML=html;}
}
function liveUpdate(){
  const t=$('#lv-temp');if(t)t.textContent=S.temp.toFixed(1)+' °C';
  const l=$('#lv-level');if(l)l.textContent=levelFmt(S.level);
  const a=$('#lv-alarm');if(a)a.className='led'+(S.level>40?' red':'');
  const gg=$('#lv-garage');if(gg)gg.className='led'+(S.garage.open?' on':'');
  const p0=$('#pin0');if(p0)p0.textContent=SB.d0;const p1=$('#pin1');if(p1)p1.textContent=SB.d1;
}

/* ---- Control IoT: inicio de sesión WPA2-Enterprise y acciones ---- */
let authBusy=false;
function connect(user,pass){
  if(authBusy)return;authBusy=true;
  const ul=$('#steps');ul.textContent='';
  const ok=Object.prototype.hasOwnProperty.call(USERS,user)&&USERS[user]===pass;
  const step=(txt,cls)=>{const li=el('li',cls||'');li.textContent=txt;ul.append(li);};
  const ip='192.168.10.'+(100+Math.floor(Math.random()*20));
  step('1) Teléfono → Router: envía usuario y contraseña (802.11, WPA2-Enterprise).');pulse(['player','router'],'#8de3ff',.7);
  later(.8,()=>{step('2) Router → Servidor-RADIUS: reenvía las credenciales (UDP 1645, clave Casa2026).');pulse(['router','radius'],'#ffe45e',.7);});
  later(1.6,()=>{
    pulse(['radius','router'],ok?'#7dffb0':'#ff7b7b',.7);
    step(ok?'3) Servidor-RADIUS → Router: Access-Accept ✓':'3) Servidor-RADIUS → Router: Access-Reject ✗ (usuario o contraseña incorrectos)',ok?'ok':'err');
  });
  later(2.4,()=>{
    authBusy=false;
    if(ok){step('4) Router: concede el acceso y el DHCP asigna '+ip,'ok');
      later(.9,()=>{S.wifi={user,ip};logLine(`Teléfono-Casa conectado a CasaInteligente como «${user}» (${ip}).`);toast('Conectado a CasaInteligente como '+user,'good');done('wifi');IOTTAB='dev';refresh();});}
    else{step('4) El router no concede acceso: sin IP, sin red. Revisa el usuario y la contraseña.','err');logLine(`Acceso rechazado para «${user}».`);sfx('buzz');}
  });
}
function manual(label,actor,fn){
  const src=S.wifi.user?'player':(S.wired&&S.wired.id)||'player';
  pulse(src==='iotserver'?['iotserver','router','ap',actor]:[src,'router','iotserver','router','ap',actor],'#8de3ff',1.6);
  logLine(`Control IoT (${S.wifi.user||(S.wired&&S.wired.name)}) → ${label}`);
  later(1.6,()=>{fn();refresh();});
}
function onIotAction(act,val){
  sfx('cursor');
  switch(act){
    case 'logout':S.wifi={user:null,ip:null};S.wired=null;logLine('Sesión cerrada en el Control IoT.');refresh();break;
    case 'sub':IOTTAB=val;refresh();break;
    case 'rule':{const r=RULES.find(x=>x.id===val);r.enabled=!r.enabled;logLine(`Regla «${r.name}» ${r.enabled?'activada':'desactivada'}.`);if(r.enabled)runRules(r.sensor);refresh();break;}
    case 'lamp':manual('Lámpara Status = '+val,'lamp',()=>{S.lamp=val;if(val!=='Off')FLAG.lampOn=true;else if(FLAG.lampOn)done('luz');});break;
    case 'ac':manual('AireAcond On = '+(val==='On'),'ac',()=>{S.ac=val==='On';});break;
    case 'fan':manual('Ventilador Status = '+val,'fan',()=>{S.fan=val;});break;
    case 'furn':manual('Calefactor On = '+(val==='On'),'furnace',()=>{S.furnace=val==='On';});break;
    case 'therm':manual('Termostato Status = '+val,'thermo',()=>{S.thermoStatus=val;runRules('thermo');});break;
    case 'door':manual('PuertaInteligente Lock = '+val,'door',()=>{S.door=val;if(val==='Lock'){logLine('La puerta se bloqueó de forma manual.');runRules('smoke');}});break;
    case 'cam':manual('Cámara On = '+(val==='On'),'cam',()=>{S.camOn=val==='On';});break;
    case 'win':manual('Ventana Open = '+(val==='Open'),'window',()=>{S.windowOpen=val==='Open';});break;
  }
}

/* ---- ventanas superpuestas ---- */
function overlay(html){const o=$('#overlay');$('#ocard').innerHTML=html;o.hidden=false;OV=true;const b=$('#ocard button');if(b)b.focus();}
function closeOverlay(){$('#overlay').hidden=true;OV=false;}
function showIntro(){
  overlay(`<h2>Casa Inteligente RPG</h2><p>Llegaste a casa con tu Control IoT en la mano. Este plano es el del Proyecto 9: un hogar con WPA2-Enterprise e IoT, armado en Cisco Packet Tracer.</p>
  <ul><li>Camina por el plano y examina cada equipo con <span class="key">E</span>: tu personaje cuenta cómo lo construimos.</li>
  <li>Provoca los eventos del informe: humo, temperatura, luz y movimiento. Con <span class="key">N</span> ves cómo viaja cada mensaje por la red.</li>
  <li>Primero conéctate al WiFi con un usuario. Pista: los usuarios están en el servidor RADIUS.</li>
  <li>Todo corre en tu navegador. Tu progreso es solo tuyo y no afecta a nadie más.</li></ul>
  <div class="row"><button class="btn pri" data-ov="start">EMPEZAR</button></div>`);
}
function startGame(){
  closeOverlay();if(STARTED)return;sfx('start');STARTED=true;FLAG.seen=true;save();
  say('Tú · Estudiante',['Llegué a casa. Con mi Control IoT puedo manejar todo, pero primero debo conectarme al WiFi con mi usuario.','Voy a explorar el plano: cada equipo tiene algo que contar sobre cómo lo armamos.']);
}
function showFinal(){
  overlay(`<h2>¡Proyecto completo!</h2><p>Recorriste lo que hace el Proyecto 9:</p><ul>
  <li><b>Red:</b> router Linksys WRT300N, DHCP desde 192.168.10.100 y servidores con IP estática (.10 y .11).</li>
  <li><b>Seguridad:</b> WPA2-Enterprise con AES; cada persona entra con su usuario, validado por RADIUS (puerto 1645, clave Casa2026).</li>
  <li><b>Automatización:</b> 10 dispositivos IoT en el servidor (Remote Server) con 7 reglas de humo y temperatura.</li>
  <li><b>Control local:</b> la placa SBC con Python abre el garaje por cable, sin depender de la red.</li>
  <li><b>Por mejorar:</b> proteger HomeGateway con WPA2-PSK, bloquear la puerta al terminar la emergencia y validar el sensor del garaje con otra verificación.</li></ul>
  <div class="row"><button class="btn pri" data-ov="close">SEGUIR EXPLORANDO</button></div>`);
}
function showCode(title,lines){
  const code=lines.map((ln,i)=>`<div><span class="n">${i+1}</span>${esc(ln)||' '}</div>`).join('');
  overlay(`<h2>${esc(title)}</h2><div class="code">${code}</div><div class="row"><button class="btn pri" data-ov="close">CERRAR</button></div>`);
}
function toggleNet(){S.netView=!S.netView;$('#stage').classList.toggle('net',S.netView);$('#btnNet').setAttribute('aria-pressed',String(S.netView));}
function setMenu(v,q){if(MENU===v)return;MENU=v;$('#side').classList.toggle('open',v);if(!q)sfx(v?'ok':'cancel');for(const k in keys)keys[k]=false;}
function closeAll(){if(MENU){setMenu(false);return;}if(OV||DLG)sfx('cancel');if(OV){closeOverlay();if(!STARTED)startGame();return;}if(DLG){closeDlg();return;}if(STARTED)setMenu(true);}

/* ---- eventos ---- */
const keys={};
addEventListener('keydown',e=>{
  const ae=document.activeElement,tag=ae?ae.tagName:'';
  if(e.key==='Escape'){closeAll();return;}
  if(/INPUT|SELECT|TEXTAREA/.test(tag))return;
  const k=e.key.toLowerCase();
  if(tag==='BUTTON'&&(k==='enter'||k===' '))return;
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
  keys[k]=true;
  if(OV)return;
  if(DLG&&/^[1-9]$/.test(k)){choose(+k-1);return;}
  if(k==='e'||k==='enter'||k===' ')onAct();
  else if(k==='c')openTab('iot');else if(k==='b')openTab('log');else if(k==='m')openTab('mis');else if(k==='n')toggleNet();
});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
document.querySelectorAll('.pad button').forEach(b=>{
  const k=b.dataset.k.toLowerCase();
  b.addEventListener('pointerdown',ev=>{ev.preventDefault();keys[k]=true;if(k==='e')onAct();});
  ['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,()=>{keys[k]=false;}));
});
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('.tab');if(b){openTab(b.dataset.tab);b.blur();}});
$('#dialog').addEventListener('click',e=>{const b=e.target.closest('button[data-opt]');if(b)choose(+b.dataset.opt);else if(DLG)advance();});
$('#ocard').addEventListener('click',e=>{const b=e.target.closest('[data-ov]');if(!b)return;if(b.dataset.ov==='start')startGame();else closeOverlay();});
$('#pane-iot').addEventListener('click',e=>{
  const go=e.target.closest('#go');if(go){const u=$('#u').value.trim(),pw=$('#pw').value;if(!u||!pw){toast('Escribe usuario y contraseña.','bad');return;}connect(u,pw);return;}
  const b=e.target.closest('[data-act]');if(!b)return;const [a,v]=b.dataset.act.split(':');onIotAction(a,v);
});
$('#pane-iot').addEventListener('change',e=>{if(e.target.dataset.chg==='thr'){S.thr=+e.target.value;logLine('Regla Emergencia: umbral de humo = '+S.thr);runRules('smoke');refresh();}});
$('#pane-iot').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')$('#go').click();});
$('#pane-mis').addEventListener('click',e=>{const b=e.target.closest('[data-sim]');if(b){sfx('cursor');simEvent(b.dataset.sim);b.blur();}});
$('#pane-log').addEventListener('click',e=>{const b=e.target.closest('[data-note]');if(b){NOTEOPEN[b.dataset.note]=!NOTEOPEN[b.dataset.note];renderLog();}});
$('#btnNet').addEventListener('click',()=>{toggleNet();$('#btnNet').blur();});
$('#btnHelp').addEventListener('click',()=>{showIntro();});
$('#btnReset').addEventListener('click',()=>{
  const b=$('#btnReset');
  if(RESET_ARM>Date.now()){try{localStorage.removeItem(KEY);}catch(e){}location.reload();return;}
  RESET_ARM=Date.now()+3500;b.textContent='¿Seguro? Pulsa otra vez';setTimeout(()=>{b.textContent='Reiniciar';},3500);
});

/* ============ BUCLE PRINCIPAL ============ */
function boxBlocked(x,y){
  const pts=[[x-4,y-6],[x+3.9,y-6],[x-4,y-0.1],[x+3.9,y-0.1]];
  for(const [px,py] of pts){
    const tx=Math.floor(px/T),ty=Math.floor(py/T);
    if(tx<0||ty<0||tx>=W||ty>=H)return true;
    if(DOORTILES.some(d=>d[0]===tx&&d[1]===ty)){if(S.door==='Lock'){bumpDoor=true;return true;}continue;}
    if(tiles[ty][tx]||blocked[ty][tx])return true;
  }
  return false;
}
let bumpDoor=false,bumpT=0;
function movePlayer(dt){
  const run=keys.shift||GP.run;
  if(!P.mv){
    let dx=0,dy=0;
    if(keys.arrowleft||keys.a||GP.l)dx=-1;else if(keys.arrowright||keys.d||GP.r)dx=1;else if(keys.arrowup||keys.w||GP.u)dy=-1;else if(keys.arrowdown||keys.s||GP.d)dy=1;
    if(!dx&&!dy){P.moving=false;SND.st=0;return;}
    P.dir=dx<0?'left':dx>0?'right':dy<0?'up':'down';
    bumpDoor=false;
    if(!boxBlocked(P.x+dx*T,P.y+dy*T)){P.mv=true;P.gx=P.x+dx*T;P.gy=P.y+dy*T;}
    else{P.moving=false;if(bumpDoor&&bumpT<=0){bumpT=6;sfx('buzz');toast('La puerta está en Lock. En una emergencia nadie podría salir.','bad');}return;}
  }
  const sp=(run?125:78)*dt,ex=P.gx-P.x,ey=P.gy-P.y,d=Math.hypot(ex,ey);
  P.moving=true;P.t+=dt;stepSfx(dt);
  if(d<=sp){P.x=P.gx;P.y=P.gy;P.mv=false;}else{P.x+=ex/d*sp;P.y+=ey/d*sp;}
  if(S.door==='Unlock'&&P.y>=25*T+3&&!S.evac){S.evac=true;toast('¡Salida libre! Así se evacúa cuando la regla Emergencia desbloquea la puerta.','good');}
}
function wiredCheck(){
  if(!S.wired||MENU||OV||DLG)return;const o=BY[S.wired.id];if(!o)return;
  const dx=Math.max(o.x*T-P.x,0,P.x-(o.x+o.w)*T),dy=Math.max(o.y*T-P.y,0,P.y-(o.y+o.h)*T);
  if(Math.hypot(dx,dy)>44){logLine('Te alejaste de '+S.wired.name+': su sesión del Control IoT se cerró.');S.wired=null;refresh();}
}
function update(dt){wiredCheck();
  for(let i=TM.length-1;i>=0;i--){TM[i].t-=dt;if(TM[i].t<=0){const f=TM[i].fn;TM.splice(i,1);f();}}
  bumpT=Math.max(0,bumpT-dt);
  if(STARTED&&!DLG&&!OV&&!MENU)movePlayer(dt);else P.moving=false;
  updateSmoke(dt);
  const m=BY.motion,near=Math.hypot(P.x-m.cx,P.y-8-m.cy)<3.2*T;
  S.motionPulse=Math.max(0,S.motionPulse-dt);S.motion=near||S.motionPulse>0;
  sbcUpdate(dt);updateGarage(dt);updateParts(dt);
  for(let i=pulses.length-1;i>=0;i--){pulses[i].t+=dt;if(pulses[i].t>pulses[i].dur+0.25)pulses.splice(i,1);}
  if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('#banner').hidden=true;}
  tickDlg(dt);audioUpdate(dt);musicUpdate(dt);
  {const tp=P.y>H*T*.5;$('#dialog').classList.toggle('top',tp);$('#stage').classList.toggle('dtop',tp&&!!DLG);}
  const o=(STARTED&&!DLG&&!OV)?nearObj():null,pr=$('#prompt');
  if(o){pr.hidden=false;const h='<kbd>E</kbd>Examinar '+esc(o.name);if(pr.dataset.h!==h){pr.dataset.h=h;pr.innerHTML=h;}}else pr.hidden=true;
  chipT-=dt;if(chipT<=0){chipT=.25;updateChips();liveUpdate();}
}
let chipT=0;
function drawNet(){
  const L=(list,col,dash,w)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash);list.forEach(([a,b])=>{const A=ctr(a),B=ctr(b);ctx.beginPath();ctx.moveTo(Math.round(A[0])+.5,Math.round(A[1])+.5);ctx.lineTo(Math.round(B[0])+.5,Math.round(B[1])+.5);ctx.stroke();});ctx.setLineDash([]);};
  L(WIFI_IOT,'rgba(255,255,255,.5)',[2,3],1);L(WIFI_USERS,'rgba(255,255,255,.65)',[2,3],1);L(WIRED,'#0b1220',[],2);L(CABLES,'#f5c542',[],2);
}
function drawPulses(){
  for(const p of pulses){
    const pts=p.ids.map(ctr);const segs=[];let total=0;
    for(let i=1;i<pts.length;i++){const l=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);segs.push(l);total+=l;}
    const d=clamp(p.t/p.dur,0,1)*total;let acc=0,hx=pts[0][0],hy=pts[0][1];
    ctx.strokeStyle=p.col;ctx.lineWidth=2;ctx.globalAlpha=p.t>p.dur?Math.max(0,1-(p.t-p.dur)*4):.9;ctx.beginPath();ctx.moveTo(Math.round(pts[0][0]),Math.round(pts[0][1]));
    for(let i=0;i<segs.length;i++){
      const a=pts[i],b=pts[i+1];
      if(acc+segs[i]<=d){ctx.lineTo(Math.round(b[0]),Math.round(b[1]));acc+=segs[i];hx=b[0];hy=b[1];}
      else{const k=(d-acc)/(segs[i]||1);hx=a[0]+(b[0]-a[0])*k;hy=a[1]+(b[1]-a[1])*k;ctx.lineTo(Math.round(hx),Math.round(hy));break;}
    }
    ctx.stroke();ctx.globalAlpha=1;
    R(hx-3,hy-3,6,6,'#fff');R(hx-2,hy-2,4,4,p.col);
  }
}
function drawHint(){
  if(!STARTED||DLG||OV||MENU)return;const o=nearObj();if(!o)return;
  const a=.55+.35*Math.sin(NOW*6);ctx.strokeStyle='rgba(255,228,94,'+a+')';ctx.lineWidth=2;
  ctx.setLineDash([4,3]);ctx.strokeRect(o.x*T-1.5,o.y*T-1.5,o.w*T+3,o.h*T+3);ctx.setLineDash([]);
}
function draw(){
  g=ctx;camUpdate();ctx.setTransform(1,0,0,1,-CAM.x,-CAM.y);ctx.fillStyle='#000';ctx.fillRect(0,0,W*T,H*T);ctx.drawImage(bg,0,0);
  for(const o of OBJ)if(o.kind==='dev'&&!o.ceil&&DRAW[o.id])DRAW[o.id](o);
  drawHint();
  drawPlayer(P,NOW);
  for(const o of OBJ)if(o.ceil&&DRAW[o.id])DRAW[o.id](o);
  for(const p of parts){ctx.fillStyle='rgba('+p.c+','+(Math.max(0,p.l/p.m)*.7)+')';ctx.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s);}
  if(S.level>0.05){ctx.fillStyle='rgba(110,110,125,'+Math.min(.26,.08+Math.min(S.level,1)*.2)+')';ctx.fillRect(0,0,W*T,H*T);}
  if(S.level>40&&blink(.3)){ctx.strokeStyle='rgba(255,50,50,.9)';ctx.lineWidth=4;ctx.strokeRect(2,2,W*T-4,H*T-4);}
  if(S.netView)drawNet();
  drawPulses();ctx.setTransform(1,0,0,1,0,0);drawLabels();
}
let lastT=performance.now();
function frame(now){const dt=Math.min(.05,(now-lastT)/1000);lastT=now;NOW+=dt;pollPad();update(dt);draw();requestAnimationFrame(frame);}

/* ============ AUDIO (tus archivos) + MANDO ============ */
const AUDIO_CFG={
  bgm:{src:'assets/audio/musica.ogg',alt:['assets/audio/musica.mp3','assets/audio/musica.wav'],vol:.2},                 // canción en bucle (mejor .ogg o .wav). Si el archivo no existe se usa una melodía suave integrada.
  sfx:{
    step  :{src:'assets/audio/paso.wav',   vol:.35,gap:60},   // al caminar (se repite solo)
    cursor:{src:'assets/audio/cursor.wav', vol:.5 ,gap:60},   // pasar página / cambiar pestaña / botones del Control IoT
    ok    :{src:'assets/audio/aceptar.wav', vol:.55,gap:60},  // examinar un objeto / elegir opción
    cancel:{src:'assets/audio/cancelar.wav',vol:.5 ,gap:60},  // cerrar diálogo o ventana
    buzz  :{src:'assets/audio/error.wav',   vol:.55,gap:300}, // puerta bloqueada
    item  :{src:'assets/audio/mision.wav',  vol:.6 ,gap:200}, // misión cumplida
    note  :{src:'assets/audio/nota.wav',    vol:.5 ,gap:200}, // nueva nota en la bitácora
    alert :{src:'assets/audio/alerta.wav',  vol:.5 ,gap:800}, // aviso de emergencia (humo)
    start :{src:'assets/audio/inicio.wav',  vol:.6 ,gap:500}  // al pulsar EMPEZAR
  }
};
const SND={on:true,mus:true,fx:true,bgm:null,t:{},st:0,duck:.2};
try{if(localStorage.getItem('cir_snd')==='0')SND.on=false;if(localStorage.getItem('cir_mus')==='0')SND.mus=false;if(localStorage.getItem('cir_fx')==='0')SND.fx=false;}catch(e){}
(function(){
  const c=AUDIO_CFG.bgm;
  if(c&&c.src){const list=[c.src,...(c.alt||[])];let k=0;const a=new Audio(list[0]);a.loop=true;a.preload='auto';a.volume=c.vol??.2;
    a.addEventListener('error',()=>{k++;if(k<list.length){a.src=list[k];a.load();if(SND.started&&SND.on)a.play().catch(()=>{});}else{a.bad=true;if(AU.ctx&&SND.on&&SND.mus)startGen();}});
    a.addEventListener('timeupdate',()=>{if(a.duration&&a.duration-a.currentTime<.3){a.currentTime=0;}});   // bucle sin pausa entre repeticiones
    a.addEventListener('canplay',()=>{if(SND.started&&SND.on&&SND.mus&&a.paused)a.play().catch(()=>{});});
    SND.bgm=a;}
  for(const k in AUDIO_CFG.sfx){const c=AUDIO_CFG.sfx[k];if(!c||!c.src)continue;const a=new Audio(c.src);a.preload='auto';a.addEventListener('error',()=>{c.bad=true;});c.el=a;}
})();
/* sonido: usa tu archivo si existe; si no, un sonido sintetizado */
function sfx(k){
  if(!SND.on||!SND.fx)return;
  const c=AUDIO_CFG.sfx[k];
  if(c&&c.el&&!c.bad&&c.el.readyState>=2){
    const n=performance.now();if(n-(SND.t[k]||0)<(c.gap||60))return;SND.t[k]=n;
    try{const a=c.el.cloneNode();a.volume=c.vol??.6;const p=a.play();if(p&&p.catch)p.catch(()=>{});}catch(e){}
    return;
  }
  const n=performance.now();if(n-(SND.t[k]||0)<((c&&c.gap)||60))return;SND.t[k]=n;
  synth(k);
}
function stepSfx(dt){SND.st-=dt;if(SND.st<=0){sfx('step');SND.st=(keys.shift||GP.run)?.2:.3;}}
const AU={ctx:null,master:null,sfxG:null,musG:null,loops:{},prev:null,np:0,musicOn:true,sfxOn:true,musVol:.16,el:null,src:'integrada',gen:null,noiseBuf:null,alarmT:0};
function auInit(){
  if(AU.ctx){if(SND.on&&AU.ctx.state==='suspended')AU.ctx.resume();return;}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  const c=AU.ctx=new C();
  AU.master=c.createGain();AU.master.gain.value=.9;AU.master.connect(c.destination);
  AU.sfxG=c.createGain();AU.sfxG.gain.value=1;AU.sfxG.connect(AU.master);
  AU.musG=c.createGain();AU.musG.gain.value=0;AU.musG.connect(AU.master);
  const n=c.sampleRate*2,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=Math.random()*2-1;AU.noiseBuf=b;
  makeLoops();
}
const now=()=>AU.ctx.currentTime;
function tone(f,t0,dur,type,vol,f2,dest){
  const c=AU.ctx,o=c.createOscillator(),g2=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t0);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,t0+dur);
  g2.gain.setValueAtTime(0.0001,t0);g2.gain.exponentialRampToValueAtTime(vol,t0+.01);g2.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  o.connect(g2);g2.connect(dest||AU.sfxG);o.start(t0);o.stop(t0+dur+.05);
}
function burst(t0,dur,vol,fc,q,type,dest){
  const c=AU.ctx,s=c.createBufferSource();s.buffer=AU.noiseBuf;
  const f=c.createBiquadFilter();f.type=type||'bandpass';f.frequency.value=fc;f.Q.value=q||1;
  const g2=c.createGain();g2.gain.setValueAtTime(0.0001,t0);g2.gain.exponentialRampToValueAtTime(vol,t0+.02);g2.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  s.connect(f);f.connect(g2);g2.connect(dest||AU.sfxG);s.start(t0);s.stop(t0+dur+.05);
}
/* efectos puntuales */
const SFX={
  carStart(t){for(let i=0;i<4;i++){tone(70+i*8,t+i*.12,.1,'sawtooth',.1);burst(t+i*.12,.08,.2,200,1,'lowpass');}tone(60,t+.5,.5,'sawtooth',.1,95);},
  carOff(t){tone(90,t,.35,'sawtooth',.08,40);burst(t,.25,.15,200,1,'lowpass');},
  cursor(t){tone(900,t,.04,'square',.05);},
  cancel(t){tone(500,t,.06,'square',.06,300);},
  buzz(t){tone(150,t,.25,'sawtooth',.1);tone(140,t+.02,.25,'square',.06);},
  item(t){[523,659,784,1047].forEach((f,i)=>tone(f,t+i*.1,.2,'square',.07));},
  note(t){tone(1100,t,.06,'triangle',.07);tone(1650,t+.07,.12,'triangle',.07);},
  alert(t){tone(1800,t,.14,'square',.07);tone(1800,t+.22,.14,'square',.07);tone(1800,t+.44,.14,'square',.07);},
  start(t){[392,523,659,784].forEach((f,i)=>tone(f,t+i*.09,.18,'triangle',.09));},
  doorOpen(t){const c=AU.ctx,o=c.createOscillator(),g2=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(140,t);o.frequency.linearRampToValueAtTime(260,t+.7);l.frequency.value=22;lg.gain.value=14;l.connect(lg);lg.connect(o.frequency);g2.gain.setValueAtTime(.0001,t);g2.gain.exponentialRampToValueAtTime(.05,t+.1);g2.gain.exponentialRampToValueAtTime(.0001,t+.75);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900;o.connect(f);f.connect(g2);g2.connect(AU.sfxG);o.start(t);l.start(t);o.stop(t+.8);l.stop(t+.8);burst(t+.7,.06,.2,200,1,'lowpass');},
  doorClose(t){burst(t,.08,.45,180,1,'lowpass');tone(95,t,.18,'square',.15,55);tone(900,t+.14,.05,'square',.06);},
  click(t){tone(1200,t,.05,'square',.08);},
  step(t){burst(t,.05,.05,300,.8,'lowpass');},
  blip(t){tone(1500,t,.05,'sine',.05,2000);},
  thermo(t){tone(1800,t,.07,'square',.07);tone(2400,t+.09,.07,'square',.07);},
  lampOn(t){burst(t,.03,.18,3000,2);tone(520,t,.05,'square',.05);tone(780,t+.04,.12,'triangle',.07);},
  lampOff(t){burst(t,.03,.18,2200,2);tone(500,t,.1,'triangle',.06,260);},
  lock(t){burst(t,.05,.35,500,1.5);tone(120,t,.12,'square',.15,70);tone(1000,t+.08,.06,'square',.06);},
  unlock(t){burst(t,.05,.3,700,1.5);tone(160,t,.08,'square',.12,260);tone(880,t+.1,.08,'square',.07);tone(1320,t+.2,.14,'square',.07);},
  winOpen(t){burst(t,.55,.2,900,.6,'bandpass');tone(300,t,.4,'sine',.04,500);},
  winClose(t){burst(t,.4,.2,700,.6,'bandpass');tone(480,t,.2,'sine',.04,250);burst(t+.4,.05,.3,300,1,'lowpass');},
  garageStart(t){burst(t,.2,.3,150,1,'lowpass');tone(70,t,.5,'sawtooth',.1,110);},
  garageEnd(t){burst(t,.12,.4,200,1,'lowpass');tone(110,t,.2,'square',.1,60);},
  acOn(t){tone(880,t,.1,'sine',.08);tone(1320,t+.12,.14,'sine',.08);burst(t+.15,.4,.12,1200,.4,'bandpass');},
  acOff(t){tone(1320,t,.1,'sine',.07);tone(880,t+.12,.14,'sine',.07);},
  fanOn(t){burst(t,.5,.18,500,.5,'bandpass');tone(150,t,.5,'sine',.06,300);},
  furnOn(t){tone(160,t,.12,'square',.08,90);burst(t+.08,.5,.3,350,.7,'lowpass');},
  furnOff(t){burst(t,.25,.2,300,.8,'lowpass');},
  motion(t){tone(1400,t,.08,'sine',.1);tone(1900,t+.1,.12,'sine',.1);},
  ok(t){tone(660,t,.1,'triangle',.1);tone(880,t+.1,.1,'triangle',.1);tone(1320,t+.2,.2,'triangle',.1);},
  bad(t){tone(220,t,.18,'sawtooth',.09);tone(165,t+.18,.28,'sawtooth',.09);},
  win(t){[523,659,784,1047].forEach((f,i)=>tone(f,t+i*.11,.2,'square',.07));},
  router(t){tone(2000,t,.03,'square',.04);tone(2600,t+.05,.03,'square',.04);},
  wifi(t){[0,1,2].forEach(i=>tone(900+i*350,t+i*.08,.1,'sine',.07));}
};
function synth(n){if(!SND.on||!SND.fx||!SFX[n])return;auInit();if(!AU.ctx)return;try{SFX[n](now());}catch(e){}}
/* sonidos continuos: se oyen más fuerte cuanto más cerca estás del aparato */
function mkLoop(kind){
  const c=AU.ctx,out=c.createGain();out.gain.value=0;out.connect(AU.sfxG);
  const L={out,kind,env:0,target:0};
  const noise=()=>{const s=c.createBufferSource();s.buffer=AU.noiseBuf;s.loop=true;return s;};
  if(kind==='ac'){const s=noise(),f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=.5;s.connect(f);f.connect(out);s.start();
    const o=c.createOscillator();o.type='sine';o.frequency.value=100;const g2=c.createGain();g2.gain.value=.25;o.connect(g2);g2.connect(out);o.start();}
  else if(kind==='fan'){const s=noise(),f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=450;f.Q.value=.7;const am=c.createGain();am.gain.value=.5;
    const lfo=c.createOscillator();lfo.frequency.value=9;const lg=c.createGain();lg.gain.value=.45;lfo.connect(lg);lg.connect(am.gain);lfo.start();L.lfo=lfo;
    s.connect(f);f.connect(am);am.connect(out);s.start();}
  else if(kind==='furnace'){const s=noise(),f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=260;s.connect(f);f.connect(out);s.start();
    const o=c.createOscillator();o.type='sawtooth';o.frequency.value=55;const g2=c.createGain();g2.gain.value=.12;o.connect(g2);g2.connect(out);o.start();}
  else if(kind==='garage'){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=62;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=320;const mod=c.createGain();mod.gain.value=.6;o.connect(f);f.connect(mod);mod.connect(out);o.start();
    const o2=c.createOscillator();o2.type='square';o2.frequency.value=7;const g2=c.createGain();g2.gain.value=.4;o2.connect(g2);g2.connect(mod.gain);o2.start();}   // el vaivén modula 'mod', no la salida: en reposo queda en silencio
  else if(kind==='car'){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=46;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=260;o.connect(f);f.connect(out);o.start();
    const l=c.createOscillator();l.frequency.value=13;const lg=c.createGain();lg.gain.value=6;l.connect(lg);lg.connect(o.frequency);l.start();
    const s=noise(),nf=c.createBiquadFilter();nf.type='lowpass';nf.frequency.value=180;const ng=c.createGain();ng.gain.value=.5;s.connect(nf);nf.connect(ng);ng.connect(out);s.start();}
  else if(kind==='alarm'){/* se programa por pulsos en audioUpdate */}
  else if(kind==='servers'){const s=noise(),f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=320;f.Q.value=.9;s.connect(f);f.connect(out);s.start();}
  return L;
}
function makeLoops(){['ac','fan','furnace','garage','car'].forEach(k=>AU.loops[k]=mkLoop(k));}
const LOOPMAX={car:.2,ac:.22,fan:.2,furnace:.22,garage:.16,servers:.05};
function proximity(id){const o=BY[id];const d=Math.hypot(P.x-o.cx,(P.y-8)-o.cy)/T;return clamp(1-(d-2)/16,0.07,1);}
function setLoop(k,id,on,dt){
  const L=AU.loops[k];if(!L)return;
  const tgt=on?LOOPMAX[k]*proximity(id)*proximity(id):0;
  L.env+=(tgt-L.env)*Math.min(1,dt*6);
  L.out.gain.value=Math.max(0,L.env);
  if(k==='garage')L.out.gain.value=L.env;
  if(L.lfo&&on)L.lfo.frequency.value=S.fan==='High'?11:5;
}
function audioUpdate(dt){
  if(!AU.ctx)return;
  const p=AU.prev,s=S,gar=s.garage;
  setLoop('ac','ac',s.ac,dt);
  setLoop('fan','fan',s.fan!=='Off',dt);
  setLoop('furnace','furnace',s.furnace,dt);
  setLoop('garage','garage',gar.open&&gar.prog<.99||(!gar.open&&gar.prog>.01),dt);
  setLoop('car','car',s.carOn,dt);
  /* alarma del detector: bip intermitente cuando el nivel pasa de 40 */
  if(s.level>40){AU.alarmT-=dt;if(AU.alarmT<=0){AU.alarmT=.5;const px=proximity('smoke');if(SND.on&&SND.fx){const t=now();tone(3100,t,.18,'square',.05+.1*px);}}}
  /* detección de cambios de estado -> sonido de ese aparato */
  const cur={lamp:s.lamp,door:s.door,win:s.windowOpen,ac:s.ac,fan:s.fan,furn:s.furnace,gopen:gar.open,gdone:gar.prog,car:s.carOn,motion:s.motion,temp:s.temp,user:s.wifi.user,mis:Object.keys(MD).length,np:pulses.length};
  if(p){
    const near=id=>proximity(id);
    if(cur.lamp!==p.lamp)synth(cur.lamp==='Off'?'lampOff':'lampOn');
    if(cur.door!==p.door){synth(cur.door==='Lock'?'lock':'unlock');setTimeout(()=>synth(cur.door==='Lock'?'doorClose':'doorOpen'),160);}
    if(cur.win!==p.win)synth(cur.win?'winOpen':'winClose');
    if(cur.ac!==p.ac)synth(cur.ac?'acOn':'acOff');
    if(cur.fan!==p.fan&&(cur.fan==='Off'||p.fan==='Off'))synth(cur.fan==='Off'?'acOff':'fanOn');
    if(cur.furn!==p.furn)synth(cur.furn?'furnOn':'furnOff');
    if(cur.gopen!==p.gopen)synth('garageStart');
    if(p.gdone<.99&&cur.gdone>=.99||p.gdone>.01&&cur.gdone<=.01)synth('garageEnd');
    if(cur.motion&&!p.motion)synth('motion');
    if(cur.car!==p.car)synth(cur.car?'carStart':'carOff');
    if(cur.temp!==p.temp)synth('thermo');
    if(cur.user&&!p.user)synth('wifi');
    if(cur.mis>p.mis)synth('win');
    if(cur.np>p.np)synth('router');
  }
  AU.prev=cur;
  /* la música se baja suavemente mientras suena algún aparato IoT */
  const busy=s.ac||s.fan!=='Off'||s.furnace||s.level>40||(gar.prog>.01&&gar.prog<.99);
  const tgt=AU.musicOn?AU.musVol*(busy?.55:1):0;
  AU.musG.gain.value+=(tgt-AU.musG.gain.value)*Math.min(1,dt*2);
  if(AU.el)AU.el.volume=clamp(AU.musG.gain.value*2.2,0,1);
}
/* ---- música de fondo: tu archivo (assets/audio/musica.ogg) o, si no existe, una melodía suave integrada ---- */
function startGen(){
  if(AU.gen||!AU.ctx)return;
  const c=AU.ctx,chords=[[220,277.2,329.6],[174.6,220,261.6],[196,246.9,293.7],[164.8,207.7,246.9]];
  let step=0,stopped=false;AU.gen={stop:()=>{stopped=true;}};
  const penta=[440,494,554,659,740,880];
  function tick(){
    if(stopped)return;
    const t=c.currentTime+.05,ch=chords[Math.floor(step/8)%4];
    if(step%8===0)ch.forEach(f=>{tone(f,t,3.6,'sine',.09,null,AU.musG);tone(f*2,t,3.2,'triangle',.02,null,AU.musG);});
    if(step%2===0||Math.random()<.35)tone(penta[(Math.random()*6)|0],t,.9,'sine',.05,null,AU.musG);
    step++;AU.gen.id=setTimeout(tick,480);
  }
  tick();
}
function stopGen(){if(AU.gen){AU.gen.stop();clearTimeout(AU.gen.id);AU.gen=null;}}
function bgmStart(){
  if(!SND.on||!SND.mus)return;
  SND.started=true;
  auInit();
  const b=SND.bgm;
  if(b&&!b.bad){if(b.paused){const p=b.play();if(p&&p.catch)p.catch(()=>{});}}
  else startGen();
}
/* volumen suave de la música; baja más mientras funciona un aparato IoT */
function musicUpdate(dt){
  const s=S,gar=s.garage;
  const busy=s.ac||s.fan!=='Off'||s.furnace||s.level>40||(gar.prog>.01&&gar.prog<.99);
  const base=(AUDIO_CFG.bgm.vol||.2)*(busy?.5:1);
  SND.duck+=(base-SND.duck)*Math.min(1,dt*2);
  if(SND.bgm&&!SND.bgm.bad&&!SND.bgm.paused)SND.bgm.volume=clamp(SND.on&&SND.mus?SND.duck:0,0,1);
  if(AU.musG)AU.musG.gain.value=SND.on&&SND.mus?SND.duck*.7:0;
  if(AU.sfxG)AU.sfxG.gain.value=SND.on&&SND.fx?1:0;
}

['pointerdown','keydown','touchend'].forEach(t=>addEventListener(t,bgmStart,{passive:true}));   // el navegador exige un gesto antes de reproducir
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(SND.bgm)SND.bgm.pause();if(AU.ctx)AU.ctx.suspend();}else{if(AU.ctx&&SND.on)AU.ctx.resume();bgmStart();}});
function setMusic(on){SND.mus=on;try{localStorage.setItem('cir_mus',on?'1':'0');}catch(e){}
  const b=$('#btnMus2');if(b){b.setAttribute('aria-pressed',String(on));b.textContent='Música: '+(on?'sí':'no');}
  if(on)bgmStart();else{if(SND.bgm)SND.bgm.pause();stopGen();if(AU.musG)AU.musG.gain.value=0;}}
function setFx(on){SND.fx=on;try{localStorage.setItem('cir_fx',on?'1':'0');}catch(e){}
  const b=$('#btnFx');if(b){b.setAttribute('aria-pressed',String(on));b.textContent='Efectos: '+(on?'sí':'no');}
  if(AU.sfxG)AU.sfxG.gain.value=on?1:0;}
function setSound(on){
  SND.on=on;const b=$('#btnSnd');b.setAttribute('aria-pressed',String(on));b.textContent='Sonido: '+(on?'sí':'no')+' (O)';
  try{localStorage.setItem('cir_snd',on?'1':'0');}catch(e){}
  if(on){bgmStart();if(AU.ctx)AU.ctx.resume();}
  else{if(SND.bgm)SND.bgm.pause();stopGen();if(AU.ctx)AU.ctx.suspend();}   // silencia la música y todos los sonidos de aparatos
}
$('#btnSnd').addEventListener('click',()=>{setSound(!SND.on);$('#btnSnd').blur();});
$('#btnSnd').setAttribute('aria-pressed',String(SND.on));$('#btnSnd').textContent='Sonido: '+(SND.on?'sí':'no')+' (O)';
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='o'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))setSound(!SND.on);});

/* Mando (Gamepad API): palanca o cruceta = caminar · A = examinar/avanzar · B = cerrar · X = Control IoT · Y = Bitácora
   LB/RB/LT/RT = correr · Select = ver red · Start = misiones. En las opciones: arriba/abajo y A. */
const GP={l:0,r:0,u:0,d:0,run:0,prev:[],pu:0,pd:0,sel:0};
function pollPad(){
  const list=navigator.getGamepads?[...navigator.getGamepads()]:[];const p=list.find(x=>x&&x.connected);
  if(!p){GP.l=GP.r=GP.u=GP.d=GP.run=0;return;}
  const b=i=>!!(p.buttons[i]&&p.buttons[i].pressed),ax=p.axes[0]||0,ay=p.axes[1]||0;
  GP.l=ax<-.4||b(14);GP.r=ax>.4||b(15);GP.u=ay<-.4||b(12);GP.d=ay>.4||b(13);GP.run=b(4)||b(5)||b(6)||b(7);
  const now=[];for(let i=0;i<16;i++)now[i]=b(i);
  const ed=i=>now[i]&&!GP.prev[i],nu=GP.u&&!GP.pu,nd=GP.d&&!GP.pd;GP.pu=GP.u;GP.pd=GP.d;
  if(now.some((v,i)=>v&&!GP.prev[i]))bgmStart();
  const opts=DLG&&DLG.fin&&DLG.opts;
  if(OV){if(ed(0)){const bt=$('#ocard button');if(bt)bt.click();}if(ed(1))closeAll();}
  else if(opts){
    const n=DLG.opts.length;if(nu)GP.sel=(GP.sel+n-1)%n;if(nd)GP.sel=(GP.sel+1)%n;
    document.querySelectorAll('#dialog .opts button').forEach((bt,i)=>bt.classList.toggle('sel',i===GP.sel));
    if(ed(0)){const k=GP.sel;GP.sel=0;choose(k);}else if(ed(1))closeAll();
  }else if(MENU){
    const tb=['mis','iot','sbc','log'],pn=$('#pane-'+PANE);
    if(ed(4)||ed(5))openTab(tb[(tb.indexOf(PANE)+(ed(5)?1:3))%4]);
    else if(ed(2))openTab('iot');else if(ed(3))openTab('log');else if(ed(9))openTab('mis');else if(ed(1))closeAll();
    if(pn&&(GP.u||GP.d))pn.scrollBy(0,GP.d?8:-8);
  }else{
    GP.sel=0;
    if(ed(0))onAct();else if(ed(1))closeAll();
    else if(ed(2))openTab('iot');else if(ed(3))openTab('log');else if(ed(8))toggleNet();else if(ed(9))openTab('mis');
  }
  GP.prev=now;
}

/* ---- API para las escenas (main.js) ---- */
let PADM='';try{PADM=localStorage.getItem('cir_pad')||'';}catch(e){}
function padApply(){document.body.classList.toggle('pad-on',PADM==='1');document.body.classList.toggle('pad-off',PADM==='0');}
function padLabel(){return PADM==='1'?'sí':PADM==='0'?'no':'auto';}
function cyclePad(){PADM=PADM===''?'1':PADM==='1'?'0':'';try{PADM?localStorage.setItem('cir_pad',PADM):localStorage.removeItem('cir_pad');}catch(e){}padApply();return padLabel();}
padApply();
window.CASA={keys,GP,SND,sfx,pollPad,setSound,cyclePad,padLabel,
  step(dt){NOW+=dt;pollPad();update(dt);draw();},
  enter(){
    $('#casa').hidden=false;
    const si=$('#side .side-in'),tl=$('.tools');si.prepend(tl);si.prepend($('#chips'));
    const hl=document.createElement('p');hl.className='host';hl.textContent=location.protocol==='file:'?'Partida local · solo tuya en este navegador':'Servidor: '+location.host+' · tu partida es solo tuya en este navegador';si.prepend(hl);
    const mk=(id,t,c,f)=>{const b=document.createElement('button');b.id=id;b.className=c;b.textContent=t;b.addEventListener('click',()=>{f();b.blur();});return b;};
    const fs=()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{});};
    const bm=mk('btnMus2','Música: '+(SND.mus?'sí':'no'),'btn',()=>setMusic(!SND.mus));bm.setAttribute('aria-pressed',String(SND.mus));
    const bx=mk('btnFx','Efectos: '+(SND.fx?'sí':'no'),'btn',()=>setFx(!SND.fx));bx.setAttribute('aria-pressed',String(SND.fx));
    tl.append(bm,bx);
    tl.append(mk('btnFs','Pantalla completa (F)','btn',fs),mk('btnClose','Cerrar (Esc)','btn pri',()=>setMenu(false)));
    const bp=mk('btnPad','','btn',()=>{cyclePad();bp.textContent='Botones táctiles: '+padLabel();});bp.textContent='Botones táctiles: '+padLabel();tl.append(bp);
    $('#stage').append(mk('btnMenu','☰ Menú','btn',()=>setMenu(!MENU)));
    addEventListener('keydown',e=>{if(e.key.toLowerCase()==='f'&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))fs();});
    buildLabels();sbcInit();renderMis();renderIot();renderSbc();renderLog();updateChips(true);
    P.x=28*T+8;P.y=23*T+15;P.dir='up';
    if(FLAG.seen){STARTED=true;toast('Bienvenido de nuevo. Tu progreso está guardado en este navegador.','');}else startGame();
  }};
