"""Musik und Geräusche der 9-Darter-Szene, komplett selbst erzeugt (keine fremden Aufnahmen).
160 Schläge je Minute, 23 Takte zu 1,5 s. python3 musik.py -> ../public/neun.mp3"""
import numpy as np, subprocess, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
R=44100;B=.375;END=34.5;N=int(R*(END+.5));rng=np.random.default_rng(9)
dry=np.zeros((N,2));wet=np.zeros((N,2));sfx=np.zeros((N,2));sfw=np.zeros((N,2))
f=lambda n:440*2**((n-69)/12)
NM={c:i for i,c in zip([0,2,4,5,7,9,11],'CDEFGAB')}
def m(s):
    o=int(s[-1]);k=NM[s[0]]+(1 if '#' in s else 0);return 12*(o+1)+k
def T(d):return np.arange(int(R*d))/R
def filt(x,lo=None,hi=None,o=2):
    if lo and hi:s=butter(o,[lo,hi],'band',fs=R,output='sos')
    elif hi:s=butter(o,hi,'low',fs=R,output='sos')
    else:s=butter(o,lo,'high',fs=R,output='sos')
    return sosfilt(s,x)
def put(bus,t,x,g=1,pan=0,send=0,sb=None):
    i=int(t*R)
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)];l,r=np.cos((pan+1)*np.pi/4)*1.41,np.sin((pan+1)*np.pi/4)*1.41
    s=np.stack([x*l,x*r],1)*g if x.ndim==1 else x*g
    bus[i:i+len(x)]+=s
    if send:(sb if sb is not None else (sfw if bus is sfx else wet))[i:i+len(x)]+=s*send
def adsr(n,a,r,p=1):
    e=np.ones(n);A=min(n,int(a*R));e[:A]=np.linspace(0,1,A);K=min(n,int(r*R));e[-K:]*=np.linspace(1,0,K)**p;return e
def noise(d):return rng.standard_normal(int(R*d))
def saw(fr,d,ph=0):
    t=T(d);p=(np.cumsum(np.broadcast_to(fr,t.shape))/R+ph)%1;dt=np.broadcast_to(fr,t.shape)/R;x=2*p-1
    a=p<dt;x=np.where(a,x-(2*p/dt-(p/dt)**2-1),x);b=p>1-dt;q=(p-1)/dt;return np.where(b,x-(q*q+2*q+1),x)
# ---- Schlagzeug ----
def kick():
    t=T(.32);x=np.sin(2*np.pi*(48*t+9*(1-np.exp(-t*38))))*np.exp(-t*11);x[:300]+=noise(.02)[:300]*.35*np.linspace(1,0,300);return np.tanh(x*1.7)
def snare():
    t=T(.26);return np.tanh(1.5*(filt(noise(.26),1400,9000)*np.exp(-t*19)*.9+np.sin(2*np.pi*(195*t+2*(1-np.exp(-t*60))))*np.exp(-t*24)*.8))
def hat(o=0):
    d=.22 if o else .06;return filt(noise(d),7500)*np.exp(-T(d)*(16 if o else 75))
def crash(d=2.2):
    t=T(d);x=filt(noise(d),3500)*np.exp(-t*2.1)
    for q in(3170,4210,5330,6890):x+=.12*np.sin(2*np.pi*q*t+3*np.sin(2*np.pi*q*.37*t))*np.exp(-t*3)
    return x
def taiko(p=1,d=.9):
    t=T(d);x=np.sin(2*np.pi*(62*p*t+3.2*(1-np.exp(-t*22))))*np.exp(-t*5.5)+.35*np.sin(2*np.pi*104*p*t)*np.exp(-t*9);x+=filt(noise(d),180,1600)*np.exp(-t*42)*.8;return np.tanh(x*1.5)
def tom(p):
    t=T(.4);return np.tanh((np.sin(2*np.pi*(p*t+2.2*(1-np.exp(-t*25))))*np.exp(-t*8)+.2*filt(noise(.4),300,3000)*np.exp(-t*40))*1.4)
def boom(d=2.6):
    t=T(d);return np.tanh((np.sin(2*np.pi*(33*t+11*(1-np.exp(-t*7))))*np.exp(-t*1.7)*1.3+filt(noise(d),None,420)*np.exp(-t*4.5)*1.8)*1.3)
