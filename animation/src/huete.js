/* Mützen, die sich in der App bewegen (Galaxie, Gewitter, Goldmütze, Funkelmütze, Goldkrone): gleiche Bewegung wie skAnim() in index.html, hier nur von der Zeit t abhängig */
import * as T from 'three';
import {canvasTex,mkCanvas,svgTex,flach} from './stoff.js';
const VK=[56,-3,88,58],VC=[48,-6,104,60],kr=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
/* [Pfad, Füllung ('*' = bewegtes Muster), Randfarbe, Randbreite] */
const KAPPE=[[kr(100,11,7.5),'*','#fff',4],['M68 44C66 20 80 15 100 15S134 20 132 44Z','*','#fff',5],['M68.500 38H131.500A5.500 5.500 0 0 1 131.500 49H68.500A5.500 5.500 0 0 1 68.500 38Z','#fff','#d5dbe0',1],['M70 43.500H130',null,'#aab4bb',2,[3,4]]],
  KRONE=[['M66 44L59 13 81 25 100 5 119 25 141 13 134 44Z','*','#a86b00',3.5],...[[59,12],[100,6],[141,12]].map(([x,y])=>[kr(x,y,5),'#ffe27a','#a86b00',2.5]),['M68 36H132A5 5 0 0 1 137 41V43A5 5 0 0 1 132 48H68A5 5 0 0 1 63 43V41A5 5 0 0 1 68 36Z','#ffd84a','#a86b00',2.5],[kr(100,42,4),'#e5383b'],[kr(82,42,3.2),'#1cb0f6'],[kr(118,42,3.2),'#2fb344']];
const zahl=(e,n,d=0)=>{const v=parseFloat(e.getAttribute(n));return isNaN(v)?d:v};
/* Blitz wie in der App: hell, kurz dunkel, noch einmal hell */
const blitz=(p,o)=>p<o?0:p<o+260?1:p<o+340?.15:p<o+520?.9:0;
/* Gewitter, Galaxie, Funkelgold: Kachel aus dem SVG-Muster der App nachzeichnen */
function kachel(id){const el=document.getElementById(id);if(!el)return null;const w=zahl(el,'width'),h=zahl(el,'height'),K=8,c=mkCanvas(w*K,h*K),x=c.getContext('2d'),ox=zahl(el,'x'),oy=zahl(el,'y');let tw=0,sb=0,sr=0;
  const teile=[...el.children].map(e=>{const n=e.tagName.toLowerCase(),kl=e.getAttribute('class')||'',p=n==='path'?new Path2D(e.getAttribute('d')):n==='circle'?new Path2D(kr(zahl(e,'cx'),zahl(e,'cy'),zahl(e,'r'))):null,f=e.getAttribute('fill')||'#000',s=e.getAttribute('stroke');
    return{p,f:f==='none'?null:f,s,sw:zahl(e,'stroke-width',1),r:[zahl(e,'x'),zahl(e,'y'),zahl(e,'width'),zahl(e,'height')],o:zahl(e,'opacity',1),kl,i:kl==='tw'?tw++:kl==='sbo'?sb++:kl==='srn'?sr++:0}});
  return(z,ms)=>{const f1=blitz(ms%2600,0),f2=blitz(ms%3700,1500);x.setTransform(K,0,0,K,0,0);
    for(const e of teile){let o=e.o,y=e.r[1];if(e.kl==='tw')o=.35+.65*Math.abs(Math.sin(ms/700+e.i*1.7));else if(e.kl==='sbo')o=e.i?f2:f1;else if(e.kl==='sfl')o=Math.max(f1,f2)*.45;else if(e.kl==='srn')y=(ms/7+e.i*13)%44-4;if(!o)continue;x.globalAlpha=o;
      if(e.f){x.fillStyle=e.f;if(e.p)x.fill(e.p);else x.fillRect(e.r[0],y,e.r[2],e.r[3])}if(e.s&&e.p){x.strokeStyle=e.s;x.lineWidth=e.sw;x.stroke(e.p)}}
    x.globalAlpha=1;const m=z.createPattern(c,'repeat');m.setTransform(new DOMMatrix([1/K,0,0,1/K,ox-(id==='skGalaxy'?ms/120%34:0),oy]));return m}}
/* Goldglanz: der Verlauf wandert einmal in 3,2 s durch */
const GOLD=[[0,'#d99400'],[.25,'#ffc200'],[.42,'#ffd84a'],[.5,'#ffee9e'],[.58,'#ffd84a'],[.75,'#ffb700'],[1,'#d99400']];
const gold=(z,ms)=>{const v=ms%3200/3200-2,g=z.createLinearGradient(v*70,v*110,(v+5)*70,(v+5)*110);for(let i=0;i<5;i++)for(const[a,c]of GOLD)g.addColorStop((i+a)/5,c);return g};
/* liefert null, wenn die Mütze in der App stillsteht */
export function hutBewegt(sk){const id=sk.crown?'skGoldB':(/#(skGoldB|skGStar|skGalaxy|skStorm)\b/.exec(sk.cap||'')||[])[1];if(!id)return null;
  const m=id==='skGoldB'?gold:kachel(id);if(!m)return null;
  const vb=sk.crown?VC:VK,W=704,k=W/vb[2],c=mkCanvas(W,Math.round(k*vb[3])),x=c.getContext('2d'),tex=canvasTex(c),form=(sk.crown?KRONE:KAPPE).map(([d,...r])=>[new Path2D(d),...r]);tex.ready=Promise.resolve();let alt=-1;
  /* 30 Bilder je Sekunde reichen und schonen das Handy */
  const set=t=>{const n=Math.round((t||0)*30);if(n===alt)return;alt=n;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.setTransform(k,0,0,k,-vb[0]*k,-vb[1]*k);x.lineJoin='round';const mu=m(x,n/30*1000);
    for(const[p,f,s,w,da]of form){if(f){x.fillStyle=f==='*'?mu:f;x.fill(p)}if(s){x.strokeStyle=s;x.lineWidth=w;x.setLineDash(da||[]);x.stroke(p)}}tex.needsUpdate=true};
  set(0);return{tex,vb,set}}
/* Funkelsterne der Gold-Kollektion: [x, y, Größe, Verzögerung] wie in fig() */
const STERNE={fxh:[[62,14,8,0],[140,20,7,.7],[118,3,6,1.4],[84,26,5,2]],fxi:[[84,24,8,.3]],crn:[[76,22,7,0],[122,14,6,1.1]]};
export function funkeln(sk){const l=sk.crown?STERNE.crn:STERNE[['fxh','fxi'].find(k=>sk.fx.includes(k))];if(!l||!(sk.cap||sk.crown))return null;
  const tex=svgTex('<path d="M0 -9Q0 0 9 0Q0 0 0 9Q0 0 -9 0Q0 0 0 -9Z" fill="#fff" stroke="#e0a000" stroke-width="1"/>',[-10,-10,20,20],128),m=flach(tex),g=new T.PlaneGeometry(20/9,20/9),o=new T.Group();
  l.forEach(([x,y,q],i)=>{const s=new T.Mesh(g,m);s.position.set(x-100,61-y,1.2+i*.05);o.add(s)});
  return{o,set(t){l.forEach(([,,q,d],i)=>{const u=((t-d)%3+3)%3/3,k=.5-.5*Math.cos(u*2*Math.PI),s=o.children[i];s.visible=k>.03;s.scale.set(q*k,q*k,1)})}}}
