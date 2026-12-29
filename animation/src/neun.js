/* 9-Darter-Szene für Dartsman. Jedes Bild hängt nur von der Zeit t (Sekunden) ab, deshalb lässt sie sich auch Bild für Bild als Video ausgeben.
   Takt: 160 Schläge je Minute, 1 Schlag = 0,375 s. Die Musik (neun.mp3) ist auf dieselben Zeiten gebaut (siehe musik.py). */
import * as T from 'three';
import {toon,ink,glow,C,env,mats,panel,reg} from './stoff.js';
import {Dartsman,P0,mixPose,dartKit,S,Band} from './figur.js';
import {board,bed,hitAt,arena,sky,cloudTex,parts,quad,FS,R} from './welt.js';
import {ebene,glyph} from './schrift.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),FY=-11,CZ=26;
const cl=(x,a=0,b=1)=>Math.min(1,Math.max(0,(x-a)/(b-a))),eo=x=>1-(1-x)**3,ei=x=>x*x*x,eio=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2,bk=x=>{const c=1.9;return 1+(c+1)*(x-1)**3+c*(x-1)**2},mx=(a,b,k)=>a+(b-a)*k,rn=i=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)};
export const END=34.5,REL=[6.5,8,9.1,11,11.75,12.5,15.6,17,21.1],HIT=[7.125,8.625,9.75,11.25,12,12.75,16.125,17.625,24];
const dn=d=>d.n===25?(d.m===2?'BULL':'25'):!d.n?'0':(d.m===3?'T':d.m===2?'D':'')+d.n;
/* Haltungen (App-Einheiten) */
const Q={
  bow:{hd:[0,64,8],hr:[.34,0,0],hR:[16,104,34],eR:[38,134,14],hL:[-13,108,33],eL:[-38,134,12],fR:[26,226,8],kR:[17,188,8],fL:[-26,226,-6],kL:[-17,188,2],dt:[0,-62,0]},
  stand:{hd:[0,61,2],hR:[42,170,10],eR:[38,140,-4],hL:[-42,172,8],eL:[-38,140,-4],fR:[30,226,14],kR:[20,186,12],fL:[-30,226,-14],kL:[-20,186,-2],dt:[0,20,0]},
  aim:{hd:[2,62,6],hr:[.04,-.12,.06],hip:[0,151,-3],hR:[19,86,42],eR:[36,128,30],hL:[-46,140,-34],eL:[-34,118,-12],fR:[16,226,34],kR:[12,184,26],fL:[-28,226,-34],kL:[-16,190,-8]},
  back:{hd:[-3,64,-2],hr:[-.06,-.16,.1],hip:[0,152,-9],hR:[30,68,-2],eR:[42,116,24],hL:[-40,104,40],eL:[-36,126,16],fR:[17,226,34],kR:[12,184,24],fL:[-28,226,-34],kL:[-15,192,-16]},
  rel:{hd:[4,66,17],hr:[.12,-.05,-.06],hip:[0,151,8],hR:[13,76,82],eR:[24,112,40],hL:[-52,150,-46],eL:[-38,124,-20],fR:[17,226,34],kR:[14,186,34],fL:[-28,222,-40],kL:[-14,188,-12]},
  fol:{hd:[5,70,22],hr:[.2,0,-.08],hip:[0,153,11],hR:[2,112,86],eR:[22,110,52],hL:[-50,158,-52],eL:[-38,128,-24],fR:[17,226,36],kR:[14,188,38],fL:[-26,214,-46],kL:[-12,186,-14]},
  tuck:{hd:[0,72,10],hr:[.3,0,0],hip:[0,150,0],hR:[30,96,-12],eR:[42,122,16],hL:[-36,120,34],eL:[-38,130,10],fR:[20,176,26],kR:[20,140,40],fL:[-20,184,8],kL:[-22,146,36]},
  airB:{hd:[-3,60,-6],hr:[-.12,-.1,.1],hip:[0,150,6],hR:[36,58,-34],eR:[46,104,-6],hL:[-34,92,52],eL:[-36,120,28],fR:[24,196,-36],kR:[20,176,10],fL:[-28,214,-26],kL:[-20,178,8]},
  airR:{hd:[4,66,14],hr:[.2,0,-.1],hip:[0,150,-4],hR:[10,92,84],eR:[24,102,50],hL:[-54,138,-40],eL:[-40,116,-18],fR:[26,222,-30],kR:[20,190,6],fL:[-34,190,-40],kL:[-20,176,14]},
  X:P0,
  star:{hd:[0,58,2],hr:[-.12,0,0],hR:[62,62,6],eR:[36,96,4],hL:[-62,62,6],eL:[-36,96,4],fR:[58,214,0],kR:[32,176,8],fL:[-56,214,0],kL:[-32,176,8]},
  fist:{hd:[-3,61,2],hr:[-.05,0,.1],hR:[34,14,16],eR:[52,84,4],hL:[-46,146,14],eL:[-58,112,2],fR:[36,226,6],kR:[22,186,10],fL:[-34,226,-4],kL:[-22,186,6],dt:[0,-90,0]},
  look:{hd:[4,66,6],hr:[.3,.35,.1],hR:[30,108,34],eR:[46,138,10],hL:[-46,164,4],eL:[-40,138,-8],fR:[32,226,12],kR:[22,186,10],fL:[-30,226,-12],kL:[-20,186,0],dt:[0,-66,0]},
  luft:{hd:[0,55,-3],hr:[.02,0,0],sh:[0,116,-2],hR:[50,158,-6],eR:[46,130,-14],hL:[-52,158,-6],eL:[-46,130,-14],fR:[32,226,12],kR:[21,186,8],fL:[-32,226,-12],kL:[-21,186,0],dt:[0,20,0]},
  pull:{hd:[-2,68,6],hr:[.14,0,.04],hip:[0,156,-2],hR:[44,84,30],eR:[56,120,6],hL:[-40,136,26],eL:[-56,118,4],fR:[36,226,6],kR:[26,190,16],fL:[-34,226,-4],kL:[-26,190,14],dt:[0,-90,0]},
  dA:{hd:[-9,62,4],hr:[0,-.12,.2],hip:[7,154,0],hR:[58,44,8],eR:[46,94,4],hL:[-40,140,22],eL:[-52,112,0],fR:[34,226,4],kR:[30,188,14],fL:[-36,226,0],kL:[-20,184,8]},
  dB:{hd:[9,62,4],hr:[0,.12,-.2],hip:[-7,154,0],hR:[40,140,22],eR:[52,112,0],hL:[-58,44,8],eL:[-46,94,4],fR:[36,226,0],kR:[20,184,8],fL:[-34,226,4],kL:[-30,188,14]},
  peace:{hd:[4,62,6],hr:[.02,-.08,-.14],hR:[48,74,32],eR:[46,118,18],hL:[-44,146,14],eL:[-60,116,0],fR:[30,226,10],kR:[20,186,12],fL:[-36,226,-4],kL:[-22,186,6]}};
const seq=(t,...k)=>{let i=0;while(i<k.length-1&&t>=k[i+1][0])i++;if(i===k.length-1)return k[i][1];const a=k[i],b=k[i+1],u=cl(t,a[0],b[0]);return mixPose(a[1],b[1],(b[2]||eio)(u))};
/* Wurf mit Loslassen bei r */
const QV=mixPose(Q.aim,Q.back,-.35),QT=mixPose(Q.aim,Q.back,1.35),QF=mixPose(Q.rel,Q.fol,1.45);
const wurf=(t,r,w=.5)=>seq(t,[r-w,Q.aim],[r-w*.72,QV,eio],[r-.13,Q.back,eio],[r-.06,QT,eo],[r,Q.rel,ei],[r+.09,QF,eo],[r+.3,Q.fol,eio],[r+.9,mixPose(Q.fol,Q.aim,.35),eio]);
/* Gehen: Phase f (1 = zwei Schritte), k = Stärke */
const geh=(f,k=1)=>{const a=f*6.2832,s=Math.sin(a),c=Math.cos(a),up=x=>Math.max(0,x),b=Math.abs(c)*3*k,n=(p,d)=>p.map((v,i)=>v+d[i]*k);
  return{...P0,...Q.stand,hip:n([0,151,0],[s*2,-b,0]),sh:n([0,122,2],[s*1.5,-b,4]),hd:n([0,61,2],[s*4,-b*1.3,7]),hr:[.05*k,.08*s*k,-.05*s*k],
    fR:n([14,226,0],[0,-up(c)*17,s*40]),kR:n([15,188,6],[0,-up(c)*9,s*20+up(c)*16]),fL:n([-14,226,0],[0,-up(-c)*17,-s*40]),kL:n([-15,188,6],[0,-up(-c)*9,-s*20+up(-c)*16]),
    hR:n([40,168,8],[0,-up(-s)*10,-s*30]),eR:n([37,140,-4],[0,0,-s*14]),hL:n([-42,168,8],[0,-up(s)*10,s*34]),eL:n([-38,140,-4],[0,0,s*16])}};