K,SN,HH,HO,CR=kick(),snare(),hat(),hat(1),crash()
# ---- Saiten: gezupft (Karplus-Strong) ----
def pluck(n,d,br=.5,dec=.996,pos=.2):
    fr=f(n);P=R/fr;Lx=int(P-.5);ex=rng.uniform(-1,1,Lx);ex=lfilter([br],[1,br-1],ex);k=max(1,int(pos*Lx));ex=ex-np.roll(ex,k)
    x=np.zeros(int(R*d));x[:Lx]=ex;fr_=P-.5-Lx
    # y[n]=x[n]+dec*((1-a)/2*y[n-L]+.5*y[n-L-1]+a/2*y[n-L-2])
    a=np.zeros(Lx+3);a[0]=1;a[Lx]=-dec*(1-fr_)/2;a[Lx+1]=-dec*.5;a[Lx+2]=-dec*fr_/2
    y=lfilter([1],a,x);y/=np.abs(y).max()+1e-9;return y*adsr(len(y),.0008,.03)
def koto(n,d=1.1,v=1):
    y=pluck(n,d,.75,.9945,.12);t=T(d);c=np.sin(2*np.pi*f(n)*2*t)*np.exp(-t*16)*.22;return filt(y,140)[:len(t)]*v+c*v
def guitar(ns,d,mute=False):
    y=sum(pluck(n,d,.6,.93 if mute else .9985,.14) for n in ns)/len(ns)**.5
    if mute:y*=np.exp(-T(d)*13)[:len(y)]
    y=filt(y,90);y=np.tanh(y*(7 if mute else 9));y=filt(filt(y,95),None,4300,3);y+=.35*filt(y,1800,3000);return y*adsr(len(y),.001,.025)
def power(t,root,d,g=.2,mute=False):
    for p in(-.85,.85):put(dry,t+rng.uniform(0,.006),guitar([root,root+7,root+12],d,mute),g,p,.12)
def bass(n,d):
    x=filt(saw(f(n),d),None,520,2)+.8*np.sin(2*np.pi*f(n)*T(d));return np.tanh(x*1.2)*adsr(len(x),.004,.03)
# ---- Streicher, Geige, Chor, Klavier, Glocke ----
def strings(ns,d,a=.09,r=.18,br=2600):
    L=np.zeros(int(R*d));Q=L.copy();t=T(d)
    for n in ns:
        for k in range(6):
            v=1+.0032*np.sin(2*np.pi*(4.6+.5*rng.random())*t+rng.random()*6)*np.minimum(1,t*3)
            y=saw(f(n)*(1+rng.uniform(-.0065,.0065))*v,d,rng.random())
            if k%2:L+=y
            else:Q+=y
    s=np.stack([filt(L,160,br),filt(Q,160,br)],1)/(3*len(ns)**.6);return s*adsr(len(t),a,r)[:,None]
def violin(n,d,sl=0,v=1):
    t=T(d);vib=1+.0065*np.sin(2*np.pi*5.8*t)*np.clip((t-.09)*6,0,1);fr=f(n)*vib*2**(sl/12*np.exp(-t*32))
    x=saw(fr,d)+.6*saw(fr*1.0035,d,.4)+.6*saw(fr*.9967,d,.7);y=filt(x,220,5200)
    y=.55*y+.8*filt(x,420,620)+.7*filt(x,1000,1500)+.5*filt(x,2300,3300);y+=filt(noise(d),2500,6000)*.02
    return y*adsr(len(t),.022,.05)*(.82+.18*np.minimum(1,t*7))*.42*v
def choir(ns,d,a=.3,r=.3):
    t=T(d);o=np.zeros((len(t),2))
    for n in ns:
        for k in range(5):
            x=saw(f(n)*(1+rng.uniform(-.006,.006))*(1+.004*np.sin(2*np.pi*(4.8+rng.random())*t+rng.random()*6)),d,rng.random())
            y=filt(x,620,880)*1.1+filt(x,1050,1350)*.75+filt(x,2500,3100)*.3+filt(x,None,300)*.25;p=rng.uniform(.2,.8);o[:,0]+=y*p;o[:,1]+=y*(1-p)
    return o*adsr(len(t),a,r)[:,None]/len(ns)**.7*.5
