/* 2D-Ebene über der Szene: Schrift, Zähler, Manga-Ränder */
import G from './glyphen.json';
const P={};for(const k in G)P[k]=[G[k][0],new Path2D(G[k][1])];
export const glyph=G;
export function ebene(cv){const x=cv.getContext('2d');let k=1,W=400,H=640,ox=0;
  const o={x,size(w,h,d){cv.width=Math.round(w*d);cv.height=Math.round(h*d);const s=Math.min(w/400,h/640);k=s*d;W=w/s;H=h/s;ox=(W-400)/2},get W(){return W},get H(){return H},get L(){return -ox},get Rr(){return 400+ox},
    clear(){x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.setTransform(k,0,0,k,ox*k,0);x.globalAlpha=1},
    width(s,z,sp=0){let w=0;for(const c of s)w+=c===' '?z*.35:(P[c]?P[c][0]*z/1000:0)+sp;return w-sp},
    /* Schrift mit Tiefe, Umriss und Verlauf. Mitte bei (cx,y), y = Grundlinie */
    txt(s,cx,y,z,q={}){s=String(s);const a=q.a==null?1:q.a;if(a<=0)return;x.save();x.globalAlpha*=a;x.translate(cx,y);if(q.rot)x.rotate(q.rot);const sc=q.s==null?1:q.s;x.scale(sc*(q.sx||1),sc);x.transform(1,0,q.skew==null?-.16:q.skew,1,0,0);
      const sp=q.sp||0,w=o.width(s,z,sp),x0=q.left?0:-w/2,lay=(f)=>{let px=x0,i=0;for(const c of s){if(c===' '){px+=z*.35;continue}if(!P[c])continue;x.save();const d=q.ch?q.ch(i,s.length):null;if(!d||d.s>0){x.translate(px+(d?d.x||0:0),d?d.y||0:0);if(d){x.translate(P[c][0]*z/2000,-z*.37);x.rotate(d.r||0);x.scale(d.s,d.s);x.translate(-P[c][0]*z/2000,z*.37)}x.scale(z/1000,z/1000);f(P[c][1])}x.restore();px+=P[c][0]*z/1000+sp;i++}},u=1000/z;
      x.lineJoin='round';const dp=q.depth||0;if(q.out)for(let i=dp;i>=0;i-=2.5){x.save();x.translate(i*.55,i);lay(p=>{x.lineWidth=(q.ow||8)*u*2;x.strokeStyle=i?q.dc||q.out:q.out;x.stroke(p);});x.restore()}
      if(q.mid)lay(p=>{x.lineWidth=(q.mw||4)*u*2;x.strokeStyle=q.mid;x.stroke(p)});
      let fill=q.fill||'#fff';if(Array.isArray(fill)){lay(p=>{const g=x.createLinearGradient(0,-880,0,120);fill.forEach(([a,c])=>g.addColorStop(a,c));x.fillStyle=g;x.fill(p)})}else lay(p=>{x.fillStyle=fill;x.fill(p)});x.restore()},
    /* Name in der Schrift der App, weil er beliebige Zeichen haben kann */
    name(s,cx,y,z,q={}){x.save();x.globalAlpha*=q.a==null?1:q.a;x.translate(cx,y);x.scale(q.s==null?1:q.s,q.s==null?1:q.s);x.font=`900 ${z}px Nunito,ui-rounded,"SF Pro Rounded",Inter,system-ui,sans-serif`;x.textBaseline='alphabetic';const w=Math.min(x.measureText(s).width,q.max||300);x.textAlign='center';
      if(q.pill){x.fillStyle='#0a0718';x.beginPath();x.roundRect(-w/2-z*.75-4,-z*1.12-4,w+z*1.5+8,z*1.55+8,z);x.fill();x.fillStyle='#fff';x.beginPath();x.roundRect(-w/2-z*.75,-z*1.12,w+z*1.5,z*1.55,z);x.fill();x.fillStyle=q.pill;x.beginPath();x.roundRect(-w/2-z*.75+3,-z*1.12+3,w+z*1.5-6,z*1.55-6,z);x.fill()}
      x.lineJoin='round';x.lineWidth=q.lw||z*.24;x.strokeStyle=q.out||'rgba(10,7,24,.55)';x.strokeText(s,0,0,q.max||300);x.fillStyle=q.fill||'#fff';x.fillText(s,0,0,q.max||300);x.restore()},
    poly(p,c,a=1){x.save();x.globalAlpha*=a;x.fillStyle=c;x.beginPath();p.forEach(([u,v],i)=>i?x.lineTo(u,v):x.moveTo(u,v));x.closePath();x.fill();x.restore()},
    line(p,c,w){x.save();x.strokeStyle=c;x.lineWidth=w;x.lineJoin='miter';x.beginPath();p.forEach(([u,v],i)=>i?x.lineTo(u,v):x.moveTo(u,v));x.stroke();x.restore()},
    /* eigenes kleines Pfeil-Symbol */
    pfeil(cx,cy,z,on,c){x.save();x.translate(cx,cy);x.rotate(-.7);x.scale(z/40,z/40);x.lineJoin=x.lineCap='round';x.globalAlpha*=on?1:.35;const col=on?c:'#cfc8ff';x.strokeStyle='#0a0718';x.fillStyle=col;const d=()=>{x.beginPath();x.moveTo(20,0);x.lineTo(8,0);x.moveTo(-6,0);x.lineTo(-10,0)};d();x.lineWidth=8;x.stroke();const b=()=>{x.beginPath();x.roundRect(-6,-3.6,14,7.2,3);x.moveTo(-20,-9);x.lineTo(-9,0);x.lineTo(-20,9);x.lineTo(-16,0);x.closePath()};b();x.lineWidth=6;x.stroke();d();x.strokeStyle=on?'#fff':col;x.lineWidth=2.6;x.stroke();b();x.fill();x.restore()}};
  return o}