/* Manga-Felder: Ecken in Anteilen des Bildes (y von oben) und Zeitpunkt des Hereinfahrens */
const FELD=[{t:10.5,d:-1,p:[[0,0],[1,0],[1,.26],[0,.34]]},{t:10.68,d:1,p:[[0,.352],[1,.272],[1,.69],[0,.62]]},{t:10.86,d:-1,p:[[0,.632],[1,.702],[1,1],[0,1]]}];
const POST=`uniform sampler2D uI,uB;uniform vec2 uR;uniform float uT,uCA,uRB,uFL,uVi,uSat,uCon,uInk,uFlash,uBl,uDot,uRed,uFade;uniform vec2 uFC;uniform vec3 uFK,uFlC;varying vec2 u;
float h(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
void main(){vec2 d=u-uFC;vec3 c;if(uRB>.001){c=vec3(0.);for(int i=0;i<8;i++){vec2 q=u-d*uRB*(float(i)/8.);c+=texture2D(uI,q).rgb;}c/=8.;}else if(uCA>.0001){vec2 o=d*uCA;c=vec3(texture2D(uI,u+o).r,texture2D(uI,u).g,texture2D(uI,u-o).b);}else c=texture2D(uI,u).rgb;
 c+=texture2D(uB,u).rgb*uBl;float l=dot(c,vec3(.3,.59,.11));float red=smoothstep(.7,.78,c.r-max(c.g,c.b))*uRed;c=mix(vec3(l),c,max(uSat,red));c=mix(vec3(l)*uCon+.5-.5*uCon,(c-.5)*uCon+.5,max(uSat,red)>.0?1.:0.);
 vec2 a=d*vec2(uR.x/uR.y,1.);float r=length(a)*1.6;
 if(uDot>0.){vec2 g=gl_FragCoord.xy/uR.y*150.;g=mat2(.707,.707,-.707,.707)*g;float s=length(fract(g)-.5);float ll=dot(c,vec3(.3,.59,.11));c=mix(c,c*.72,uDot*smoothstep(.03,-.03,s-.42*(1.-smoothstep(.0,.42,ll))));}
 if(uInk>0.){float k=smoothstep(.36,.4,l);c=mix(c,mix(vec3(.04,.03,.09),vec3(1.),k),uInk);}
 if(uFL>0.){float g=(atan(a.y,a.x)/6.28318+.5),sd=floor(uT*12.);float m=0.;for(int i=0;i<2;i++){float N=90.+float(i)*70.,id=floor(g*N),v=h(id+sd*17.+float(i)*300.),w=abs(fract(g*N)-.5)*2.;float st=mix(1.25,.42,uFL)+v*.55;m=max(m,step(.42,h(id*3.1+sd))*smoothstep(0.,.03,(r-st)*.35-w*.12*(1.+v))*smoothstep(1.,.5,w));}c=mix(c,uFK,m);}
 c*=1.-uVi*smoothstep(.45,1.5,r);c=mix(c,uFlC,uFlash);gl_FragColor=vec4(c*uFade,1.);}`;