def piano(n,d=1.6,v=1):
    t=T(d);x=0
    for k in range(1,9):x=x+np.sin(2*np.pi*f(n)*k*np.sqrt(1+.0004*k*k)*t)*np.exp(-t*(1.6+k*.9))/k**1.25
    return x*adsr(len(t),.002,.08)*v*.6
def bell(n,d=1.6):
    t=T(d);q=f(n);return (np.sin(2*np.pi*q*t+1.6*np.exp(-t*5)*np.sin(2*np.pi*q*3.5*t))*np.exp(-t*3.2)+.3*np.sin(2*np.pi*q*2.76*t)*np.exp(-t*6))*adsr(len(t),.001,.1)
# ---- Geräusche ----
def sweep(d,a,b,q=.5,shape=lambda u:np.sin(np.pi*u)**1.5):
    x=noise(d);n=len(x);out=np.zeros(n);H=512;w=np.hanning(H*2)
    for i in range(0,n-H*2,H):
        u=i/n;c=a*(b/a)**u;S=np.fft.rfft(x[i:i+H*2]*w);fr=np.fft.rfftfreq(H*2,1/R);out[i:i+H*2]+=np.fft.irfft(S*np.exp(-.5*(np.log((fr+1)/c)/q)**2))
    return out*shape(np.arange(n)/n)
def thunk():
    t=T(.35);return np.tanh((np.sin(2*np.pi*(118*t+2.4*(1-np.exp(-t*60))))*np.exp(-t*21)*1.3+filt(noise(.35),700,3200)*np.exp(-t*70)*1.6)*1.5)
def ting(q=3100,d=1.3):
    t=T(d);return sum(np.sin(2*np.pi*q*k*t)*np.exp(-t*(3+k*2.2))/(1+i) for i,k in enumerate((1,1.503,2.31,3.07)))*adsr(len(t),.001,.1)
def heart():
    t=T(.4);x=np.sin(2*np.pi*(62*t+1.6*(1-np.exp(-t*30))))*np.exp(-t*13);y=np.zeros(int(R*.8));y[:len(x)]+=x;k=int(.2*R);y[k:k+len(x)]+=x*.7;return np.tanh(y*1.8)
def roar(d,a=.15,hold=.35):
    """Jubel: viele Stimmen (geformtes Rauschen plus gleitende Rufe) und Klatschen"""
    n=int(R*d);t=T(d);o=np.zeros((n,2))
    for lo,hi,g in((350,900,1),(850,1500,.8),(2200,3300,.35)):
        for c in(0,1):o[:,c]+=filt(noise(d),lo,hi)*g*(.8+.2*np.sin(2*np.pi*rng.uniform(.8,2)*t+rng.random()*6))
    for k in range(46):
        s=rng.uniform(0,d*.55);l=min(d-s,rng.uniform(.5,1.5));tt=T(l);fr=rng.uniform(170,520)*(1+.35*np.sin(np.pi*tt/l))*(1+.01*np.sin(2*np.pi*6*tt));x=saw(fr,l);x=filt(x,600,1000)+.7*filt(x,1100,1500)+.3*filt(x,2500,3300);x*=np.sin(np.pi*np.clip(tt/l,0,1))**.7*.34;i=int(s*R);p=rng.random();x=x[:n-i];o[i:i+len(x),0]+=x*p;o[i:i+len(x),1]+=x*(1-p)
    c=np.zeros((n,2))
    for k in range(int(150*d)):
        i=int(rng.random()*(n-900));p=rng.random();x=rng.standard_normal(700)*np.exp(-np.arange(700)/130)*rng.uniform(.2,.8);c[i:i+700,0]+=x*p;c[i:i+700,1]+=x*(1-p)
    o+=np.stack([filt(c[:,0],900,3500),filt(c[:,1],900,3500)],1)*1.3
    e=np.minimum(1,t/a)*np.where(t<d*hold,1,np.exp(-(t-d*hold)*3.2/(d*(1-hold))));return o*(e*adsr(n,.01,.2))[:,None]*.5
import sys
LV={}
if '-v' in sys.argv:
    def merk(fn,nm):
        def g(*a,**k):
            y=fn(*a,**k);put.nm=nm;return y
        return g
    for nm in('koto','guitar','bass','strings','violin','choir','piano','bell','taiko','boom','heart','thunk','ting','roar','sweep','tom'):globals()[nm]=merk(globals()[nm],nm)
    alt=put
    def put(bus,t,x,g=1,pan=0,send=0,sb=None):
        nm=getattr(put,'nm','trommel');put.nm='trommel';LV.setdefault((nm,'finale' if t>=25.4 else 'kampf' if 6<=t<18 and not 13.4<t<14.9 else 'ruhig'),[]).append(g*np.sqrt((x**2).mean()));alt(bus,t,x,g,pan,send,sb)
