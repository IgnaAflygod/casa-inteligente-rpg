import {initTitle} from './scenes/title.js';
import {initNexus} from './scenes/nexus.js';
const C=window.CASA,$=s=>document.querySelector(s);
{const h=document.createElement('p');h.id='host';h.textContent=(location.protocol==='file:'?'Partida local':'Servidor: '+location.host)+' · tu partida es solo tuya en este navegador';document.querySelector('#title').append(h);}
const hasSave=!!localStorage.getItem('casa-rpg-v1');
let last=performance.now();
function loop(n){const dt=Math.min(.05,(n-last)/1000);last=n;C.step(dt);requestAnimationFrame(loop);}
const nexus=initNexus($('#nxc'),$('#nxdlg'),$('#nxe'),()=>{$('#nexus').hidden=true;C.enter();last=performance.now();requestAnimationFrame(loop);});
const toNexus=fast=>{$('#title').hidden=true;$('#nexus').hidden=false;nexus.start(fast);};
if(sessionStorage.getItem('cir_skip')){sessionStorage.removeItem('cir_skip');toNexus(false);}
else initTitle($('#menu'),hasSave,{
  onNew(){if(hasSave){localStorage.removeItem('casa-rpg-v1');sessionStorage.setItem('cir_skip','1');location.reload();}else toNexus(false);},
  onContinue(){toNexus(true);}});
