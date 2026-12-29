/* Der Dartsman in 3D. Alle Maße stehen in den Einheiten der App-Figur (viewBox 200×250), S rechnet in Welt-Einheiten um. */
import * as T from 'three';
import {toon,ink,glow,C,canvasTex,mkCanvas,fillTex} from './stoff.js';
export const S=.06;const V=(x,y,z)=>new T.Vector3(x,y,z);
/* Schlauch entlang einer Kurve aus drei Punkten mit runden Enden */
export class Limb{constructor(mat,inkM,r=6.5){this.n=14;this.m=12;this.r=r*S;const N=(this.n+1)*(this.m+1),g=this.g=new T.BufferGeometry();this.p=new Float32Array(N*3);this.q=new Float32Array(N*3);const uv=new Float32Array(N*2),ix=[];
    for(let i=0;i<=this.n;i++)for(let j=0;j<=this.m;j++){const k=i*(this.m+1)+j;uv[k*2]=j/this.m;uv[k*2+1]=i/this.n;if(i<this.n&&j<this.m){const a=k,b=k+this.m+1;ix.push(a,a+1,b,b,a+1,b+1)}}
    g.setAttribute('position',new T.BufferAttribute(this.p,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(this.q,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix);
    this.o=new T.Group();[mat,inkM].forEach(m=>{const s=new T.Mesh(g,m);s.frustumCulled=false;this.o.add(s)})}
  set(a,b,c){const p=V(),t=V(),u=V(),w=V(),ref=V(.13,.31,.94);let k=0;
    for(let i=0;i<=this.n;i++){let s,off=0,rr=1,nt=0;if(i<4){const h=(i/3-1)*Math.PI/2;s=0;off=Math.sin(h);rr=Math.cos(h);nt=off}else if(i>this.n-4){const h=(1-(this.n-i)/3)*Math.PI/2;s=1;off=Math.sin(h);rr=Math.cos(h);nt=off}else s=(i-3)/(this.n-6);
      const e=1-s;p.set(0,0,0).addScaledVector(a,e*e).addScaledVector(b,2*e*s).addScaledVector(c,s*s);t.set(0,0,0).addScaledVector(a,-2*e).addScaledVector(b,2*e-2*s).addScaledVector(c,2*s).normalize();
      u.crossVectors(t,ref).normalize();w.crossVectors(t,u);p.addScaledVector(t,off*this.r);
      for(let j=0;j<=this.m;j++){const f=j/this.m*Math.PI*2,x=Math.cos(f),y=Math.sin(f);for(let q=0;q<3;q++){const n=u.getComponent(q)*x+w.getComponent(q)*y;this.p[k]=p.getComponent(q)+n*rr*this.r;this.q[k]=n*rr+t.getComponent(q)*nt;k++}}}
    this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}}
/* Stoffband (Schal, Umhang) */
export class Band{constructor(mat,n=18){this.n=n;const g=this.g=new T.BufferGeometry(),N=(n+1)*2;this.p=new Float32Array(N*3);this.q=new Float32Array(N*3);const uv=new Float32Array(N*2),ix=[];for(let i=0;i<=n;i++){uv.set([0,i/n,1,i/n],i*4);if(i<n)ix.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3)}
    g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('normal',new T.BufferAttribute(this.q,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix);this.o=new T.Mesh(g,mat);this.o.frustumCulled=false}
  /* f(s) liefert Mittelpunkt und halbe Breite als Vektor */
  set(f){for(let i=0;i<=this.n;i++){const[c,w]=f(i/this.n);this.p.set([c.x-w.x,c.y-w.y,c.z-w.z,c.x+w.x,c.y+w.y,c.z+w.z],i*6)}this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals()}}
/* Pfeil: Spitze im Ursprung, Schaft zeigt nach +z */
const lathe=(pts,seg=14)=>{const g=new T.LatheGeometry(pts.map(([r,z])=>new T.Vector2(r,z)),seg);g.rotateX(Math.PI/2);return g};
export function dartKit(fl,br){const flT=fillTex(fl,[0,0,12,12],64);
  const c=mkCanvas(128,128),x=c.getContext('2d'),t=canvasTex(c);t.ready=flT.ready.then(()=>{x.clearRect(0,0,128,128);x.beginPath();x.moveTo(0,118);x.lineTo(34,16);x.lineTo(112,16);x.quadraticCurveTo(122,16,120,28);x.lineTo(104,118);x.closePath();x.save();x.clip();x.drawImage(flT.image,0,0,128,128);x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.moveTo(50,0);x.lineTo(74,0);x.lineTo(40,128);x.lineTo(16,128);x.fill();x.restore();x.lineWidth=9;x.lineJoin='round';x.strokeStyle='#0a0718';x.stroke();t.needsUpdate=true});
  const brc=/^#/.test(br)?br:'#ffc800',M={tip:toon({c:'#dfe8ef',spec:1}),bar:toon({c:brc,spec:1}),sh:toon({c:'#2b2f38',spec:.6}),fl:toon({map:t,cut:1,side:T.DoubleSide,rim:0}),ink:ink(1)};
  const G={tip:lathe([[0,0],[.022,.05],[.036,.5],[.04,.62]],8),bar:lathe([[0,.6],[.07,.6],[.105,.72],[.1,.8],[.12,.82],[.1,.84],[.12,.9],[.1,.92],[.12,.98],[.1,1],[.12,1.06],[.1,1.08],[.12,1.14],[.1,1.16],[.115,1.3],[.08,1.44],[0,1.44]]),sh:lathe([[.05,1.42],[.045,1.75],[.06,1.8],[.05,2.55],[0,2.6]],8)};
  const fg=new T.PlaneGeometry(.62,.95);fg.rotateX(-Math.PI/2);fg.translate(.31,0,2.16);
  return{ready:t.ready,make(){const o=new T.Group();for(const k of['tip','bar','sh']){o.add(new T.Mesh(G[k],M[k]));o.add(new T.Mesh(G[k],M.ink))}for(let i=0;i<4;i++){const f=new T.Mesh(fg,M.fl);f.rotation.z=i*Math.PI/2+Math.PI/4;o.add(f)}return o}}}
/* ---------- Gesicht ---------- */
const FW=512;
export function face(x,ex,k,o){const g=o.gli;x.setTransform(1,0,0,1,0,0);x.fillStyle=g?'#04140a':o.ghost||'#fff';x.fillRect(0,0,FW,FW);x.lineCap='round';x.lineJoin='round';
  const I=o.iris,ink0=g?'#4dff7c':'#14101f';if(g){x.strokeStyle='rgba(43,255,106,.16)';x.lineWidth=4;for(let y=20;y<FW;y+=22){x.beginPath();x.moveTo(0,y);x.lineTo(FW,y);x.stroke()}}
  /* Schatten unter Mütze/Stirn wie im Anime */
  else{x.fillStyle='rgba(120,110,200,.28)';x.beginPath();x.moveTo(0,0);x.lineTo(512,0);x.lineTo(512,96);x.quadraticCurveTo(256,150,0,96);x.fill()}
  const L=(w,...p)=>{x.lineWidth=w;x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)x.lineTo(p[i],p[i+1]);x.stroke()},Q=(w,a,b,c,d,e,f)=>{x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(c,d,e,f);x.stroke()};
  const blush=a=>{if(g)return;x.fillStyle=`rgba(255,110,140,${a})`;for(const s of[-1,1]){x.beginPath();x.ellipse(256+s*150,318,44,30,0,0,7);x.fill();x.strokeStyle=`rgba(230,60,100,${a})`;for(let i=-1;i<2;i++)L(6,256+s*150+i*20+7,304,256+s*150+i*20-7,330)}};
  /* großes Anime-Auge: die senkrechten Striche der App, nur größer und mit Iris */
  const eye=(cx,h,w,look=0,glowK=0)=>{const y=232;x.save();x.beginPath();x.roundRect(cx-w,y-h,w*2,h*2,w);x.fillStyle=ink0;x.fill();if(h>30){x.clip();const gr=x.createLinearGradient(0,y-h,0,y+h);gr.addColorStop(0,'#07040f');gr.addColorStop(.45,I);gr.addColorStop(1,'#fff');x.fillStyle=g?'#4dff7c':gr;x.beginPath();x.ellipse(cx+look,y+8,w*.74,h*.8,0,0,7);x.fill();x.fillStyle=g?'#04140a':'#07040f';x.beginPath();x.ellipse(cx+look,y+4,w*.34,h*.42,0,0,7);x.fill();
      x.fillStyle='#fff';x.beginPath();x.ellipse(cx-w*.3+look,y-h*.45,w*.32,h*.2,-.3,0,7);x.fill();x.beginPath();x.arc(cx+w*.36+look,y+h*.38,w*.14,0,7);x.fill();if(glowK){x.globalAlpha=glowK;x.fillStyle=I;x.fillRect(cx-w,y-h,w*2,h*2);x.fillStyle='#fff';x.beginPath();x.ellipse(cx,y,w*.5,h*.6,0,0,7);x.fill();x.globalAlpha=1}}x.restore()};
  x.strokeStyle=ink0;const A=194,B=318;
  if(ex==='closed'){Q(17,A-44,236,A,268,A+42,236);Q(17,B-42,236,B,268,B+44,236);Q(12,A-38,168,A,158,A+36,172);Q(12,B-36,172,B,158,B+38,168);blush(.4);Q(13,232,352,256,360,280,352)}
  else if(ex==='calm'){eye(A,56,24);eye(B,56,24);blush(.5);Q(14,226,338,256,366,286,338)}
  else if(ex==='sharp'||ex==='fire'){const f=ex==='fire';eye(A,62,32,4,f?k:0);eye(B,62,32,-4,f?k:0);x.fillStyle=g?'#04140a':'#fff';x.beginPath();x.moveTo(A-70,130);x.lineTo(A-54,166);x.lineTo(A+54,212);x.lineTo(A+60,130);x.fill();x.beginPath();x.moveTo(B+70,130);x.lineTo(B+54,166);x.lineTo(B-54,212);x.lineTo(B-60,130);x.fill();L(20,A-52,164,A+44,206);L(20,B+52,164,B-44,206);L(24,A-50,120,A+36,152);L(24,B+50,120,B-36,152);blush(.3);if(f){x.fillStyle=ink0;x.beginPath();x.moveTo(212,338);x.quadraticCurveTo(256,326,300,338);x.quadraticCurveTo(296,372,256,374);x.quadraticCurveTo(216,372,212,338);x.fill();x.fillStyle=g?'#4dff7c':'#fff';x.fillRect(222,340,68,11)}else Q(14,228,352,262,346,288,340)}
  else if(ex==='shout'){eye(A,60,32);eye(B,60,32);x.fillStyle=g?'#04140a':'#fff';L(20,A-52,170,A+44,200);L(20,B+52,170,B-44,200);L(24,A-52,112,A+40,150);L(24,B+52,112,B-40,150);x.fillStyle=ink0;x.beginPath();x.moveTo(196,322);x.quadraticCurveTo(256,300,316,322);x.quadraticCurveTo(318,424,256,428);x.quadraticCurveTo(194,424,196,322);x.fill();x.fillStyle=g?'#1fd655':'#ff5a6e';x.beginPath();x.ellipse(256,404,38,22,0,0,7);x.fill();x.fillStyle='#fff';x.fillRect(214,320,84,14);blush(.45)}
  else if(ex==='joy'||ex==='wink'){L(20,A-42,252,A,204);L(20,A,204,A+42,252);if(ex==='joy'){L(20,B-42,252,B,204);L(20,B,204,B+42,252)}else eye(B,62,31);Q(15,A-38,146,A,126,A+38,140);Q(15,B-38,140,B,126,B+38,146);x.fillStyle=ink0;x.beginPath();x.moveTo(196,318);x.quadraticCurveTo(256,338,316,318);x.quadraticCurveTo(312,412,256,414);x.quadraticCurveTo(200,412,196,318);x.fill();x.fillStyle=g?'#1fd655':'#ff5a6e';x.beginPath();x.ellipse(256,392,40,20,0,0,7);x.fill();blush(.7);if(ex==='joy'&&!g){x.fillStyle='#8fdcff';for(const s of[-1,1]){x.beginPath();x.moveTo(256+s*114,236);x.quadraticCurveTo(256+s*146,276,256+s*120,286);x.quadraticCurveTo(256+s*94,276,256+s*114,236);x.fill()}}}
}
const lerp3=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export const mixPose=(a,b,k)=>{const o={};for(const n in P0)o[n]=lerp3(a[n]||P0[n],b[n]||P0[n],k);return o};
/* Grundhaltung wie in der App: Arme und Beine als X. [x, y, z] in App-Einheiten, x von der Mitte aus */
export const P0={hip:[0,150,0],sh:[0,122,0],hd:[0,61,0],hr:[0,0,0],hR:[56,84,0],eR:[27,112,0],hL:[-56,84,0],eL:[-27,112,0],fR:[44,226,0],kR:[23,186,3],fL:[-42,222,0],kL:[-21,186,3],dt:[0,-40,0]};
export class Dartsman{constructor(sk,col){const gli=this.gli=sk.fx.includes('fxg'),adm=this.adm=sk.fx.includes('fxa');this.root=new T.Group();this.b=new T.Group();this.root.add(this.b);
    const dark=!sk.fig,ft=dark?null:fillTex(sk.fig,[0,0,200,250],256);this.wait=[ft&&ft.ready];const bm=toon(dark?{c:'#27243a',spec:.7}:{map:ft,spec:.7}),im=ink(1.5);this.bm=bm;
    const mesh=(g,m,ik,p)=>{const o=new T.Mesh(g,m);(p||this.head).add(o);if(ik)(p||this.head).add(new T.Mesh(g,ik));return o};
    this.l={};for(const k of['aR','aL','gR','gL','sp']){this.l[k]=new Limb(bm,im,k==='sp'?7:6.5);this.b.add(this.l[k].o)}
    this.head=new T.Group();this.b.add(this.head);const hg=new T.SphereGeometry(38.5*S,40,28);hg.scale(1,1,.86);mesh(hg,bm,im);
    /* Gesicht: gewölbte Scheibe vorn */
    const fg=new T.SphereGeometry(39*S,36,18,0,Math.PI*2,0,Math.asin(27.5/38.5));fg.rotateX(Math.PI/2);{const p=fg.attributes.position,u=fg.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)/(56*S),.5+p.getY(i)/(56*S))}fg.scale(1,1,.87);
    this.fc=mkCanvas(FW,FW);this.fx=this.fc.getContext('2d');this.ft=canvasTex(this.fc);this.iris=col;this.fm=toon({map:this.ft,rim:0,flat:.62});mesh(fg,this.fm);
    const rg=new T.TorusGeometry(27.6*S,1.6*S,8,48);rg.translate(0,0,24.2*S);mesh(rg,bm);
    this.face('closed');
    /* Schal in der Spielerfarbe */
    const sc=this.sc=toon({c:col,side:T.DoubleSide,rim:.5}),si=ink(1.2);this.scarf=new T.Group();this.b.add(this.scarf);const tg=new T.TorusGeometry(15*S,7*S,10,26);tg.rotateX(Math.PI/2);tg.scale(1,1.05,1);mesh(tg,sc,si,this.scarf);const kg=new T.SphereGeometry(7.5*S,14,10);kg.translate(0,0,-19*S);mesh(kg,sc,si,this.scarf);
    this.t1=new Band(sc);this.t2=new Band(sc);this.root.add(this.t1.o,this.t2.o);
    if(adm||gli){const pc=mkCanvas(256,96),x=pc.getContext('2d');x.fillStyle=gli?'#04140a':'#ffc800';x.fillRect(0,0,256,96);x.lineWidth=14;x.strokeStyle=gli?'#2bff6a':'#7a4e00';x.strokeRect(0,0,256,96);x.save();x.scale(4,4);x.translate(-68,-107);x.lineWidth=2.9;x.lineCap=x.lineJoin='round';x.strokeStyle=gli?'#4dff7c':'#3c2a00';x.stroke(new Path2D('M75 125L79.5 113L84 125M76.7 121H82.3M88 113V125H89.5Q95.5 125 95.5 119T89.5 113ZM99.5 125V113L104.5 120L109.5 113V125M114 113V125M118.5 125V113L125 125V113'));x.restore();
      const g=new T.BoxGeometry(56*S,21*S,4*S);this.badge=new T.Group();this.b.add(this.badge);mesh(g,toon({map:canvasTex(pc),rim:0}),im,this.badge)}
    if(adm){this.cape=new Band(toon({c:'#e02a42',side:T.DoubleSide,rim:0,flat:.35}),14);this.root.add(this.cape.o);const g=new T.BoxGeometry(1,1,1),k=toon({c:'#10151c',spec:1}),bl=toon({c:'#12c2ff',glow:1});for(const s of[-1,1]){const o=mesh(g,k);o.scale.set(23*S,19*S,3*S);o.position.set(s*13.5*S,3.5*S,34*S);const p=mesh(g,bl);p.scale.set(8*S,2.4*S,1*S);p.position.set((s*13.5-4)*S,8*S,36*S);p.rotation.z=.5}const o=mesh(g,k);o.scale.set(60*S,4*S,3*S);o.position.set(0,11*S,33.5*S)}
    if(sk.cap){const ct=fillTex(sk.cap,[60,5,80,45],256);this.wait.push(ct.ready);const cm=toon({map:ct}),wh=toon({c:'#fff'}),cap=new T.Group();cap.rotation.x=-.16;this.head.add(cap);const d=new T.SphereGeometry(35*S,30,14,0,Math.PI*2,0,Math.PI/2);d.scale(1,.92,.96);d.translate(0,17*S,0);mesh(d,cm,im,cap);const r=new T.TorusGeometry(35.5*S,6*S,12,36);r.rotateX(Math.PI/2);r.scale(1,1,.94);r.translate(0,17*S,0);mesh(r,wh,im,cap);const p=new T.SphereGeometry(8.5*S,16,12);p.translate(0,52*S,0);mesh(p,cm,im,cap)}
    if(sk.crown){const g=new T.CylinderGeometry(36*S,33*S,1,60,1,true),p=g.attributes.position,cr=new T.Group();cr.rotation.x=-.14;cr.position.y=20*S;for(let i=0;i<p.count;i++){const up=p.getY(i)>0,a=Math.atan2(p.getZ(i),p.getX(i)),z=Math.abs(((a/(Math.PI*2)*6+.5+6)%1)-.5)*2;p.setY(i,up?(16+20*(1-z))*S:0)}g.computeVertexNormals();const gm=toon({c:'#ffc61a',side:T.DoubleSide,spec:1});this.head.add(cr);mesh(g,gm,im,cr);const r=new T.TorusGeometry(33.5*S,4.6*S,10,40);r.rotateX(Math.PI/2);r.translate(0,2*S,0);mesh(r,toon({c:'#ffe27a',spec:1}),im,cr);
      const bg=new T.SphereGeometry(4.6*S,12,10);for(let i=0;i<6;i++){const a=i/6*Math.PI*2,o=mesh(bg,toon({c:'#fff0a8',spec:1}),null,cr);o.position.set(Math.cos(a)*36*S,37*S,Math.sin(a)*36*S);const j=mesh(bg,toon({c:['#e5383b','#1cb0f6','#2fb344'][i%3],spec:1}),null,cr),b=a+Math.PI/6;j.position.set(Math.cos(b)*37*S,3*S,Math.sin(b)*37*S);j.scale.setScalar(.85)}}
    this.held=null;this.hand=new T.Group();this.b.add(this.hand);this.wind=V(0,0,1)}
  face(ex,k=1){const id=ex+Math.round(k*6);if(this.fid===id)return;this.fid=id;face(this.fx,ex,k,{iris:this.iris,gli:this.gli});this.ft.needsUpdate=true}
  /* Haltung p setzen; pos = Standpunkt der Füße, yaw = Blickrichtung (0 = +z) */
  pose(p,o={}){const f=(v)=>V(v[0]*S,(236-v[1])*S,v[2]*S),g=n=>f(p[n]||P0[n]);const t=o.t||0;
    this.root.position.set(...(o.pos||[0,0,0]));this.root.rotation.set(o.pitch||0,o.yaw||0,o.roll||0,'YXZ');this.root.scale.set(1/(o.sq||1)**.5,o.sq||1,1/(o.sq||1)**.5);
    const hip=g('hip'),sh=g('sh'),hd=g('hd'),nk=V().lerpVectors(sh,hd,.42);this.l.sp.set(hip,V().addVectors(hip,sh).multiplyScalar(.5),V().lerpVectors(sh,hd,.3));this.l.aR.set(sh,g('eR'),g('hR'));this.l.aL.set(sh,g('eL'),g('hL'));this.l.gR.set(hip,g('kR'),g('fR'));this.l.gL.set(hip,g('kL'),g('fL'));
    const r=p.hr||P0.hr;this.head.position.copy(hd);this.head.rotation.set(r[0],r[1],r[2],'YXZ');this.scarf.position.copy(nk);this.scarf.rotation.set(r[0]*.4,r[1]*.4,r[2]*.5);
    const dt=p.dt||P0.dt;this.hand.position.copy(g('hR'));this.hand.rotation.set(dt[1]*Math.PI/180,dt[0]*Math.PI/180,0,'YXZ');
    if(this.badge){this.badge.position.copy(sh).add(V(0,0,9*S));this.badge.position.y+=1*S}
    /* Schal und Umhang wehen in Windrichtung (in Figur-Koordinaten) */
    const w=o.wind||[.3,.15,-1],k=o.gust==null?1:o.gust,W=V(...w).normalize();[[this.t1,-1,1.05,0],[this.t2,1,.85,1.4]].forEach(([b,s,L,ph])=>b.set(q=>{const l=q*62*S*L*(.75+.25*k),wv=Math.sin(t*(5+3*k)-q*6+ph)*q*(5+7*k)*S,c=nk.clone().add(V(s*4*S,2*S,-17*S)).addScaledVector(W,l);c.y+=wv+q*q*(1-k)*-34*S;c.x+=Math.sin(t*4-q*5+ph)*q*5*S+s*q*7*S;const hw=(5+5*q)*S*(q>.97?.7:1);return[c,V(hw*.55,hw*.8,0)]}));
    if(this.cape)this.cape.set(q=>{const l=q*98*S,c=sh.clone().add(V(0,4*S,-9*S)).add(V(W.x*l*.22*k,-l*.86+W.y*l*.1*k,-l*(.2+.3*k)*q+Math.sin(t*6-q*5)*q*5*S));return[c,V((22+26*q)*S,Math.sin(t*5-q*4)*q*2*S,0)]})}
  /* Weltposition eines Punktes der Figur */
  at(v){this.root.updateMatrixWorld();return this.b.localToWorld(V(v[0]*S,(236-v[1])*S,v[2]*S))}}