bar=lambda k:k*4*B
CH={'F':(41,[65,69,72]),'G':(43,[67,71,74]),'Em':(40,[64,67,71]),'Am':(45,[64,69,72]),'E':(40,[64,68,71]),'C':(36,[64,67,72]),'Dm':(38,[65,69,74])}
# ===== 0-6 s: Stille, Herzschlag, Koto =====
for t in(.15,1.05,1.95,3.0):put(dry,t,heart(),.55)
put(dry,0,strings([45,52],4.6,1.4,.4,900),.34,send=.4)
put(dry,3,strings([57,64,69],2.3,.9,.1,1800),.3,send=.4)
for t,n in((.6,'E5'),(1.5,'A4'),(1.875,'C5'),(2.25,'D5'),(2.625,'E5'),(3.0,'G5'),(3.1875,'E5'),(3.375,'D5'),(3.75,'C5'),(4.125,'A4')):put(dry,t,koto(m(n),1.8),1.1,rng.uniform(-.4,.4),.5)
for t,g in((1.5,.9),(2.25,.8),(3,1),(3.75,.5),(3.9375,.55),(4.125,.7),(4.5,1)):put(dry,t,taiko(),.62*g,0,.35)
for t in(1.5,2.25,3):put(sfx,t,filt(noise(.12),900,5000)*np.exp(-T(.12)*55),.55,0,.8)
put(sfx,.55,ting(2900),.13,.3,.8);put(sfx,4.55,sweep(.72,300,6000,.6,lambda u:u**2.5),.5,send=.3)
put(sfx,5.25,ting(2350,1.8),.2,0,.9);put(sfx,5.25,boom(1.2),.5);put(sfx,5.27,sweep(.75,2500,400),.4,send=.4)
for i in range(8):put(dry,5.25+i*B/4,SN,.16+.045*i,0,.15)
# ===== 6-13.5 s und 15-18 s: Kampf =====
drop=[(4,'Am','F'),(5,'G','E'),(6,'Am','F'),(7,'G','Am'),(8,'F','E'),(10,'F','G'),(11,'Am','E')]
rif={4:'A4 C5 E5 A5 G5 E5 C5 D5',5:'B4 D5 G5 B5 G#5 E5 B4 E5',6:'A5 G5 E5 C5 A4 C5 F5 A5',7:'B5 A5 G5 D5 E5 A5 C6 E6',8:'C6 A5 F5 A5 B5 G#5 E5 G#5',10:'A5 C6 F5 A5 B5 D6 G5 B5',11:'C6 E6 A5 C6 B5 G#5 E5 B5'}
lead={4:[('A4',3),('E5',3),('D5',2)],5:[('D5',3),('B4',1),('E5',4)],6:[('C5',2),('E5',2),('A5',3),('G5',1)],7:[('G5',3),('B5',1),('A5',4)],8:[('A5',2),('C6',2),('B5',4)],10:[('C6',3),('A5',1),('D6',3),('B5',1)],11:[('E6',4),('G#5',2),('B5',2)]}
for k,a,b in drop:
    t0=bar(k)
    for h,c in enumerate((a,b)):
        rt,ns=CH[c];th=t0+h*2*B
        put(dry,th,strings(ns,2*B+.05,.03,.08,3200),.22,send=.3)
        for e in range(4):
            tt=th+e*B/2;put(dry,tt,bass(rt,B/2*.95),.26)
            if e in(0,3):power(tt,rt if rt>=40 else rt+12,B*.9 if e==0 else B/2,.2)
            else:
                for q in(0,B/4):power(tt+q,rt if rt>=40 else rt+12,.1,.17,True)
    for i,n in enumerate(rif[k].split()):put(dry,t0+i*B/2,koto(m(n),.8),.8,-.35 if i%2 else .35,.25)
    t=t0
    for n,l in lead[k]:put(dry,t,violin(m(n),l*B/2*.97,-1.2),.66,.08,.32);t+=l*B/2
    for q in range(4):
        put(dry,t0+q*B,K,.62);put(dry,t0+(q+.5)*B,SN if q%2==0 or k in(10,11) else SN,.36,0,.12)
        if k>=10:put(dry,t0+(q+.75)*B,K,.45)
        for z in range(2):put(dry,t0+(q+z/2)*B,HO if z else HH,.13,.35)
    put(dry,t0,taiko(),.4,0,.2);put(dry,t0+3*B/2*2,taiko(1.2),.3,-.3,.2)
