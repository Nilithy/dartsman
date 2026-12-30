/* Anime-Materialien: harte Schattenkante, farbiger Schatten, Randlicht und schwarze Umrisslinie.
   Alle Farben laufen ohne Umrechnung durch, damit die Farben der App genau stimmen. */
import * as T from 'three';
T.ColorManagement.enabled=false;
export const C=h=>new T.Color(h);
export const env={uL:{value:new T.Vector3(.4,.8,.6).normalize()},uTint:{value:C('#fff')},uShade:{value:C('#7a6cc8')},uRim:{value:C('#6fd6ff')},uRimP:{value:.55},uRD:{value:new T.Vector3(-.6,.5,-.6).normalize()},uT:{value:0},uPx:{value:.003},uOut:{value:C('#0a0718')}};
/* alle Materialien, damit die Manga-Felder sie auf eine Schablone begrenzen können */
export const mats=[];
export const reg=m=>{m.stencilWrite=true;m.stencilFunc=T.AlwaysStencilFunc;m.stencilRef=0;mats.push(m);return m};
export const panel=i=>{for(const m of mats){m.stencilFunc=i?T.EqualStencilFunc:T.AlwaysStencilFunc;m.stencilRef=i}};
const inst=`#ifdef USE_INSTANCING
 mat4 M=modelMatrix*instanceMatrix;
#else
 mat4 M=modelMatrix;
#endif`;
/* Füllung der Figur wie in der App: ein durchgehendes Bild (200×250) hinter der ganzen Figur, durch das Rumpf, Arme, Beine und Kopf nur hindurchschauen.
   Die Farbe hängt allein vom Bildpunkt ab, deshalb sieht man an Schultern und Hüfte keine Überlappung. uAnk = Schulter in Kamera-Koordinaten (z = Abstand), uRo = Neigung (cos, sin), uSk = Einheiten je Welt-Einheit */
