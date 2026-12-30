/* Der Dartsman: flach gezeichnet wie in der App (2D), aber mit Haltungen im Raum, damit er in die 3D-Kulisse passt. Alle Maße stehen in den Einheiten der App-Figur (viewBox 200×250), S rechnet in Welt-Einheiten um. */
import * as T from 'three';
import {toon,ink,glow,reg,env,C,canvasTex,mkCanvas,fillTex,svgTex,kontur,flach,kopf,vorn} from './stoff.js';
import {hutBewegt,funkeln} from './huete.js';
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
/* Flight wie in der App: Pfeilform mit nach hinten gezogenen Spitzen, zwei Flächen über Kreuz. Punkte [quer, längs] in App-Einheiten (Pfeil 15 lang, 20 breit) */
const FP=[[0,0],[10,15],[0,10],[-10,15]],FZ=1.52,FS=.074;
const stern=l=>{const m=reg(new T.ShaderMaterial({uniforms:{uT:env.uT},transparent:true,depthWrite:false,side:T.DoubleSide,
  /* Funkelstern: dreht sich immer zur Kamera; st = Größe und Verzögerung */
  vertexShader:'uniform float uT;attribute vec2 st;varying vec2 u;void main(){u=uv*2.-1.;float k=.5-.5*cos((uT-st.y)*3.6);vec4 v=modelViewMatrix*vec4(position,1.);v.xy+=u*st.x*k*length(modelMatrix[0].xyz);v.z+=.12;gl_Position=projectionMatrix*v;}',
  fragmentShader:'varying vec2 u;void main(){vec2 q=sqrt(abs(u));float d=q.x+q.y;if(d>1.)discard;gl_FragColor=vec4(mix(vec3(1.),vec3(1.,.82,.3),smoothstep(.72,.95,d)),1.);}'})),P=[],U=[],Q=[],I=[];
  l.forEach(([x,z,r,d],i)=>{for(const[a,b]of[[0,0],[1,0],[1,1],[0,1]]){P.push(x,0,z);U.push(a,b);Q.push(r,d)}I.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('st',new T.Float32BufferAttribute(Q,2));g.setIndex(I);return[g,m]};
export function dartKit(fl,br,fx=[],v){const flT=fillTex(fl,[0,0,20,15],320);
  const c=mkCanvas(320,240),x=c.getContext('2d'),t=canvasTex(c);t.ready=flT.ready.then(()=>{x.drawImage(flT.image,0,0);
    const p=new Path2D();FP.forEach(([a,b],i)=>p[i?'lineTo':'moveTo']((a+10)*16,b*16));p.closePath();x.save();x.clip(p);
    /* eine Hälfte heller, damit der Flight geknickt wirkt; dunkler Rand innen, damit er sich vom Hintergrund abhebt */
    x.fillStyle='rgba(255,255,255,.22)';x.fillRect(0,0,160,240);x.lineJoin='round';x.lineWidth=11;x.strokeStyle='rgba(10,7,24,.72)';x.stroke(p);x.restore();t.needsUpdate=true});
  const brc=/^#/.test(br)?br:'#ffc800',FL={map:t,side:T.DoubleSide,flat:1,rim:0},M={tip:toon({c:'#dfe8ef',spec:1}),bar:toon({c:brc,spec:1,rim:.4}),sh:toon({c:'#3a3f4a',spec:.6,rim:.4}),f1:toon(FL),f2:toon({...FL,c:'#d2d2de'}),ink:ink(1)};
  const G={tip:lathe([[0,0],[.022,.05],[.036,.5],[.04,.62]],8),bar:lathe([[0,.6],[.07,.6],[.105,.72],[.1,.8],[.12,.82],[.1,.84],[.12,.9],[.1,.92],[.12,.98],[.1,1],[.12,1.06],[.1,1.08],[.12,1.14],[.1,1.16],[.115,1.3],[.08,1.44],[0,1.44]]),sh:lathe([[.05,1.42],[.045,1.62],[.055,1.68],[.04,2.18],[0,2.22]],8)};
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(FP.flatMap(([a,b])=>[a*FS,0,FZ+b*FS]),3));fg.setAttribute('normal',new T.Float32BufferAttribute(FP.flatMap(()=>[0,1,0]),3));fg.setAttribute('uv',new T.Float32BufferAttribute(FP.flatMap(([a,b])=>[(a+10)/20,1-b/15]),2));fg.setIndex([0,1,2,0,2,3]);
  const X=[];/* Extras der Gold-Kollektion wie in dart(): Funkeln, Glanz, Kometenschweif */
  if(fx.includes('fxd'))X.push(stern([[.5,2.4,.3,0],[-.1,1,.24,.8],[-.5,2.3,.26,1.5],[.12,.45,.2,2.1]]));
  if(fx.includes('fxe'))X.push(stern([[.1,1.05,.28,.4],[-.4,2.3,.24,1.3]]));
  if(fx.includes('fxc')){const q=new T.PlaneGeometry(1,1);q.rotateX(-Math.PI/2);q.translate(0,0,.5);const m=glow({c:'#ffd23c',normal:1,fs:'float y=1.-u.y,x=abs(u.x-.5)*2.,w=(1.-y)*(.75+.12*sin(uT*17.+y*9.)),a=smoothstep(w,w*.55,x)*(1.-y);'});for(const r of[0,Math.PI/2]){const g=q.clone();g.scale(1.05,1,1.9);g.translate(0,0,2.05);g.rotateZ(r);X.push([g,m])}}
  if(v)for(const m of new Set([...Object.values(M),...X.map(a=>a[1])]))vorn(m,v);
  return{ready:t.ready,make(){const o=new T.Group();for(const k of['tip','bar','sh']){o.add(new T.Mesh(G[k],M[k]));o.add(new T.Mesh(G[k],M.ink))}for(let i=0;i<2;i++){const f=new T.Mesh(fg,i?M.f2:M.f1);f.rotation.z=i*Math.PI/2+Math.PI/4;o.add(f)}for(const[g,m]of X){const e=new T.Mesh(g,m);e.frustumCulled=false;o.add(e)}return o}}}
/* ---------- Gesicht ---------- */
const FW=512;
export function face(x,ex,k,o){const g=o.gli;x.setTransform(1,0,0,1,0,0);x.fillStyle=g?'#04140a':o.ghost||'#fff';x.fillRect(0,0,FW,FW);x.lineCap='round';x.lineJoin='round';
  const I=o.iris,ink0=g?'#4dff7c':'#14101f';if(g){x.strokeStyle='rgba(43,255,106,.16)';x.lineWidth=4;for(let y=20;y<FW;y+=22){x.beginPath();x.moveTo(0,y);x.lineTo(FW,y);x.stroke()}}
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
  if(o.adm){x.save();x.translate(256,256);x.scale(512/56,512/56);x.translate(-100,-61);x.strokeStyle=x.fillStyle='#10151c';x.lineWidth=4;x.stroke(new Path2D('M70 50H130'));const g=new Path2D('M74 49H98V56Q97 66 86 66T74 56ZM102 49H126V56Q125 66 114 66T102 56Z');x.lineWidth=2;x.fill(g);x.stroke(g);x.fillStyle='#12c2ff';x.fill(new Path2D('M79 53L85 53 80 60ZM107 53L113 53 108 60Z'));x.restore()}
}
const lerp3=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export const mixPose=(a,b,k)=>{const o={};for(const n in P0)o[n]=lerp3(a[n]||P0[n],b[n]||P0[n],k);return o};
/* Grundhaltung wie in der App: Arme und Beine als X. [x, y, z] in App-Einheiten, x von der Mitte aus */
export const P0={hip:[0,150,0],sh:[0,122,0],hd:[0,61,0],hr:[0,0,0],hR:[56,84,0],eR:[27,112,0],hL:[-56,84,0],eL:[-27,112,0],fR:[44,226,0],kR:[23,186,3],fL:[-42,222,0],kL:[-21,186,3],dt:[0,-40,0]};
export class Dartsman{constructor(sk,col){const gli=this.gli=sk.fx.includes('fxg'),adm=this.adm=sk.fx.includes('fxa');this.root=new T.Group();this.b=new T.Group();this.root.add(this.b);
    const ft=sk.fig?fillTex(sk.fig,[0,0,200,250],512):null,bild=this.bild={uAnk:{value:V(0,0,1)},uRo:{value:new T.Vector2(1,0)},uSk:{value:1/S}};if(ft)ft.wrapS=ft.wrapT=T.MirroredRepeatWrapping;this.wait=[ft&&ft.ready];const FL={flat:1,rim:0},bm=toon(ft?{map:ft,bild,...FL}:{c:'#1d1d1d',...FL}),ko=kontur(2.6);
    this.l={};for(const k of['aR','aL','gR','gL','sp']){if(k[0]==='a'){const v=this['v'+k[1]]={value:0};this.l[k]=new Limb(vorn(toon(ft?{map:ft,bild,...FL}:{c:'#1d1d1d',...FL}),v,1),vorn(kontur(2.6),v,1,1),6.5)}else this.l[k]=new Limb(bm,ko,6.5);this.b.add(this.l[k].o)}
    /* Kopf und alles daran: flache Bilder, die immer zur Kamera zeigen */
    this.dir=new T.Group();this.b.add(this.dir);this.head=new T.Group();this.b.add(this.head);this.fc=mkCanvas(FW,FW);this.fx=this.fc.getContext('2d');this.ft=canvasTex(this.fc);this.iris=col;
    const k=this.km=kopf(this.ft,ft,'#1d1d1d',bild),dg=new T.CircleGeometry(38.5,64),d=new T.Mesh(dg,k);this.head.add(d);{const g=new T.TorusGeometry(37.5,1,6,64);this.head.add(new T.Mesh(g,ko))}
    const tafel=(t,vb,z,p=this.head)=>{const g=new T.PlaneGeometry(vb[2],vb[3]);g.translate(vb[0]+vb[2]/2-100,61-vb[1]-vb[3]/2,z);const o=new T.Group();o.add(new T.Mesh(g,flach(t)),new T.Mesh(g,flach(t,1)));p.add(o);this.wait.push(t.ready);return o};
    const hb=this.hb=hutBewegt(sk);if(hb)this.hut=tafel(hb.tex,hb.vb,.6);
    else if(sk.cap){const id=/#([\w-]+)/.exec(sk.cap);this.hut=tafel(svgTex(`<circle cx="100" cy="11" r="7.5" fill="${sk.cap}" stroke="#fff" stroke-width="4"/><path d="M68 44C66 20 80 15 100 15S134 20 132 44Z" fill="${sk.cap}" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><rect x="63" y="38" width="74" height="11" rx="5.500" fill="#fff" stroke="#d5dbe0" stroke-width="1"/><path d="M70 43.500H130" stroke="#aab4bb" stroke-width="2" stroke-dasharray="3 4"/>`,[56,-3,88,58],704,id?[id[1]]:[]),[56,-3,88,58],.6)}
    this.fu=funkeln(sk);if(this.fu)this.hut.add(this.fu.o);
    this.face('closed');
    /* Schal in der Spielerfarbe */
    const sc=toon({c:col,side:T.DoubleSide,...FL});this.scarf=new T.Group();this.b.add(this.scarf);const tg=new T.TorusGeometry(13*S,5.5*S,10,26);tg.rotateX(Math.PI/2);this.scarf.add(new T.Mesh(tg,sc),new T.Mesh(tg,ko));this.t1=new Band(sc);this.t2=new Band(sc);this.root.add(this.t1.o,this.t2.o);
    if(adm||gli){this.badge=new T.Group();this.b.add(this.badge);const c=gli?['#04140a','#2bff6a','#4dff7c',3]:['#ffc800','#7a4e00','#3c2a00',8];tafel(svgTex(`<rect x="68" y="107" width="64" height="24" rx="${c[3]}" fill="${c[0]}" stroke="${c[1]}" stroke-width="3"/><path d="M75 125L79.500 113L84 125M76.700 121H82.300M88 113V125H89.500Q95.500 125 95.500 119T89.500 113ZM99.500 125V113L104.500 120L109.500 113V125M114 113V125M118.500 125V113L125 125V113" fill="none" stroke="${c[2]}" stroke-width="2.700" stroke-linecap="round" stroke-linejoin="round"/>`,[62,101,76,36],512),[62,101,76,36],0,this.badge);this.badge.children[0].children[0].geometry.translate(0,58,0);this.vB={value:0};this.badge.children[0].children.forEach((m,i)=>vorn(m.material,this.vB,0,0))}
    if(adm){this.cape=new Band(toon({c:'#e02a42',side:T.DoubleSide,...FL}),14);this.root.add(this.cape.o)}
    this.hand=new T.Group();this.b.add(this.hand)}
  /* vor jedem Zeichnen: Kopf und Schild zur Kamera drehen, Blickrichtung in Bildkoordinaten */
  flat(cam){const q=new T.Quaternion(),w=new T.Quaternion(),ci=cam.quaternion.clone().invert(),u=V();this.root.updateMatrixWorld(true);cam.updateMatrixWorld();
    this.dir.getWorldQuaternion(w);const f=V(0,0,1).applyQuaternion(w),up=V(0,1,0).applyQuaternion(w).applyQuaternion(ci),hp=this.head.getWorldPosition(u),to=V().subVectors(cam.position,hp).normalize();
    /* Richtung relativ zur Sichtlinie auf den Kopf, nicht zur Bildmitte */
    const rx=V(1,0,0).applyQuaternion(cam.quaternion);rx.addScaledVector(to,-rx.dot(to)).normalize();const ry=V().crossVectors(to,rx),dx=f.dot(rx),dy=f.dot(ry),dz=f.dot(to);
    let a=Math.atan2(-up.x,up.y);if(Math.hypot(up.x,up.y)<.25)a=0;const c=Math.cos(-a),s=Math.sin(-a);this.km.uniforms.uD.value.set(dx*c-dy*s,dx*s+dy*c,dz);
    const stell=(o,roll,z)=>{o.parent.getWorldQuaternion(q).invert();o.quaternion.copy(q).multiply(cam.quaternion).multiply(w.setFromAxisAngle(V(0,0,1),roll));o.scale.setScalar(S)};stell(this.head,a);
    if(this.vB)this.vB.value=dz>.55?4.6:0;this.vR.value=4*Math.min(1,Math.max(0,(dz+.45)/.2));this.vL.value=dz>.55?4:0;
    /* Füllung an der Schulter festmachen und mit der Figur mitneigen */
    this.root.getWorldQuaternion(w);const ru=V(0,1,0).applyQuaternion(w).applyQuaternion(ci),rl=Math.hypot(ru.x,ru.y),B=this.bild;if(rl>.25)B.uRo.value.set(ru.y/rl,-ru.x/rl);else B.uRo.value.set(1,0);
    const an=this.b.localToWorld(u.copy(this.schulter)).applyMatrix4(cam.matrixWorldInverse),az=Math.max(.5,-an.z);B.uAnk.value.set(an.x,an.y,az);
    /* Die Mütze sitzt fest mittig auf dem Kopf (keine Verschiebung mit der Blickrichtung), nur ihr Muster bewegt sich */
    if(this.root.visible){if(this.hb)this.hb.set(this.t);if(this.fu)this.fu.set(this.t)}
    if(this.badge){stell(this.badge,a);this.badge.visible=dz>-.1}}
  face(ex,k=1){const id=ex+Math.round(k*6);if(this.fid===id)return;this.fid=id;face(this.fx,ex,k,{iris:this.iris,gli:this.gli,adm:this.adm});this.ft.needsUpdate=true}
  /* Haltung p setzen; pos = Standpunkt der Füße, yaw = Blickrichtung (0 = +z) */
  pose(p,o={}){const t=this.t=o.t||0,at=o.atem==null?1:o.atem,A1=Math.sin(t*4.19),A2=Math.sin(t*4.19-.9),A3=Math.sin(t*4.19-1.7),AT={hd:[A2*.8,A2*1.7,0],sh:[0,A1*1.3,0],hip:[0,A1*.7,0],hR:[A3*1.2,A3*2.4,0],eR:[A2*1.4,A2*1.6,0],hL:[-A3*1.4,A3*2.8,0],eL:[-A2*1.4,A2*1.8,0]};const f=(v)=>V(v[0]*S,(236-v[1])*S,v[2]*S),g=n=>{const q=p[n]||P0[n],d=AT[n];return f(d?[q[0]+d[0]*at,q[1]+d[1]*at,q[2]]:q)};
    this.root.position.set(...(o.pos||[0,0,0]));this.root.rotation.set(o.pitch||0,o.yaw||0,o.roll||0,'YXZ');this.root.scale.set(1/(o.sq||1)**.5,o.sq||1,1/(o.sq||1)**.5);
    const hip=g('hip'),sh=g('sh'),hd=g('hd'),nk=V().lerpVectors(sh,hd,.42);this.schulter=sh;this.l.sp.set(hip,V().addVectors(hip,sh).multiplyScalar(.5),V().lerpVectors(sh,hd,.3));this.l.aR.set(sh,g('eR'),g('hR'));this.l.aL.set(sh,g('eL'),g('hL'));this.l.gR.set(hip,g('kR'),g('fR'));this.l.gL.set(hip,g('kL'),g('fL'));
    const r=p.hr||P0.hr;this.head.position.copy(hd);this.dir.rotation.set(r[0],r[1],r[2],'YXZ');this.scarf.position.copy(nk);this.scarf.rotation.set(r[0]*.4,r[1]*.4,r[2]*.5);
    const dt=p.dt||P0.dt;this.hand.position.copy(g('hR'));this.hand.rotation.set(dt[1]*Math.PI/180,dt[0]*Math.PI/180,0,'YXZ');
    if(this.badge)this.badge.position.copy(sh).add(V(0,3*S,14*S));
    /* Schal und Umhang wehen in Windrichtung (in Figur-Koordinaten) */
    const w=o.wind||[.3,.15,-1],k=o.gust==null?1:o.gust,W=V(...w).normalize();[[this.t1,-1,1.05,0],[this.t2,1,.85,1.4]].forEach(([b,s,L,ph])=>b.set(q=>{const l=q*62*S*L*(.75+.25*k),wv=Math.sin(t*(5+3*k)-q*6+ph)*q*(5+7*k)*S,c=nk.clone().add(V(s*4*S,2*S,-17*S)).addScaledVector(W,l);c.y+=wv+q*q*(1-k)*-34*S;c.x+=Math.sin(t*4-q*5+ph)*q*5*S+s*q*7*S;const hw=(5+5*q)*S*(q>.97?.7:1);return[c,V(hw*.55,hw*.8,0)]}));
    if(this.cape)this.cape.set(q=>{const l=q*98*S,c=sh.clone().add(V(0,4*S,-9*S)).add(V(W.x*l*.22*k,-l*.86+W.y*l*.1*k,-l*(.2+.3*k)*q+Math.sin(t*6-q*5)*q*5*S));return[c,V((22+26*q)*S,Math.sin(t*5-q*4)*q*2*S,0)]})}
  /* Weltposition eines Punktes der Figur */
  at(v){this.root.updateMatrixWorld();return this.b.localToWorld(V(v[0]*S,(236-v[1])*S,v[2]*S))}}