for t in(6,9,10.5,12.75,15,16.5):put(dry,t,CR,.2,rng.uniform(-.5,.5),.3)
for i,p in enumerate((180,180,150,150,120,120,95,95)):put(dry,13.5-B*2+i*B/4+B*0,tom(p),.3,(i-4)/6,.15)
# ===== 13.5-15 s: Durchatmen =====
put(dry,13.5,boom(1.6),.4);put(dry,13.5,strings([57,60,64,69],1.6,.12,.3,1700),.42,send=.6)
for t,n in((13.5,'A5'),(13.875,'C6'),(14.25,'B5'),(14.4375,'E6')):put(dry,t,piano(m(n),1.8),.55,.1,.7)
put(sfx,14.25,sweep(.78,300,7000,.6,lambda u:u**2.6),.5,send=.2)
# ===== 18-21 s: Stille =====
put(dry,18,boom(2.2),.55,0,.4)
for t in(18.3,19.2,20.1,20.75):put(dry,t,heart(),.75)
for t,n,l in((18.375,'A5',2.4),(18.75,'C6',2.2),(19.5,'B5',2),(20.25,'E5',1.6)):put(dry,t,piano(m(n),l),.6,0,1.1)
put(dry,19.2,strings([81,88],1.8,1.2,.05,6000),.10,send=.7)
put(sfx,20.6,ting(3300,1.6),.2,0,1)
# ===== 21-24 s: der letzte Flug =====
put(sfx,21.1,boom(1.4),.7);put(sfx,21.08,sweep(.7,3500,300),.8,send=.5)
for t,ns in((21.45,[52,59,64,68]),(22.125,[53,60,65,69]),(22.6875,[55,62,67,71]),(23.25,[56,64,68,71,76])):
    d=.72 if t<23 else .76;put(dry,t,choir(ns,d+.1,.06,.12),.62,send=.6);put(dry,t,strings([n+12 for n in ns],d+.05,.05,.08,3600),.32,send=.4);put(dry,t,taiko(.9),.6,0,.3);put(dry,t,bass(ns[0]-12,d),.34)