const BILD=`uniform vec3 uAnk;uniform vec2 uRo;uniform float uSk;vec2 bild(vec3 v){vec2 q=(v.xy/max(-v.z,.01)*uAnk.z-uAnk.xy)*uSk;q=vec2(q.x*uRo.x+q.y*uRo.y,q.y*uRo.x-q.x*uRo.y);return vec2(.5+q.x/200.,1.-(122.-q.y)/250.);}`;
export function toon(o={}){const m=new T.ShaderMaterial({uniforms:{...env,uC:{value:C(o.c||'#fff')},uMap:{value:o.map||null},uSpec:{value:o.spec||0},uGlow:{value:o.glow||0},uRimK:{value:o.rim==null?1:o.rim},uFlat:{value:o.flat||0},...(o.bild||{})},
  defines:{...(o.map?{MAP:1}:{}),...(o.vc?{VC:1}:{}),...(o.cut?{CUT:1}:{}),...(o.bild?{BILD:1}:{})},side:o.side==null?T.FrontSide:o.side,transparent:!!o.cut,
  vertexShader:`varying vec3 vN,vV,vP;varying vec2 vU;varying vec3 vC;
#ifdef VC
attribute vec3 col;
#endif
void main(){
${inst}
 vec4 w=M*vec4(position,1.);vN=normalize(mat3(M)*normal);vV=cameraPosition-w.xyz;vU=uv;vC=vec3(1.);
#ifdef VC
 vC=col;
#endif
 vP=(viewMatrix*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`${o.bild?BILD:''}uniform vec3 uL,uTint,uShade,uRim,uRD,uC;uniform float uRimP,uSpec,uGlow,uRimK,uFlat;uniform sampler2D uMap;varying vec3 vN,vV,vP;varying vec2 vU;varying vec3 vC;
void main(){vec3 n=normalize(vN),v=normalize(vV);if(!gl_FrontFacing)n=-n;vec4 b=vec4(uC*vC,1.);
#ifdef MAP
#ifdef BILD
 vec4 t=texture2D(uMap,bild(vP));
#else
 vec4 t=texture2D(uMap,vU);
#endif
#ifdef CUT
 if(t.a<.02)discard;
#endif
 b*=t;
#endif
 float d=mix(dot(n,uL),1.,uFlat),k=smoothstep(.02,.07,d)*.72+smoothstep(.5,.55,d)*.28;
 vec3 c=b.rgb*mix(uShade,vec3(1.),k)*uTint;
 float s=pow(max(dot(reflect(-uL,n),v),0.),28.);c+=uSpec*smoothstep(.45,.5,s)*vec3(.9);
 float f=1.-max(dot(n,v),0.),r=smoothstep(.62,.68,f+.28*dot(n,uRD))*uRimP*uRimK;c=mix(c,uRim,r*(1.-uFlat));
 c=mix(c,b.rgb,uGlow);gl_FragColor=vec4(c,b.a);}`});
  return reg(m)}
export function ink(w=1){return reg(new T.ShaderMaterial({uniforms:{...env,uW:{value:w}},side:T.BackSide,
  vertexShader:`uniform float uPx,uW;void main(){
${inst}
 vec4 c=projectionMatrix*viewMatrix*(M*vec4(position,1.));vec2 n=(projectionMatrix*viewMatrix*vec4(normalize(mat3(M)*normal),0.)).xy;
 float a=projectionMatrix[1][1]/projectionMatrix[0][0];n.x*=a;n/=max(length(n),1e-4);n.x/=a;c.xy+=n*uPx*uW*min(c.w,34.);c.z+=.0004*c.w;gl_Position=c;}`,
  fragmentShader:`uniform vec3 uOut;void main(){gl_FragColor=vec4(uOut,1.);}`}))}
/* Leuchten: addiert Farbe auf das Bild */
export function glow(o={}){return reg(new T.ShaderMaterial({uniforms:{uC:{value:C(o.c||'#fff')},uA:{value:o.a==null?1:o.a},uT:env.uT,uK:{value:0},...(o.u||{})},transparent:true,depthWrite:false,depthTest:o.depth!==false,side:T.DoubleSide,blending:o.normal?T.NormalBlending:T.AdditiveBlending,
  vertexShader:o.vs||`varying vec2 vU;void main(){
${inst}
 vU=uv;gl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 uC;uniform float uA,uT,uK;${o.decl||''}varying vec2 vU;
 float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 u=vU;${o.fs||'float a=1.;'} gl_FragColor=vec4(uC*(${o.normal?'1.':'a*uA'}),${o.normal?'a*uA':'1.'});}`}))}
export const canvasTex=(c)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=4;return t};
export function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
/* Füllung aus der App (Farbe oder url(#…) auf ein SVG-Muster) als Textur */
export function fillTex(fill,vb,size,shape){
  const m=/url\(#([\w-]+)\)/.exec(fill||''),def=m&&document.getElementById(m[1]);
  const c=mkCanvas(size,Math.round(size*vb[3]/vb[2])),x=c.getContext('2d'),t=canvasTex(c);t.wrapS=t.wrapT=T.RepeatWrapping;x.fillStyle=m?'#ffc800':fill||'#1d1d1d';x.fillRect(0,0,c.width,c.height);
  t.ready=!def?Promise.resolve():new Promise(ok=>{const im=new Image(),d=setTimeout(ok,1500);im.onload=()=>{clearTimeout(d);x.drawImage(im,0,0,c.width,c.height);t.needsUpdate=true;ok()};im.onerror=()=>{clearTimeout(d);ok()};
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="${vb.join(' ')}"><defs>${new XMLSerializer().serializeToString(def)}</defs><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="${fill}"/></svg>`)});
  return t}

