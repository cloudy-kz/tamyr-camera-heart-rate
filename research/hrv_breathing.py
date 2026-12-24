"""Heart rate variability and breathing from the face against the finger sensor, 60 s recordings.
Usage: python hrv_breathing.py traces    (traces come from tools/capture.mjs)
The original sensor files are fetched into ./pw and ./mt. Output: results_hrv_breathing.txt"""
import sys,os,urllib.request
import json,glob,numpy as np
from datetime import datetime
from scipy.signal import butter,sosfiltfilt,find_peaks,welch
from scipy.interpolate import CubicSpline
ts=lambda s:datetime.fromisoformat(s.strip()).timestamp()
def beats(t,x,hr,fs=250):
    g=np.arange(t[0],t[-1],1/fs); y=CubicSpline(t,x)(g)
    y=sosfiltfilt(butter(2,[max(.5,hr/60*.6),min(8,hr/60*2.2)],'band',fs=fs,output='sos'),y)
    p,_=find_peaks(y,distance=int(fs*60/hr*.6),height=0); return g[p]
def clean(b):
    rr=np.diff(b)*1000; m=np.median(rr); ok=abs(rr-m)<.25*m; d=np.diff(rr)[ok[1:]&ok[:-1]]
    return dict(rmssd=np.sqrt(np.mean(d**2)) if len(d)>5 else np.nan, sdnn=rr[ok].std() if ok.sum()>5 else np.nan, ok=ok.mean(), n=len(rr))
def hrof(t,x):
    g=np.arange(t[0],t[-1],1/50); y=np.interp(g,t,x); f,p=welch(y-y.mean(),50,nperseg=min(len(y),1024),nfft=8192); m=(f>.8)&(f<3); return f[m][p[m].argmax()]*60
def rr_spec(g,y,fs):
    y=sosfiltfilt(butter(2,[.12,.5],'band',fs=fs,output='sos'),y); f,p=welch(y,fs,nperseg=min(len(y),int(40*fs)),nfft=8192); m=(f>=.13)&(f<=.5); k=p[m].argmax(); near=abs(f[m]-f[m][k])<.03; return f[m][k]*60, p[m][near].sum()/p[m].sum()
def ifr(b): # respiration from beat intervals
    rr=np.diff(b); m=np.median(rr); ok=abs(rr-m)<.25*m; g=np.arange(b[1],b[-1],.25); return rr_spec(g,np.interp(g,b[1:][ok],rr[ok]),4)
B='https://huggingface.co/datasets/kyegorov/mcd_rppg/resolve/main/'
def fetch(path,to):
    if not os.path.exists(to): os.makedirs(os.path.dirname(to),exist_ok=True); urllib.request.urlretrieve(B+path,to)
out=[]
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    r=json.load(open(f)); i=r['id']; 
    n,s=i.split('_'); fetch(f'ppg/{i}.PW','pw/'+i); fetch(f'meta/{n}_FullHDwebcam_{s}.txt','mt/'+i)
    a=[l.split(maxsplit=1) for l in open('pw/'+i) if len(l.split())==3]; v=np.array([float(x[0]) for x in a]); at=np.array([ts(x[1]) for x in a])
    k=np.arange(len(at)); s,c=np.polyfit(k,at,1); 
    t0=next(ts(l.split(maxsplit=1)[1]) for l in open('mt/'+i) if len(l.split())==3); T=k*s+c-t0
    t=np.array(r['t']); w=(T>=t[0])&(T<=t[-1]); b=np.array(r['bvp'],float); g=np.isfinite(b)
    hr=hrof(T[w],v[w]); R=clean(beats(T[w],v[w],hr)); E=clean(beats(t[g],b[g],hr))
    raw,q0=rr_spec(None,np.interp(np.arange(t[0],t[-1],.1),T[w],sosfiltfilt(butter(2,.5,fs=1/s,output='sos'),v[w])),10)
    rf,q1=ifr(beats(T[w],v[w],hr)); G=np.arange(t[0],t[-1],.1); ny=np.array(r['nose'])[:,1]; nr,q2=rr_spec(G,np.interp(G,t,ny),10); ef,q3=ifr(beats(t[g],b[g],hr))
    out.append((i,r['split'],1/s,hr,R['rmssd'],E['rmssd'],R['sdnn'],E['sdnn'],R['ok'],E['ok'],float(r['resp']),raw,rf,nr,ef))
    print(i,r['split'],'fs%.1f hr%.0f | rmssd ref %.0f face %.0f | sdnn ref %.0f face %.0f | ok %.2f %.2f | resp label %.0f  finger base %.1f rsa %.1f | nose %.1f face rsa %.1f'%out[-1][2:])
o=np.array([x[2:] for x in out],float); 
def st(a,b,n):
    m=np.isfinite(a)&np.isfinite(b); print(n,'n',m.sum(),'MAE %.1f bias %.1f r %.2f guess-median MAE %.1f'%(abs(a-b)[m].mean(),(b-a)[m].mean(),np.corrcoef(a[m],b[m])[0,1],abs(a[m]-np.median(a[m])).mean()))
st(o[:,2],o[:,3],'RMSSD'); st(o[:,4],o[:,5],'SDNN'); q=(o[:,6]>.95)&(o[:,7]>.95); st(o[q,2],o[q,3],'RMSSD clean'); st(o[q,4],o[q,5],'SDNN clean')
st(o[:,9],o[:,10],'finger refs agree?'); g=abs(o[:,9]-o[:,10])<2; ref=(o[:,9]+o[:,10])/2; print('agreeing refs',g.sum()); st(ref[g],o[g,11],'resp nose'); st(ref[g],o[g,12],'resp face rsa'); st(o[:,8],o[:,11],'nose vs label'); st(ref[g],o[g,8],'label vs refs')