t=21.75;g=.22
while t<23.6:put(dry,t,taiko(1+.25*(rng.random()>.6),.5),g,rng.uniform(-.5,.5),.2);u=(t-21.75)/1.85;t+=B/2 if u<.4 else B/4;g+=.018
for i in range(20):put(dry,22.7+i*B/8,koto(m(['E5','F5','G#5','B5','C6','E6'][i%6])+(12 if i>11 else 0),.5),.3+.02*i,(i%5-2)/3,.3)
put(sfx,21.9,sweep(1.95,250,9000,.7,lambda u:u**3),.95,send=.1)
# ===== 24 s: Einschlag, dann Stille =====
fade=int(23.93*R);cut=int(24*R);dry[fade:cut]*=np.linspace(1,0,cut-fade)[:,None];wet[fade:cut]*=np.linspace(1,0,cut-fade)[:,None];dry[cut:]=0;wet[cut:]=0
put(sfx,24,thunk(),1);put(sfx,24.0,boom(2.6),1.0,0,.4);put(sfx,24,ting(1900,2.4),.22,0,1.2);put(dry,24.38,CR,.34,0,.5);put(dry,24.38,taiko(.8,1.2),.7,0,.4)
put(sfx,24.42,sweep(.9,5000,200),.7,send=.5)
for t in(24.42,24.58):put(dry,t,taiko(1),.8,0,.3);put(dry,t,SN,.4,0,.3)
for i in range(6):put(dry,25.125+i*B/6,SN,.18+.04*i,0,.2)
put(sfx,24.9,sweep(.62,400,8000,.6,lambda u:u**2.4),.6)
# ===== 25.5-34.5 s: Finale =====
fin=[(17,'F','G'),(18,'Em','Am'),(19,'F','G'),(20,'C','C'),(21,'F','G')]
mel={17:[('A5',3),('C6',1),('B5',3),('G5',1)],18:[('E5',1),('G5',1),('B5',2),('C6',3),('B5',1)],19:[('A5',1),('B5',1),('C6',2),('D6',3),('B5',1)],20:[('E6',5),('D6',1),('C6',1),('D6',1)],21:[('C6',2),('A5',2),('D6',2),('E6',2)]}
for k,a,b in fin:
    t0=bar(k)
    for h,c in enumerate((a,b)):
        rt,ns=CH[c];th=t0+h*2*B;put(dry,th,strings([n+12 for n in ns]+[ns[0]],2*B+.08,.02,.1,4200),.27,send=.35);put(dry,th,choir(ns,2*B+.1,.05,.12),.5,send=.4)
        for e in range(4):put(dry,th+e*B/2,bass(rt,B/2*.95),.27)
        power(th,rt if rt>=40 else rt+12,2*B*.95,.19)
        for i in range(8):put(dry,th+i*B/4,bell(ns[i%3]+12+(12 if i%4==3 else 0),.6),.11,(-1)**i*.6,.4)
    t=t0
    for n,l in mel[k]:
        put(dry,t,violin(m(n),l*B/2*.98,-1),.74,.06,.36);put(dry,t,violin(m(n)-12,l*B/2*.98,-1),.26,-.3,.3);put(dry,t,koto(m(n),1.2),.7,-.2,.3);t+=l*B/2
    for q in range(4):
        put(dry,t0+q*B,K,.62);put(dry,t0+(q+.5)*B,K,.4)if q in(1,3)else None
        if q in(1,3):put(dry,t0+q*B,SN,.44,0,.2)
        for z in range(4):put(dry,t0+(q+z/4)*B,HO if z==2 else HH,.13 if z%2==0 else .07,.35)
    put(dry,t0,CR,.24,rng.uniform(-.5,.5),.3)
for i,p in enumerate((200,200,170,170,140,140,110,110)):put(dry,33-B*2+i*B/4,tom(p),.3,(i-4)/6,.15)
rt,ns=CH['C'];put(dry,33,strings([48,55,60,64,67,72,76],1.7,.01,1.3,4200),.62,send=.5);put(dry,33,choir([60,64,67,72],1.7,.02,1.2),.42,send=.5);power(33,48,1.7,.24);put(dry,33,bass(36,1.5),.4);put(dry,33,CR,.34,0,.4);put(dry,33,boom(1.6),.45);put(dry,33,violin(m('C6'),1.35,-1),.42,0,.4);put(dry,33,K,.6)
for i,n in enumerate(('C5','E5','G5','C6','E6','G6','C7')):put(dry,33+i*.055,koto(m(n),1.4),.7,(i-3)/4,.5)
# ===== Würfe, Treffer, Jubel =====
REL=[6.5,8,9.1,11,11.75,12.5,15.6,17];HIT=[7.125,8.625,9.75,11.25,12,12.75,16.125,17.625]
for a,b in zip(REL,HIT):d=b-a+.1;put(sfx,a-.06,sweep(max(.28,d),900,3800,.55,lambda u:np.sin(np.pi*u)**.8),.5,rng.uniform(-.3,.3),.15)
for i,b in enumerate(HIT):put(sfx,b,thunk(),.85,0,.2);put(sfx,b,ting(2100+120*i,.9),.14,.2,.6)
for t,d,g in((9.8,1.5,.5),(12.8,1.7,.58),(17.65,.9,.42),(24.4,4.2,.85),(27,4.5,.62),(33,1.5,.6)):put(sfx,t,roar(d),g,send=.25)
put(sfx,15,sweep(.5,400,2600),.5);put(sfx,27,taiko(.85),.8);put(sfx,27,sweep(.6,2500,250),.5,send=.4);put(sfx,26.25,boom(.9),.45)
for j in range(9):put(sfx,28.5+j*.1,ting(1318*2**([0,2,4,7,9,12,14,16,19][j]/12),.6),.07,(j-4)/6,.4)
for t in(28.9,29.7,30.35,31.2,31.9):put(sfx,t,filt(noise(.9),None,1100)*np.exp(-T(.9)*7),.42,rng.uniform(-.7,.7),.6);put(sfx,t+.12,filt(noise(.8),4000,9000)*np.exp(-T(.8)*5)*(rng.random(int(R*.8))>.985)*3,.4,rng.uniform(-.7,.7),.4)
# ---- Hall und Summe ----
def verb(x,d,dec):
    n=int(R*d);t=np.arange(n)/R;o=np.zeros_like(x)
    for c in(0,1):h=filt(rng.standard_normal(n),220,6500)*np.exp(-t*dec);h*=np.minimum(1,t/.012);h/=np.sqrt((h**2).sum());o[:,c]=fftconvolve(x[:,c],h)[:len(x)]
    return o