/* beliebiges SVG als Textur; ids sind Muster und Verläufe aus der App, die es benutzt */
export function svgTex(body,vb,w,ids=[]){const c=mkCanvas(w,Math.round(w*vb[3]/vb[2])),t=canvasTex(c),x=c.getContext('2d'),X=new XMLSerializer(),defs=ids.map(i=>document.getElementById(i)).filter(Boolean).map(e=>X.serializeToString(e)).join('');
  t.ready=new Promise(ok=>{const im=new Image(),d=setTimeout(ok,1500),f=()=>{clearTimeout(d);ok()};im.onload=()=>{x.drawImage(im,0,0,c.width,c.height);t.needsUpdate=true;f()};im.onerror=f;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="${vb.join(' ')}"><defs>${defs}</defs>${body}</svg>`)});return t}
/* Kontur um die ganze 2D-Figur: liegt in der Tiefe hinter allen Teilen, damit nur der Außenrand sichtbar ist */
const HINTEN=`vec4 hinten(vec4 c,vec3 v){vec4 b=projectionMatrix*vec4(v.xy,v.z-7.,1.);c.z=b.z/b.w*c.w;return c;}`;
export function kontur(w=2){return reg(new T.ShaderMaterial({uniforms:{...env,uW:{value:w}},side:T.DoubleSide,vertexShader:`uniform float uPx,uW;${HINTEN}void main(){vec4 v=viewMatrix*(modelMatrix*vec4(position,1.));vec2 n=(viewMatrix*vec4(normalize(mat3(modelMatrix)*normal),0.)).xy;vec4 c=projectionMatrix*v;float a=projectionMatrix[1][1]/projectionMatrix[0][0];n/=max(length(n),1e-4);n.x/=a;c.xy+=n*uPx*uW*min(c.w,34.);gl_Position=hinten(c,v.xyz);}`,fragmentShader:`void main(){gl_FragColor=vec4(1.);}`}))}
/* flache Fläche aus einer Textur; k = 1: nur ihre weiße Kontur */
export function flach(map,k=0){return reg(new T.ShaderMaterial({uniforms:{...env,uMap:{value:map}},transparent:!k,side:T.DoubleSide,vertexShader:`varying vec2 vU;${HINTEN}void main(){vU=uv;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;${k?'gl_Position=hinten(gl_Position,v.xyz);':''}}`,
  fragmentShader:k?`uniform sampler2D uMap;varying vec2 vU;void main(){float a=0.;for(int i=0;i<12;i++){float g=float(i)*.5236;a=max(a,texture2D(uMap,vU+vec2(cos(g),sin(g))*.022).a);}if(a<.5)discard;gl_FragColor=vec4(1.);}`:`uniform sampler2D uMap;uniform vec3 uTint;varying vec2 vU;void main(){vec4 t=texture2D(uMap,vU);if(t.a<.05)discard;gl_FragColor=vec4(t.rgb*uTint,t.a);}`}))}
/* Kopf: Ring mit gefülltem Inneren wie in der App, von hinten ganz in der Figurfarbe */
export function kopf(face,fig,col,bild){return reg(new T.ShaderMaterial({uniforms:{...env,...bild,uF:{value:face},uM:{value:fig},uC:{value:C(col)},uD:{value:new T.Vector3(0,0,1)},uMK:{value:fig?1:0}},side:T.DoubleSide,vertexShader:'varying vec2 p;varying vec3 vP;void main(){p=position.xy;vec4 v=modelViewMatrix*vec4(position,1.);vP=v.xyz;gl_Position=projectionMatrix*v;}',
  fragmentShader:`${BILD}uniform sampler2D uF,uM;uniform vec3 uTint,uC,uD;uniform float uMK;varying vec2 p;varying vec3 vP;void main(){vec3 c=uC;if(uMK>.5)c=texture2D(uM,bild(vP)).rgb;
/* Ring und Innenfläche bleiben immer stehen wie in der App, nur Augen und Mund wandern in Blickrichtung */
   float L=min(length(uD.xy),1.);vec2 e=L>.001?normalize(uD.xy):vec2(1.,0.),q=p-e*L*vec2(11.,8.);float k=1.-.3*L*L,l=dot(q,e);q+=e*(l/k-l);
   float r=length(p),w=fwidth(r)+.001,a=smoothstep(27.5+w,27.5-w,r)*smoothstep(-.42,-.32,uD.z);vec3 f=texture2D(uF,clamp(.5+q/56.,.004,.996)).rgb;c=mix(c,f,a);gl_FragColor=vec4(c*uTint,1.);}`}))}

/* Zeichnet ein Material weiter vorn, ohne es zu verschieben: der Wurfarm liegt damit vor dem Kopf wie in einer 2D-Zeichnung.
   v = Uniform mit der Tiefe; arm: nur ab dem Oberarm; rand: die weiße Kontur, die an der Schulter hinter dem Körper bleibt */
export function vorn(m,v,arm=0,rand=0){m.uniforms.uVor=v;const i=m.vertexShader.lastIndexOf('}');m.vertexShader='uniform float uVor;\n'+m.vertexShader.slice(0,i)+`{float k_=${arm?'smoothstep(.12,.45,uv.y)':'1.'};float w_=gl_Position.w,v_=min(uVor,w_*.45);float b_=${rand?'uVor>.01?mix(-7.,v_*.87,k_):-7.':'v_*k_'};float z_=-w_+b_;gl_Position.z=(projectionMatrix[2][2]*z_+projectionMatrix[3][2])/(-z_)*w_;}}`;return m}