export async function create(host,o){
  const gl=host.querySelector('canvas.g'),tx=host.querySelector('canvas.t');T.ColorManagement.enabled=false;mats.length=0;
  const r=new T.WebGLRenderer({canvas:gl,antialias:false,alpha:false,powerPreference:'high-performance',stencil:true});r.outputColorSpace=T.LinearSRGBColorSpace;r.autoClear=false;r.setClearColor(0,1);
  const E=ebene(tx),scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,600);let W=1,H=1,dpr=1,q=1;
  const D=o.darts.slice(0,9),val=D.map(d=>d.n*d.m),rest=D.map((_,i)=>501-val.slice(0,i+1).reduce((a,b)=>a+b,0)),col=o.col||'#2fb344';
  /* ---- Inhalt ---- */
  const clouds=cloudTex(r),sk=sky(clouds.texture);scene.add(sk.o);const A=arena();scene.add(A.o);const bd=board(glyph);scene.add(bd);
  const man=new Dartsman(o.skin,col);scene.add(man.root);const kit=dartKit(o.skin.dfl,o.skin.dbr),darts=D.map(()=>{const d=kit.make();scene.add(d);return d});const vB={value:0},kitB=dartKit(o.skin.dfl,o.skin.dbr,vB);let fest=false;const big=kitB.make();scene.add(big);
  const hp=D.map((d,i)=>hitAt(d,i%3));const beds=D.map(d=>{const m=new T.Mesh(bed(d),glow({c:'#ffd23f',a:0}));scene.add(m);return m});
  const ring=[0,1,2].map(i=>{const m=quad(FS.ring,['#fff','#ffc800','#6fe0ff'][i]);scene.add(m);return m}),star=quad(FS.star,'#fff',{depth:false}),halo=quad(FS.halo,'#ffd76a'),aura=quad(FS.aura,'#7ad7ff'),aura2=quad(FS.aura,'#fff');scene.add(star,halo,aura,aura2);
  const spark=parts(60),petal=parts(90,{flat:1,normal:1,fs:'vec2 e=(u-.5)*2.;e.y*=1.5;float n=length(e-vec2(0.,.0));float a=step(n,1.-.35*step(abs(e.x)*1.2,e.y-.55));'}),mote=parts(70);scene.add(spark.o,petal.o,mote.o);petal.col(i=>['#ffb3d1','#ff8fbf','#ffd6e6'][i%3]);spark.col(i=>['#ffe27a','#fff','#ff9600'][i%3]);
  const conf=parts(130,{flat:1,normal:1,fs:'float a=1.;'});conf.col(i=>['#2fb344','#e5383b','#ffc800','#1cb0f6','#ff5fb2',col][i%6]);scene.add(conf.o);
  /* zwei Lichtbänder um den letzten Pfeil */
  const rib=[0,1].map(i=>{const n=70,g=new T.PlaneGeometry(1,1,1,n),m=glow({c:['#ffd23f','#59e1ff'][i],decl:'',fs:'float a=smoothstep(0.,.5,1.-abs(u.x-.5)*2.)*smoothstep(0.,.25,u.y)*smoothstep(1.,.93,u.y);a+=smoothstep(.45,.8,1.-abs(u.x-.5)*2.)*a;'}),h=new T.Mesh(g,m);h.frustumCulled=false;scene.add(h);return{h,g,n}});
  const comet=new T.Mesh(new T.ConeGeometry(1,1,24,1,true),glow({c:'#ffe9a8',fs:'float n=ns(vec2(u.x*14.,u.y*5.+uT*9.));float a=pow(1.-u.y,1.2)*smoothstep(0.,.1,u.y)*(.35+.65*step(.45,n))*.8;'}));scene.add(comet);
  const ped=new T.Group();{const b=board(glyph);b.rotation.x=-Math.PI/2;b.scale.setScalar(2.1);ped.add(b)}scene.add(ped);
  await Promise.race([Promise.all([kit.ready,kitB.ready,...man.wait]),new Promise(k=>setTimeout(k,2500))]);
  /* ---- Nachbearbeitung ---- */
  const opt={depthBuffer:true,stencilBuffer:true,samples:4,generateMipmaps:false},rt=new T.WebGLRenderTarget(4,4,opt),b1=new T.WebGLRenderTarget(4,4,{depthBuffer:false}),b2=b1.clone();
  const U={uI:{value:rt.texture},uB:{value:b1.texture},uR:{value:new T.Vector2()},uT:{value:0},uFC:{value:new T.Vector2(.5,.5)},uFK:{value:C('#fff')},uFlC:{value:C('#fff')}};for(const k of['uCA','uRB','uFL','uVi','uSat','uCon','uInk','uFlash','uBl','uDot','uRed','uFade'])U[k]={value:0};
  const qs=new T.Scene(),qc=new T.Camera(),qm=new T.Mesh(new T.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',M=(f,un)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:f,uniforms:un,depthTest:false,depthWrite:false}),
    post=M(POST,U),bright=M('uniform sampler2D i;varying vec2 u;void main(){vec3 c=texture2D(i,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.93,1.,l)*smoothstep(-.05,.25,l-min(c.r,min(c.g,c.b))+.12),1.);}',{i:{value:rt.texture}}),blur=M('uniform sampler2D i;uniform vec2 d;varying vec2 u;void main(){vec3 c=texture2D(i,u).rgb*.2;for(int k=1;k<5;k++){float w=.19-.036*float(k);c+=(texture2D(i,u+d*float(k)).rgb+texture2D(i,u-d*float(k)).rgb)*w;}gl_FragColor=vec4(c,1.);}',{i:{value:null},d:{value:new T.Vector2()}});
  const pass=(m,t)=>{qm.material=m;r.setRenderTarget(t);r.render(qs,qc)};
  /* Schablonen für die Manga-Felder */
  const ms=new T.Scene(),mk=FELD.map((f,i)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(12),3));g.setIndex([0,2,1,0,3,2]);const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}',colorWrite:false,depthTest:false,depthWrite:false,side:T.DoubleSide,stencilWrite:true,stencilRef:i+1,stencilZPass:T.ReplaceStencilOp}));m.frustumCulled=false;ms.add(m);return m});
  function resize(w,h,d){W=w;H=h;dpr=d||Math.min(window.devicePixelRatio||1,2);const p=dpr*q;r.setPixelRatio(1);r.setSize(Math.round(w*p),Math.round(h*p),false);const a=Math.round(w*p),b=Math.round(h*p);rt.setSize(a,b);b1.setSize(a>>2,b>>2);b2.setSize(a>>2,b>>2);U.uR.value.set(a,b);E.size(w,h,dpr)}
  /* ---- Kamera ---- */
  const cp=V(0,0,0),cq=V(0,0,0);let shX=0,shY=0;
  function view(p,l,f,roll=0,asp=W/H){cam.position.copy(p);cam.up.set(0,1,0);cam.lookAt(l);cam.rotateZ(roll);cam.position.x+=shX;cam.position.y+=shY;const ref=.6,th=Math.tan(f*Math.PI/360);cam.fov=2*Math.atan(asp<ref?Math.min(th*ref/asp,th*1.35):th)*180/Math.PI;cam.aspect=asp;cam.updateProjectionMatrix();env.uPx.value=.0036*(asp<1?1:1.1)}
  const bill=(m,p,s,a,sy)=>{m.visible=a>0;if(!m.visible)return;m.position.copy(p);m.scale.set(s,sy||s,1);m.quaternion.copy(cam.quaternion);m.material.uniforms.uA.value=a};
  /* Pfeil an p, Spitze zeigt in Richtung dir */
  const ZZ=V(0,0,1),tq=new T.Quaternion();const put=(d,p,dir,roll=0,s=1)=>{d.visible=true;d.position.copy(p);d.quaternion.setFromUnitVectors(ZZ,cq.copy(dir).normalize().negate());d.quaternion.multiply(tq.setFromAxisAngle(ZZ,roll));d.scale.setScalar(s)};
  const stick=(i)=>V([.1,-.12,.03][i%3],-.16+[.02,-.05,-.1][i%3],-1);
  const relP=[],tip=V(0,0,0);
  const grip=(d,yaw=0,s=1)=>{fest=d===big;man.root.updateMatrixWorld();man.hand.getWorldPosition(tip);const dir=V(0,0,1).applyQuaternion(man.hand.getWorldQuaternion(tq.clone()));put(d,tip.clone().addScaledVector(dir,1.15*s),dir,0,s)};
  const POSN=V(0,FY,CZ);let shake=0;
  const fl=(i,t)=>{const u=cl(t,REL[i],HIT[i]);return u};
  /* ---- ein Bild ---- */
  const std=()=>{fest=false;spur.o.visible=false;env.uTint.value.set('#ffffff');env.uShade.value.set('#6c5cc4');env.uRim.value.set('#6fd6ff');env.uRimP.value=.9;env.uL.value.set(.4,.8,.6).normalize();env.uRD.value.set(-.6,.5,-.6).normalize();env.uOut.value.set('#0a0718');
    Object.assign(U.uCA,{value:0});U.uRB.value=0;U.uFL.value=0;U.uVi.value=.45;U.uSat.value=1.06;U.uCon.value=1;U.uInk.value=0;U.uFlash.value=0;U.uFlC.value.set('#fff');U.uFK.value.set('#fff');U.uBl.value=.42;U.uDot.value=.3;U.uRed.value=0;U.uFade.value=1;U.uFC.value.set(.5,.5);
    A.o.visible=true;bd.visible=true;ped.visible=false;big.visible=false;man.root.visible=true;rib.forEach(b=>b.h.visible=false);comet.visible=false;[spark,petal,mote,conf].forEach(p=>p.o.visible=false);[star,halo,aura,aura2,...ring].forEach(m=>m.visible=false);beds.forEach(b=>{b.visible=false;b.position.set(0,0,0);b.scale.setScalar(1);b.material.blending=T.AdditiveBlending;b.material.uniforms.uC.value.set('#ffd23f')});star.material.uniforms.uC.value.set('#fff');halo.material.uniforms.uC.value.set('#ffd76a');
    sk.u.uCl.value=0;sk.u.uSt.value=0;bd.position.set(0,0,0);bd.scale.setScalar(1);shX=shY=0};
  const show=(t)=>{D.forEach((_,i)=>{const v=Math.floor(i/3),end=[10.5,13.5,25.5][v];const d=darts[i];d.visible=false;if(t>=HIT[i]&&t<end){const w=t-HIT[i],wob=w<.4?Math.sin(w*70)*.1*(1-w/.4):0,s=stick(i);s.y+=wob;put(d,V(hp[i].x,hp[i].y,-.12),s,i*.6,.92)}
      if(t>=HIT[i]&&t<end){const w=t-HIT[i];beds[i].visible=true;beds[i].material.uniforms.uA.value=.75*Math.exp(-w*2.2)+.16+.1*Math.sin(t*9)}})};
  /* Flug von Pfeil i; liefert die Spitze */
  const fly=(i,t,p0)=>{const u=cl(t,REL[i],HIT[i]),h=hp[i],p=V(mx(p0.x,h.x,u),mx(p0.y,h.y,u)+Math.sin(Math.PI*u)*.9,mx(p0.z,0,u)),v=V(h.x-p0.x,h.y-p0.y+Math.cos(Math.PI*u)*2.8,-p0.z);return{u,p,v}};
  const hand0=V(-.8,FY+(236-76)*S,CZ-5.6);
  const impact=(i,t)=>{const w=t-HIT[i];if(w<0||w>.9)return;const p=V(hp[i].x,hp[i].y,.12);ring.forEach((m,k)=>{const u=cl(w,k*.05,.42+k*.1);bill(m,p,.4+eo(u)*(3+k*1.8),(1-u)*1.1);m.material.uniforms.uK.value=u});bill(star,V(p.x,p.y,.4),(1-cl(w,0,.3))*3.6+.01,1-cl(w,.05,.34));bill(halo,p,2.4,.45*Math.exp(-w*7));
    spark.set(k=>{if(k>34)return null;const a=rn(k+i*40)*6.283,s=2.5+6*rn(k+90),q=eo(cl(w,0,.6));return[p.x+Math.cos(a)*s*q*.55,p.y+Math.sin(a)*s*q*.55-w*w*3,.3+2.6*rn(k+7)*q,.32*(1-cl(w,.1,.65))*(.5+rn(k)),1-cl(w,.2,.65)]});
    const k=Math.exp(-w*9);shX+=Math.sin(w*90)*.09*k;shY+=Math.cos(w*77)*.12*k;U.uCA.value=Math.max(U.uCA.value,.018*k);U.uFL.value=Math.max(U.uFL.value,.75*(1-cl(w,.05,.3)))};
  const aur=(t,k,c,s=1)=>{if(k<=0)return;const p=man.at([0,136,0]);aura.material.uniforms.uC.value.set(c);aura2.material.uniforms.uC.value.set('#fff');const f=V(0,0,0).subVectors(p,cam.position).normalize();bill(aura,p.clone().addScaledVector(f,5.6),15*s,k*.8,19*s);bill(aura2,p.clone().addScaledVector(f,5.4).add(V(0,-1.4*s,0)),10*s,k*.28,14*s);
    mote.set(i=>{const l=(t*(.5+rn(i))*.6+rn(i+50))%1,a=rn(i+9)*6.283+t*.4,q=(3.4+3*rn(i+3))*s;return[p.x+Math.cos(a)*q,p.y-7*s+l*15*s,p.z+Math.sin(a)*q,(.1+.22*rn(i+2))*s,k*Math.sin(l*3.14)*.8]});mote.col&&0};
  /* Schwungspur der Hand: die Fläche, die der Unterarm in den letzten Hundertsteln überstrichen hat */
  const spur=new Band(glow({c:'#ffffff',decl:'',fs:'float a=(1.-u.y)*(1.-u.y)*smoothstep(0.,.35,u.x)*.9;'}),16);spur.o.material.side=T.DoubleSide;scene.add(spur.o);
  const schwung=(t,r,pf,c)=>{const w=t-r;if(w<-.09||w>.24)return;const L=.1*(1-cl(w,.08,.24));if(L<.004)return;spur.o.visible=true;spur.o.material.uniforms.uC.value.set(c);spur.o.material.uniforms.uA.value=1-cl(w,.1,.24);
    spur.set(q=>{const p=pf(t-q*L),h=man.at(p.hR),e=man.at(p.eR),d=V(0,0,0).subVectors(h,e).multiplyScalar(.36*(1-q*.5));return[h.clone().addScaledVector(d,-.55),d]})};
  const boardCam=(t,i,a,dist=4.6,roll=0)=>{const h=hp[i],w=t-HIT[i];view(V(h.x*.8+a[0],h.y*.8+a[1],dist-.5*cl(w,0,1)),V(h.x*.85,h.y*.85,.2),40,roll+.03*Math.sin(w*3))};
  function draw(t){env.uT.value=t;U.uT.value=t;std();scene.visible=true;let tri=false;const b=t/.375,puls=Math.exp(-(b%1)*4);
    A.set(.0,0,0);A.beams(t,0);sk.set('#0b0722','#1a1046','#0b0722');man.face('calm');man.pose(Q.stand,{pos:[0,FY,CZ],yaw:Math.PI,t});
    if(t<1.5){/* Pfeil im Dunkeln */
      const f=cl(t,0,1.5);man.face('closed');man.pose(Q.bow,{pos:[0,FY,CZ],yaw:Math.PI-.5,t,gust:.3});env.uTint.value.set('#8d84d8');env.uShade.value.set('#1d1640');env.uRimP.value=1;env.uRim.value.set('#9ae6ff');grip(big);const p=big.position.clone();
      view(V(p.x+mx(6.4,5.2,f),p.y+mx(-.8,.3,f),p.z-mx(5.2,6.2,f)),V(p.x+.2,p.y+.1,p.z+.6),36,-.14+.08*f);bill(star,p,eo(cl(t,.55,.8))*3.2*(1-cl(t,.85,1.35))+.01,1);A.set(.12,0,0);U.uFade.value=cl(t,0,.5)*(1-.9*cl(t,1.4,1.5));U.uVi.value=.8}
    else if(t<4.5){/* Halle von hinten, Lichter gehen an */
      const l=t-1.5,on=[0,.75,1.5].reduce((s,x)=>s+(l>=x?1/3:0),0),u=eo(cl(l,0,3));man.face('closed');const gk=1-eio(cl(l,1.75,2.15)),gu=1-cl(l,0,2.05),gz=CZ+4.6*gu;man.pose(l<2.15?mixPose(Q.stand,geh(l/1.5,.75),gk):seq(l,[2.15,Q.stand],[2.42,Q.luft,eio],[2.9,Q.stand,eio]),{pos:[-1.5*gu,FY,gz],yaw:Math.PI,t,wind:[.75,.22,-.8],gust:1,atem:1-gk*.8});grip(big);A.set(on*(.9+.1*puls),.05,l>1.5?.55:0);A.beams(t,i=>[l>=0,l>=.75,l>=1.5][i%3]?.8:0);env.uTint.value.set(on<.5?'#6d62b8':'#b9aef0');env.uShade.value.set('#2a2060');env.uRimP.value=1;env.uRD.value.set(0,.45,-1).normalize();
      view(V(mx(-6.5,-5.2,u),mx(-10.3,-8.6,u),mx(52,47,u)),V(mx(-1.6,-1.9,u),mx(-4.6,-3.4,u),12),42,mx(.09,.02,u));U.uFlash.value=[0,.75,1.5].reduce((s,x)=>s+(l>=x?.25*Math.exp(-(l-x)*12):0),0);U.uFlC.value.set('#bda8ff')}
    else if(t<6){/* Augen auf */
      const op=t>=5.25,w=t-5.25;man.face(op?'fire':'closed',op?1-.6*cl(w,.05,.5):0);const f=eo(cl(t,4.5,5.2));man.pose(mixPose(Q.stand,Q.aim,op?eo(cl(w,.1,.6)):0),{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[.8,op?.7:.1,-.5],gust:op?1.2:.4});if(op)man.dir.rotation.set(0,0,0);else man.dir.rotation.set(mx(.3,.05,f),0,0);
      A.set(.5,.05,.4);A.beams(t,.3);env.uTint.value.set(op?'#ffffff':'#8a80cc');env.uRimP.value=1;const hd=man.at([0,61,0]);view(V(hd.x+mx(-2.2,-.4,cl(t,4.5,6)),hd.y+.1,hd.z-(op?mx(6.6,7.6,eo(cl(w,0,.6))):mx(9.6,8.2,f))),V(hd.x,hd.y+.1,hd.z),42,op?-.05:.05);
      if(op){aur(t,cl(w,0,.15),'#4cc8ff');U.uFL.value=.95;U.uFK.value.set('#dff6ff');U.uFlash.value=.7*Math.exp(-w*9);U.uCA.value=.02*Math.exp(-w*6);shX=Math.sin(t*80)*.05;shY=Math.cos(t*91)*.05;sk.set('#2060d8','#0d1c66','#0b0722',.7,'#bfe9ff',40);A.o.visible=false}else U.uVi.value=.75}
    else if(t<7.5){/* Dart 1: Seite, dann Verfolgung */
      man.face('sharp');man.pose(wurf(t,REL[0]),{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[.1,.25,-1]});const F=fly(0,t,hand0);show(t);if(t<REL[0])schwung(t,REL[0],x=>wurf(x,REL[0]),'#dff6ff');
      if(t<REL[0]){grip(big);const u=cl(t,6,6.5);A.o.visible=false;sk.set('#1746c4','#2f7df0','#0c1f7a',.55,'#9fdcff',34);view(V(-21+u*2,FY+6.5+u,CZ-6),V(0,FY+8,CZ-1.5),42,.09-.05*u);U.uFL.value=0}
      else if(t<HIT[0]-.12){put(big,F.p,F.v,t*22,1.15);A.o.visible=false;sk.set('#1746c4','#2a86f0','#0c1f7a',.75,'#b4e6ff',90);const k=cl(t,REL[0],REL[0]+.2);view(V(F.p.x-mx(11,5.6,eo(k)),F.p.y+.5,F.p.z+mx(1,-3.4,F.u)),V(F.p.x,F.p.y,F.p.z+1.1),44,.16-.2*F.u);trail(F.p,F.v,'#bfefff',5);U.uRB.value=.05}
      else{if(t<HIT[0])put(big,F.p,F.v,t*22);A.set(1,.5,1);boardCam(t,0,[2.4,-1.4],4.4,.12);impact(0,t)}}
    else if(t<9){/* Dart 2: Blick von der Scheibe */
      man.face('sharp');man.pose(wurf(t,REL[1],.46),{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[.5,.3,-1]});const F=fly(1,t,hand0);show(t);schwung(t,REL[1],x=>wurf(x,REL[1],.46),'#dff6ff');A.set(.9,.7,1);A.beams(t,.45);
      if(t<8.44){if(t<REL[1])grip(big);else{const u=cl(t,REL[1],8.44);put(big,V(mx(hand0.x,.6,u),mx(hand0.y,.35,u)+Math.sin(u*3.14)*.8,mx(hand0.z,5.5,u*u*.5+u*.5)),V(0,-.05,-1),t*22,1.15);U.uRB.value=.07*u}const u=cl(t,7.5,8.44);view(V(mx(-3.4,-2.2,u),mx(-5.8,-4.6,u),mx(5.5,8,u)),V(.2,-3.4,CZ-1),42,.1-.06*u);aur(t,.8,'#4cc8ff');U.uFL.value=.35}
      else if(t<HIT[1]){put(big,F.p,F.v,t*22);view(V(-3,1.2,3.6),V(hp[1].x,hp[1].y,.4),44,-.12);U.uRB.value=.04}
      else{boardCam(t,1,[-2.6,-.9],4,-.14);impact(1,t)}}
    else if(t<10.5){/* Dart 3: mit dem Pfeil mitfliegen, 180 */
      man.face('shout');man.pose(wurf(t,REL[2],.12),{pos:[0,FY,CZ],yaw:Math.PI,t});const F=fly(2,t,hand0);show(t);A.set(1,.6,1);A.beams(t,.5);
      if(t<HIT[2]){if(t<REL[2]){grip(big);F.p.copy(big.position)}else put(big,F.p,F.v,t*20,1.1);const k=cl(t,9,9.75);view(V(F.p.x+Math.sin(k*5)*1.2,F.p.y+1.1+Math.cos(k*5)*.4,F.p.z+5.2),V(mx(0,hp[2].x,k),mx(0,hp[2].y,k),0),mx(58,46,k),Math.sin(k*5)*.22);man.root.visible=false;U.uFL.value=.7;U.uRB.value=.09;trail(F.p,F.v,'#fff2c0',4)}
      else{const w=t-HIT[2],u=eo(cl(w,0,.6));view(V(1.2*(1-u),hp[2].y*(1-u)-1.6*u,mx(4,11.5,u)),V(0,hp[2].y*(1-u)+.1,0),44,.16*(1-u));impact(2,t);man.root.visible=false;A.set(1.15,1,1);U.uFlash.value=.25*Math.exp(-w*9)}}
    else if(t<13.5){/* zweite Aufnahme als Manga-Seite */tri=true;show(t)}
    else if(t<15){/* Durchatmen: noch 141 */
      const u=cl(t,13.5,15);man.face(t<14.62?'calm':'sharp');man.pose(seq(t,[13.5,Q.stand],[13.95,Q.luft,eio],[14.2,Q.luft],[14.45,Q.look,eio],[14.62,Q.look],[14.85,Q.aim,eio]),{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[.4,.7,-.6],gust:.8});grip(big);A.set(.75,.15,1);A.beams(t,.55);A.hue.set('#ff9a2e');const a=mx(-2.95,-2.2,eio(u));view(V(Math.sin(a)*18.5,mx(-8,-5.6,u),CZ+Math.cos(a)*18.5),V(0,-5.4,CZ),46,mx(.08,-.04,u));aur(t,cl(u,.1,.5),'#ffb52e');env.uRim.value.set('#ffd23f')}
    else if(t<16.5){/* Dart 7: im Sprung */
      const l=t-15,p=seq(t,[15,Q.tuck],[15.36,Q.tuck],[15.5,Q.airB,eo],[15.54,Q.airB],[15.6,Q.airR,ei],[16.2,Q.airR]),j=Math.sin(cl(l,-.1,1.15)*3.14)*7.5,sp=(1-eo(cl(l,0,.42)))*-6.283;show(t);A.hue.set('#ff9a2e');
      if(t<HIT[6]-.15){A.o.visible=false;sk.set('#f2501a','#ff9a1f','#a8184e',.6,'#ffe07a',46);man.face('shout');man.pose(p,{pos:[0,FY+j,CZ],yaw:Math.PI+sp,pitch:.12,t,wind:[0,.5,-1]});schwung(t,REL[6],x=>seq(x,[15.54,Q.airB],[15.6,Q.airR,ei]),'#fff6c0');env.uRim.value.set('#fff0a0');env.uShade.value.set('#a0407a');const hd=man.at([0,110,0]);
        if(t<REL[6]+.12){view(V(-9.5,FY+1.2,CZ-13+l*3),V(0,hd.y-.3,CZ-1.2),46,.18-.12*l);if(t<REL[6])grip(big);else{const F=fly(6,t,V(-.8,FY+j+7.6,CZ-5));put(big,F.p,F.v,t*22,1.2)}aur(t,.8,'#fff2a8',.9)}
        else{const F=fly(6,t,V(-.8,FY+13,CZ-5));put(big,F.p,F.v,t*22,1.2);man.root.visible=false;view(V(F.p.x-3,F.p.y-1.3,F.p.z-3.6),V(F.p.x,F.p.y,F.p.z+1.3),46,.2);trail(F.p,F.v,'#fff',5);U.uRB.value=.05}U.uFL.value=.4}
      else{if(t<HIT[6]){const F=fly(6,t,V(-.8,FY+13,CZ-5));put(big,F.p,F.v,t*22)}man.root.visible=false;A.set(1,1,1);boardCam(t,6,[.6,3.2],4.6,-.1);impact(6,t)}}
    else if(t<18){/* Dart 8: über die Schulter */
      man.face('sharp');man.pose(wurf(t,REL[7],.45),{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[-.4,.35,-1]});show(t);A.set(1,.8,1);A.beams(t,.18);A.hue.set('#ff9a2e');const F=fly(7,t,hand0);schwung(t,REL[7],x=>wurf(x,REL[7],.45),'#ffe9a0');env.uRim.value.set('#ffd23f');
      if(t<HIT[7]){if(t<REL[7])grip(big);else put(big,F.p,F.v,t*22,1.15);const k=ei(cl(t,REL[7],HIT[7])),u=cl(t,16.5,17);view(V(mx(mx(4.6,3.8,u),hp[7].x+.6,k),mx(mx(-8.5,-5.2,u),hp[7].y+.8,k),mx(mx(47,42,u),5,k)),V(mx(.4,hp[7].x,k),mx(-2.6,hp[7].y,k),0),42,mx(-.12,.3,k));if(t<REL[7])aur(t,.7,'#ffb52e');U.uRB.value=.1*Math.sin(k*3.14);U.uFL.value=.5*k}
      else{boardCam(t,7,[-2,2.2],4.4,.3);impact(7,t)}}
    else if(t<21){letzte(t)}
    else if(t<24){flug(t)}
    else if(t<25.5){knall(t)}
    else fin(t);
    /* ---- ausgeben ---- */
    const w=rt.width,h=rt.height;
    r.setRenderTarget(rt);rt.viewport.set(0,0,w,h);rt.scissorTest=false;r.setRenderTarget(rt);r.clear(true,true,true);
    if(tri)felder(t,w,h);else{panel(0);man.flat(cam);vB.value=fest?man.vR.value+.05:0;r.render(scene,cam)}
    rt.viewport.set(0,0,w,h);rt.scissorTest=false;
    if(U.uBl.value>0){pass(bright,b1);const q=1.6/b1.width,p=1.6/b1.height;for(let i=0;i<2;i++){blur.uniforms.i.value=b1.texture;blur.uniforms.d.value.set(q*(1+i),0);pass(blur,b2);blur.uniforms.i.value=b2.texture;blur.uniforms.d.value.set(0,p*(1+i));pass(blur,b1)}}
    pass(post,null);text(t)}
  function trail(p,v,c,L){const d=V(0,0,0).copy(v).normalize();comet.visible=true;comet.position.copy(p).addScaledVector(d,-L*.5+.5);comet.quaternion.setFromUnitVectors(V(0,1,0),d);comet.scale.set(.5,L,.5);comet.material.uniforms.uC.value.set(c);comet.material.uniforms.uA.value=.8}
  /* drei Felder, jedes mit eigener Kamera */
  function felder(t,w,h){FELD.forEach((f,i)=>{const s=(1-eo(cl(t,f.t,f.t+.22)))*f.d*1.1,a=mk[i].geometry.attributes.position;f.p.forEach(([x,y],k)=>a.setXYZ(k,(x+s)*2-1,1-2*y,0));a.needsUpdate=true;mk[i].visible=t>=f.t});r.render(ms,qc);
    const cur=t<11.38?3:t<12.13?4:5,rl=REL[cur];
    FELD.forEach((f,i)=>{if(t<f.t)return;const y0=Math.min(...f.p.map(p=>p[1])),y1=Math.max(...f.p.map(p=>p[1])),vh=y1-y0;rt.viewport.set(0,(1-y1)*h,w,vh*h);r.setRenderTarget(rt);panel(i+1);const asp=w/(h*vh);man.root.visible=true;big.visible=fest=false;[aura,aura2,star,halo,...ring,spark.o,mote.o,comet].forEach(m=>m.visible=false);shX=shY=0;
      const saveCA=U.uCA.value;
      if(i===0){man.face('fire',Math.max(0,1-Math.abs(t-rl)*5)*.7);man.pose(Q.aim,{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[1,.3,-.2]});man.dir.rotation.set(0,0,0);const hd=man.at([0,61,0]);A.o.visible=false;bd.visible=false;darts.forEach(d=>d.userData.v=d.visible);darts.forEach(d=>d.visible=false);beds.forEach(b=>{b.userData.v=b.visible;b.visible=false});sk.set('#c8204a','#ff4a3a','#7a1040',.7,'#ffb080',50);view(V(hd.x-.5,hd.y+.25,hd.z-7+.8*cl(t,10.5,13.5)),V(hd.x,hd.y+.22,hd.z),19/Math.max(1,asp/2.4),-.09,asp)}
      else if(i===1){man.face('sharp');man.pose(wurf(t,rl,.3),{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[0,.3,-1]});schwung(t,rl,x=>wurf(x,rl,.3),'#dff6ff');A.o.visible=false;sk.set('#1b2fb8','#3a6af0','#14145c',.6,'#a9ccff',60);const F=fly(cur,t,hand0);if(t<rl)grip(big);else if(t<HIT[cur])put(big,F.p,F.v,t*22,1.2);view(V(-15,FY+8.8,CZ-5),V(0,FY+8.9,CZ-3.4),31,-.05,asp);aur(t,.7,'#8fd8ff')}
      else{spur.o.visible=false;A.o.visible=true;A.set(1,1,1);bd.visible=true;darts.forEach(d=>d.visible=d.userData.v);beds.forEach(b=>b.visible=b.userData.v);man.root.visible=false;const F=fly(cur,t,hand0),hit=t>=HIT[cur];if(!hit&&t>=rl)put(big,F.p,F.v,t*22);const k=hit?cur:cur-1,h1=hp[cur];if(hit)impact(cur,t);view(V(h1.x*.7+[2.2,-2.2,1.4][cur-3],h1.y*.8-1,5.4),V(h1.x*.8,h1.y*.86,.2),30,[.1,-.1,.06][cur-3],asp)}
      man.flat(cam);vB.value=fest?man.vR.value+.05:0;r.render(scene,cam)});U.uFL.value=0;U.uDot.value=.35}
  /* Stille vor dem letzten Pfeil: Tusche auf Papier, nur das Ziel bleibt rot */
  function letzte(t){show(t);A.o.visible=false;U.uSat.value=0;U.uRed.value=1;U.uBl.value=0;U.uVi.value=.3;U.uDot.value=.15;env.uRimP.value=0;env.uShade.value.set('#5a5a72');const B=beds[8];beds.forEach(b=>b.visible=false);sk.set('#dcdcea','#fbfbff','#c4c4d6');
    petal.set(i=>{const y=((rn(i)*40-t*.35)%40+40)%40-18;return i>45?null:[rn(i+9)*44-22+Math.sin(t*.5+i)*.8,y,rn(i+20)*30+2,.34+.3*rn(i+4),1,[t*.7+i,i*2,t*.5+i]]});
    if(t<19.5){const u=cl(t,18,19.5);man.face('calm');man.pose(seq(t,[18,Q.stand],[18.35,Q.stand],[18.75,Q.luft,eio],[19.05,Q.luft],[19.45,Q.aim,eio]),{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[1,.16,-.2],gust:.55});grip(big);bd.scale.setScalar(3);bd.position.set(0,9.5,-2);darts.forEach(d=>d.visible=false);B.visible=true;B.material.uniforms.uC.value.set('#ff0028');B.material.blending=T.NormalBlending;B.scale.setScalar(3);B.position.set(0,9.5,-1.9);B.material.uniforms.uA.value=1;view(V(0,FY+2.2,CZ+mx(33,27,eio(u))),V(0,mx(2.2,1.8,u),0),42)}
    else if(t<20.25){const u=cl(t,19.5,20.25);man.face('sharp');man.pose(Q.aim,{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[1,.2,-.2],gust:.5});man.dir.rotation.set(0,0,0);const hd=man.at([0,61,0]);bd.visible=false;darts.forEach(d=>d.visible=false);view(V(hd.x,hd.y+.2,hd.z-mx(8.4,7,u)),V(hd.x,hd.y+.22,hd.z),36,.03);petal.o.visible=true}
    else{const u=cl(t,20.25,21);man.face('sharp');man.pose(mixPose(Q.aim,Q.back,.32*eio(u)),{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[1,.2,-.2],gust:.5});grip(big);const p=big.position;view(V(p.x-6.5,p.y+.2,p.z-5.4),V(p.x+.5,p.y+.1,p.z+1),42,.08);bill(star,V(p.x,p.y,p.z),eo(cl(t,20.55,20.7))*4*(1-cl(t,20.75,21))+.01,1);star.material.uniforms.uC.value.set('#ff0028');bd.visible=false}
    if(t<18.12)U.uFlash.value=1-cl(t,18,18.12)}
  /* der letzte Flug */
  function flug(t){A.o.visible=false;show(t);darts.forEach(d=>d.visible=false);beds.forEach(b=>b.visible=false);star.material.uniforms.uC.value.set('#fff');
    if(t<21.45){const w=t-21.1;man.face('shout');man.pose(seq(t,[21,Q.back],[21.1,Q.rel,ei],[21.24,Q.fol,eo],[22,Q.fol]),{pos:[0,FY,CZ],yaw:Math.PI,t,wind:[0,.4,-1.2],gust:1.4});bd.visible=false;sk.set('#ffffff','#ffffff','#ffffff',1,'#120a30',70);U.uInk.value=1;U.uBl.value=0;U.uDot.value=0;env.uRimP.value=0;if(w<0)grip(big);else put(big,V(hand0.x,hand0.y,hand0.z-2.2-w*24),V(0,.05,-1),t*9,1.3);view(V(-12+w*3,FY+7.4,CZ-13),V(0,FY+8.4,CZ-3.6),46,-.12);U.uFL.value=.8;U.uFK.value.set('#0a0718');shX=Math.sin(t*90)*.12;shY=Math.cos(t*83)*.12;return}
    man.root.visible=false;const u=cl(t,21.45,23.62),h=hp[8],mac=t>=23.25;
    if(!mac){const p=V(0,0,0),a=mx(1.7,-3.35,eio(cl(t,21.45,23.25))),g=cl(t,21.45,23.25);bd.visible=false;put(big,p,V(0,0,-1),t*7,1.25);const gold=cl(g,.35,.75);sk.set(new T.Color('#0a0640').lerp(C('#5a1400'),gold),new T.Color('#3a1ab8').lerp(C('#ff9a1e'),gold),new T.Color('#06042a').lerp(C('#6a0c30'),gold),.7,gold>.5?'#ffd76a':'#6fc4ff',mx(60,120,g));
      const dist=mx(8.6,6.4,Math.sin(g*3.14));view(V(Math.sin(a)*dist,1.4+Math.sin(g*6)*1.6,1.3+Math.cos(a)*dist*-1),V(0,0,1.2),46,Math.sin(g*5)*.35);bands(t,cl(g,0,.3),p);bill(halo,V(0,0,.3),4,.22+.1*Math.sin(t*20));trail(V(0,0,-.2),V(0,0,-1),'#fff0b0',9);comet.scale.x=comet.scale.z=1;
      spark.set(i=>{const z=((rn(i)*30+t*34)%30)-10,an=rn(i+7)*6.283,q=2+4*rn(i+3);return[Math.cos(an)*q,Math.sin(an)*q,z,.13+.15*rn(i),.9]});U.uFL.value=.3;U.uCA.value=.008;env.uRim.value.set('#ffe27a');env.uL.value.set(-.3,.5,-.8).normalize()}
    else{/* Zeitlupe direkt vor dem Doppel */const w=cl(t,23.25,24),d=mx(3.2,.02,w<.6?eo(w/.6)*.86:mx(.86,1,ei((w-.6)/.4)));A.o.visible=true;A.set(.5,0,0);bd.visible=true;env.uTint.value.set('#d8c8ff');put(big,V(h.x,h.y+d*.06,d),V(0,-.06,-1),t*2.2,1);show(t);darts[8].visible=false;const T8=beds[8];T8.visible=true;T8.material.uniforms.uA.value=.35+.35*Math.sin(t*16);const side=h.x>0?1:-1;view(V(h.x+side*mx(4.2,3,w),h.y+mx(1.2,.5,w),mx(4.6,2,w)),V(h.x,h.y,mx(1.4,.5,w)),42,side*mx(.2,.05,w));bands(t,1-w,V(h.x,h.y,d));bill(halo,V(h.x,h.y,d+.2),3,.4);U.uVi.value=.8;U.uFlash.value=ei(cl(t,23.86,24));spark.set(i=>{const a=rn(i+7)*6.283,q=(1+3*rn(i+3))*(1-w*.8);return[h.x+Math.cos(a)*q,h.y+Math.sin(a)*q,d*rn(i+5)*1.5+.1,.1,.8*(1-w)]})}
    if(t<21.6)U.uFlash.value=Math.max(U.uFlash.value,1-cl(t,21.45,21.6))}
  function bands(t,k,p){rib.forEach((b,i)=>{b.h.visible=k>0;const P=b.g.attributes.position;for(let j=0;j<=b.n;j++){const s=j/b.n,z=-1.2+s*10,a=s*13-t*9+i*3.1416,q=(.55+s*1.7)*k,w=.34*(1-s*.5)*k,c=Math.cos(a),n=Math.sin(a);P.setXYZ(j*2,p.x+c*q-n*w*.3,p.y+n*q+c*w*.3,p.z+z-w);P.setXYZ(j*2+1,p.x+c*q+n*w*.3,p.y+n*q-c*w*.3,p.z+z+w)}P.needsUpdate=true})}
  function knall(t){const w=t-24,h=hp[8];show(t);man.root.visible=false;A.set(1.3,1.2,1);A.beams(t,.9);A.hue.set('#ff9a2e');
    if(w<.38){view(V(h.x*.6+(h.x>0?-3:3),h.y*.6-1.5,4.6),V(h.x*.9,h.y*.9,.6),48,.1);U.uInk.value=1;U.uBl.value=0;U.uDot.value=0;U.uFL.value=1;U.uFK.value.set(w<.19?'#0a0718':'#fff');U.uFC.value.set(.5,.5);shX=Math.sin(w*110)*.16;shY=Math.cos(w*97)*.16;U.uFlash.value=1-cl(w,0,.07);bill(star,V(h.x,h.y,.3),5*(1-cl(w,.05,.2))+.01,1);return}
    const k=w-.38,u=eo(cl(k,0,1));view(V(h.x*(1-u)*.8,h.y*(1-u)-1.4*u,mx(5,16,u)),V(h.x*(1-u),h.y*(1-u),0),46,.22*(1-u));const p=V(h.x,h.y,.3);ring.forEach((m,i)=>{const q=cl(k,i*.12,.6+i*.14);bill(m,p,1+eo(q)*(12+i*7),(1-q)*1.4);m.material.uniforms.uK.value=q});bill(halo,p,mx(6,20,u),.5*(1-cl(k,.4,1.12))+.1);bill(star,p,mx(8,4,u),1);
    spark.set(i=>{const a=rn(i)*6.283,s=5+13*rn(i+90),q=eo(cl(k,0,1));return[p.x+Math.cos(a)*s*q,p.y+Math.sin(a)*s*q-k*k*2,1+7*rn(i+7)*q,.7*(1-cl(k,.4,1.1))*(.4+rn(i)),1]});const q=Math.exp(-k*4);shX=Math.sin(k*70)*.3*q;shY=Math.cos(k*61)*.3*q;U.uCA.value=.03*q;U.uFL.value=.7*(1-cl(k,.2,.7));U.uFK.value.set('#fff3c0');U.uFlash.value=Math.max(.5*Math.exp(-k*9),ei(cl(k,.72,1.12)));darts[8].visible=true}
  /* Finale über den Wolken */
  function fin(t){const w=t-25.5;A.o.visible=false;bd.visible=false;ped.visible=true;sk.set('#1262d6','#8fdcff','#e4f6ff');sk.u.uCl.value=1;sk.u.uCo.value=t*.0012+.12;sk.u.uSun.value.set(.42,.5,-1);env.uTint.value.set('#fffaf0');env.uShade.value.set('#7f8fe0');env.uRim.value.set('#fff2b8');env.uRimP.value=.95;env.uL.value.set(.55,.75,.5).normalize();env.uRD.value.set(.6,.6,-.6).normalize();U.uVi.value=.18;U.uDot.value=.12;U.uBl.value=.14;
    const J=Math.max(0,Math.sin(cl(w,0,1.5)*3.14159))**.8*13,ld=w-1.5,sq=ld>0&&ld<.36?1-.2*Math.sin(ld/.36*3.1416):1,hop=w>6.0&&w<8.0?Math.abs(Math.sin((w-6)*4.19))*1.9:w>3.7&&w<4.5?Math.sin(cl(w,3.72,4.48)*3.1416)*2.2:0,y=J+hop,sp=(1-eo(cl(w,.05,1.35)))*-12.566+eio(cl(w,3.75,4.45))*6.2832;
    const p=seq(w,[0,Q.tuck],[.35,Q.tuck],[.7,Q.star,eo],[1.4,Q.star],[1.62,Q.fist,eo],[2.1,Q.fist],[2.25,Q.pull,eio],[2.4,Q.fist,bk],[2.85,Q.fist],[3,Q.pull,eio],[3.15,Q.fist,bk],[3.6,Q.fist],[3.75,Q.tuck,eio],[4.2,Q.star,eo],[4.5,Q.dA,eio],[4.72,Q.dA],[4.875,Q.dB,bk],[5.1,Q.dB],[5.25,Q.dA,bk],[5.47,Q.dA],[5.625,Q.dB,bk],[5.85,Q.dB],[6.0,Q.X,eio],[6.25,Q.star],[7.9,Q.star],[8.2,Q.peace,eo]);
    man.face(w<1.4?'shout':w<3.7?'sharp':w<7.9?'joy':'wink');man.pose(p,{pos:[0,y,0],yaw:sp+.12*Math.sin(t*1.1),t,wind:[-1,.35,-.45],gust:1.1,sq,roll:w>4.5&&w<8?.04*Math.sin((w-4.5)*8.38):0});
    ped.position.set(0,-.25,0);ped.rotation.y=t*.05;
    if(w>1.5){big.visible=w<3.7;if(big.visible)grip(big)}
    /* neun Pfeile als Kranz um ihn */
    const rk=eo(cl(w,1.6,2.6)),rr=10.2;D.forEach((_,i)=>{const a=i/9*6.2832+t*.35,d=darts[i];if(rk<=0){d.visible=false;return}const c=V(Math.cos(a)*rr*rk,8.6+Math.sin(a)*rr*rk,-4.5);put(d,c,V(Math.cos(a),Math.sin(a),.12),t*2,1.75*rk)});
    if(rk>0){bill(halo,V(0,8.6,-6),30*rk,.32);halo.material.uniforms.uC.value.set('#fff0b0')}
    const lu=eo(cl(w,0,1.6)),a=mx(-.9,0,eio(cl(w,0,2.4)))+.1*Math.sin((w-2.4)*.6)*cl(w,2.4,4),ds=mx(17,30,lu)-1.5*cl(w,3,9);view(V(Math.sin(a)*ds,mx(1.5,6.5,eio(cl(w,.6,2.6))),Math.cos(a)*ds),V(0,mx(7.6+J*.75,W<H*.7?9.3:W<H?9.4:7.6,eio(cl(w,.9,2.2))),0),46,mx(.16,0,lu));
    if(ld>0&&ld<.8){const q=cl(ld,0,.7);ring[0].visible=true;ring[0].position.set(0,.4,0);ring[0].quaternion.setFromAxisAngle(V(1,0,0),-Math.PI/2);ring[0].scale.setScalar(4+eo(q)*26);ring[0].material.uniforms.uA.value=1-q;ring[0].material.uniforms.uK.value=q;const z=Math.exp(-ld*7);shX=Math.sin(ld*80)*.2*z;shY=Math.cos(ld*71)*.25*z}
    petal.set(i=>{const l=((rn(i)*30-t*(1.3+rn(i+5)))%30+30)%30;return[((rn(i+9)*40+t*2.4)%40)-20+Math.sin(t+i),l-6,rn(i+20)*18-17,.4+.35*rn(i+4),1,[t*1.4+i,i*2+t,t*.9+i]]});
    conf.set(i=>{const u=w-1.5-rn(i)*.35;if(u<0)return null;const s=i%2?1:-1,vx=-s*(3+11*rn(i+3)),vy=17+12*rn(i+8),dr=1-Math.exp(-u*1.1);return[s*13+vx*dr*1.4,-4+vy*dr*1.3-u*2.6-u*u*.25,rn(i+30)*12-14,.42+.3*rn(i+6),u<8?1:0,[u*4+i,i,u*5+i]]});
    U.uFlash.value=w<.5?1-eo(w/.5):0;if(w<1.4){U.uFL.value=.35*(1-w/1.4)}if(t>33.9)U.uFade.value=1}
  /* ---- Schrift ---- */
  const GOLD=[[0,'#fffbe0'],[.42,'#ffd21f'],[.5,'#ff9d00'],[1,'#ff5a1f']],ICE=[[0,'#ffffff'],[.5,'#9fe8ff'],[.52,'#38a8ff'],[1,'#1a4fe0']],RED=[[0,'#ffe2d0'],[.45,'#ff5a4a'],[.52,'#e5102c'],[1,'#8a0428']];
  function slam(s,cx,y,z,w,q={}){if(w<0||q.a===0)return;const k=cl(w,0,.16),sc=(q.a==null?1:q.a)*mx(1.9,1,eo(k))+(w>.16?.05*Math.exp(-(w-.16)*10)*Math.sin((w-.16)*50):0);E.txt(s,cx,y,z,{s:sc,out:'#0a0718',ow:z*.085,mid:'#fff',mw:z*.045,depth:z*.09,dc:'#0a0718',rot:-.09,fill:GOLD,...q,a:1})}
  function text(t){E.clear();const x=E.x,HH=E.H,L=E.L,Rr=E.Rr,top=Math.max(58,HH*.085),bot=HH-Math.max(40,HH*.055);
    const bars=(a)=>{const b=HH*.075*a;x.fillStyle='#000';x.fillRect(L-5,-5,E.W+10,b+5);x.fillRect(L-5,HH-b,E.W+10,b+10)};
    if(t<4.5){bars(1);const w=t-2.25;if(w>0){const k=eo(cl(w,0,.35)),o=1-cl(t,4.2,4.45);x.globalAlpha=o;E.poly([[L,bot-150],[L+k*(E.W*.9),bot-164],[L+k*(E.W*.86),bot-92],[L,bot-78]],'#0a0718',.82);E.poly([[L,bot-76],[L+k*(E.W*.8),bot-90],[L+k*(E.W*.795),bot-85],[L,bot-70]],col);if(w>.18){E.name(o_name(),200-(1-eo(cl(w,.18,.5)))*200,bot-101,44,{max:300,out:'#0a0718',rot:0});}if(w>.75)slam('501',118,bot-176,84,w-.75,{fill:ICE});x.globalAlpha=1}}
    else if(t<6)bars(1-.0*t);
    /* neun Pfeile als Zähler */
    if(t>=6&&t<18){const n=HIT.filter(h=>t>=h).length,k=eo(cl(t,6,6.3)),y=bot-14+(1-k)*80,tri=t>=10.5&&t<13.5;if(!tri){E.poly([[34,y-24],[372,y-24],[366,y+22],[28,y+22]],'#0a0718',.72);for(let i=0;i<9;i++){const w=t-HIT[i],s=w>0&&w<.3?1+.8*Math.sin(w/.3*3.14):1;E.pfeil(52+i*37,y,36*s,i<n,'#ffc800')}}
      const last=n-1,w=n?t-HIT[last]:-1,re=n?rest[last]:501,rv=n?(w<.3?Math.round(mx(rest[last]+val[last],re,cl(w,0,.3))):re):501;
      if(!tri&&t<13.5||t>=15){E.poly([[L,top-8],[L+150*k,top-8],[L+138*k,top+50],[L,top+50]],'#0a0718',.78);E.poly([[L,top+50],[L+138*k,top+50],[L+137*k,top+55],[L,top+55]],col);E.txt(rv,L+66,top+38,44,{fill:'#fff',a:k})}
      if(n&&!tri&&w<.85&&t<13.5&&n<3||t>=15&&n>6&&w<.85){slam(dn(D[last]),200,HH*.77,112,w,{fill:D[last].m===3?GOLD:D[last].m===2?RED:ICE,a:1-cl(w,.72,.85)})}
      if(n===3&&!tri){const s=val[0]+val[1]+val[2];slam(s,200,HH*.76,150,w-.05,{});x.globalAlpha=1}
      if(tri){FELD.forEach((f,i)=>{});const ln=(a,b,s)=>E.line([[L+(a[0]+s)*E.W,a[1]*HH],[L+(b[0]+s)*E.W,b[1]*HH]],'#fff',7),s1=(1-eo(cl(t,10.68,10.9)))*1.1,s2=-(1-eo(cl(t,10.86,11.08)))*1.1;if(t>10.68)ln([-.02,.3475],[1.02,.2648],s1);if(t>10.86)ln([-.02,.6246],[1.02,.6974],s2);
        if(w<.75&&n>3){slam(dn(D[last]),[285,120,280][last-3],HH*.955-14,72,w,{})}if(n>=4)slam(rest[last],[92,300,92][last-3],HH*.955-14,46,w,{fill:'#fff',mid:null});if(n===6){const s=val[3]+val[4]+val[5];slam(s,200,HH*.55,168,w-.08,{})}}
      if(t>=13.5&&t<15){const u=t-13.5;bars(eo(cl(u,0,.3)));slam(rest[5],200,HH*.79,118,u-.1,{fill:'#fff',mid:null,rot:0,skew:-.1});[6,7,8].forEach((j,i)=>{const q=cl(u,.45+i*.18,.65+i*.18);if(q>0)E.txt(dn(D[j]),200+(i-1)*98,HH*.79+46,30,{a:q,s:bk(q),out:'#0a0718',ow:5,fill:GOLD})})}}
    if(t>=18&&t<21){const ik='#14101f';if(t>18.35&&t<19.5){const w=t-18.35;E.txt(dn(D[8]),200,HH*.9,84,{fill:'#e5102c',skew:0,a:cl(w,0,.3),s:1.12-.12*eo(cl(w,0,.5))});E.txt('LAST DART',200,HH*.9+30,18,{fill:ik,skew:0,sp:7,a:cl(w,.25,.5)})}
      if(t>=19.5&&t<20.25){const b=HH*.3*(1-.12*cl(t,19.5,20.25));x.fillStyle=ik;x.fillRect(L-5,-5,E.W+10,b+5);x.fillRect(L-5,HH-b,E.W+10,b+10)}}
    if(t>=24.42&&t<25.5){const w=t-24.42;slam('GAME',200,HH*.3,92,w,{fill:RED});slam('SHOT!',200,HH*.3+92,92,w-.16,{fill:RED})}
    if(t>=26.25){const w=t-26.25,hi=HH>760,y0=hi?top+126:168,z9=hi?190:158;
      const lsc=E.W>700,ts=hi?1:lsc?.95:.8;E.x.save();const jp='ナインダーター',jk=eo(cl(w,.5,1));if(jk>0&&E.H>=640){for(let i=0;i<jp.length;i++)E.txt(jp[i],Rr-24+(1-jk)*60,y0+92+i*31,26,{skew:0,fill:'#fff',out:'#e5102c',ow:4.5,a:jk})}E.x.restore();
      x.save();if(!hi){x.translate(lsc?-262:200*(1-ts),lsc?90:-8);x.scale(ts,ts)}slam('9',82,y0+18,z9,w,{fill:RED,rot:-.12,depth:20});const lt=(i,n)=>{const q=cl(w,.2+i*.07,.42+i*.07);return{s:q>0?mx(2.2,1,eo(q)):0,y:q>=1?-5*Math.max(0,Math.sin((t*4.19-i*.55)))**4:0}};E.txt('DARTER',246,y0-4,51,{fill:GOLD,out:'#0a0718',ow:6,mid:'#fff',mw:3,depth:9,rot:-.09,ch:lt});
      const pk=eo(cl(w,1.5,1.8));if(pk>0){x.save();x.translate(244,y0+36);x.rotate(-.09);E.poly([[-118*pk,-21],[128*pk,-21],[118*pk,15],[-128*pk,15]],'#0a0718');E.txt('PERFECT LEG',0,8,24,{a:pk,sp:1.5,fill:'#fff'});x.restore()}
      x.restore();
      /* die neun Würfe */
      const by=bot-(hi?104:86);[0,1,2].forEach(v=>{for(let i=0;i<3;i++){const j=v*3+i,q=cl(w,2.25+j*.1,2.45+j*.1);if(!q)continue;const d=D[j],cx=200+(v-1)*126+(i-1)*40,cy=by,s=bk(q);x.save();x.translate(cx,cy);x.scale(s,s);E.poly([[-17,-15],[19,-15],[17,15],[-19,15]],'#0a0718');E.poly([[-15,-13],[17,-13],[15,13],[-17,13]],d.m===3?'#e5383b':d.m===2?'#1f9a3a':'#4a5cc8');E.txt(dn(d),0,5.6,dn(d).length>3?8.5:12,{fill:'#fff',skew:-.08});x.restore()}});
      const nk=cl(w,3.4,3.7);if(nk>0)E.name(o_name(),200,by+64,27,{pill:col,s:bk(nk),max:280,lw:4})}
  }
  const o_name=()=>o.name||'';
  resize(host.clientWidth||400,host.clientHeight||800,o.dpr);
  /* alles einmal vorab übersetzen, damit es mitten in der Szene nicht ruckelt */
  std();[ped,big,comet,...rib.map(b=>b.h),spark.o,petal.o,mote.o,conf.o,star,halo,aura,aura2,...ring,...beds].forEach(m=>m.visible=true);A.beams(0,1);A.set(1,1,1);view(V(0,0,40),V(0,0,0),50);r.setRenderTarget(rt);r.render(scene,cam);r.setRenderTarget(null);
  return{draw,resize,end:END,quality(k){if(k<q){q=k;resize(W,H,dpr)}},lost:()=>r.getContext().isContextLost(),dispose(){scene.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material){for(const k in m.material.uniforms||{}){const v=m.material.uniforms[k].value;if(v&&v.isTexture)v.dispose()}m.material.dispose()}});[rt,b1,b2,clouds].forEach(x=>x.dispose());[post,bright,blur].forEach(m=>m.dispose());r.dispose();r.forceContextLoss();mats.length=0}}}
window.NEUN={create,END,HIT,REL};