mus=dry+verb(wet,1.8,3.4)*.8
# Musik macht bei den Treffern kurz Platz
g=np.ones(N)
for b in HIT:i=int(b*R);n=int(.22*R);g[i:i+n]*=1-.35*np.linspace(1,0,n)
mix=mus*g[:,None]*.8+(sfx+verb(sfw,2.2,2.6)*.8)*.9
mix=np.stack([filt(mix[:,c],28) for c in(0,1)],1)
def limit(x,th=.89):
    x=np.tanh(x*.9)/.9 if False else x
    pk=np.abs(x).max(1);from scipy.ndimage import maximum_filter1d,uniform_filter1d
    e=maximum_filter1d(pk,int(.006*R)*2+1);gain=np.minimum(1,th/np.maximum(e,1e-6));gain=uniform_filter1d(__import__('scipy.ndimage',fromlist=['x']).minimum_filter1d(gain,int(.02*R)),int(.02*R));return np.clip(x*gain[:,None],-th,th)
# Dramaturgie: leiser Anfang, Kampf, Stille, Finale
auto=np.interp(np.arange(N)/R,[0,4.4,5.2,6,13.3,13.6,15,17.9,18.1,20.9,21.1,23.9,24,25.4,25.6,34],[.38,.5,.62,.56,.58,.42,.6,.62,.36,.36,.5,.62,.66,.56,.66,.66]);mix*=auto[:,None]
mix=mix-.45*np.stack([filt(mix[:,c],None,75) for c in(0,1)],1);mix=np.where(np.abs(mix)>.6,np.sign(mix)*(.6+.5*np.tanh((np.abs(mix)-.6)/.5)),mix);mix=limit(mix)
e=np.ones(N);n=int(.6*R);e[int(34.4*R):]=0;e[int(34.4*R)-n:int(34.4*R)]=np.linspace(1,0,n);mix*=e[:,None]
sf.write('/tmp/neun.wav',mix[:int(R*34.5)],R)
subprocess.run('ffmpeg -y -loglevel error -i /tmp/neun.wav -c:a libmp3lame -b:a 160k -id3v2_version 0 -write_xing 1 ../public/neun.mp3',shell=True,check=True)
for a in np.arange(0,34.5,1.5):
    s=mix[int(a*R):int((a+1.5)*R)];S=np.abs(np.fft.rfft(s.mean(1)))**2;fr=np.fft.rfftfreq(len(s),1/R);bd=[S[(fr>=u)&(fr<v)].sum() for u,v in((20,120),(120,500),(500,2000),(2000,6000),(6000,16000))];tt=sum(bd)+1e-9
    print(f'{a:5.1f}s rms {20*np.log10(np.sqrt((s**2).mean())+1e-9):6.1f} peak {np.abs(s).max():.2f}  bass/mid/hoch '+' '.join(f'{100*b/tt:3.0f}' for b in bd))

for k in sorted(LV):print(k,round(20*np.log10(np.mean(LV[k])),1),len(LV[k]))

# Prüfung: Ist die Melodie der lauteste Ton im Bereich 380-1800 Hz?
def treffer(teil,von):
    ok=n=0
    for k in teil:
        t=bar(k)
        for q,l in von[k]:
            if l>=2:
                i=int((t+.08)*R);x=mix[i:i+int(.26*R)].mean(1)*np.hanning(int(.26*R));S=np.abs(np.fft.rfft(x,R));z=380+np.argmax(S[380:1800]);n+=1;ok+=abs(12*np.log2(z/f(m(q))))%12<.7 or abs(12*np.log2(z/f(m(q))))%12>11.3
            t+=l*B/2
    return ok,n
print('Melodie vorn: Kampf',treffer(lead,lead),'Finale',treffer(mel,mel))
