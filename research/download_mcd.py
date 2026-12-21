# 30 people, fixed seed, one recording each (rest / post-exercise alternating), frontal webcam
import csv,random,urllib.request,os,time,json
B="https://huggingface.co/datasets/kyegorov/mcd_rppg/resolve/main/"
rows=[r for r in csv.DictReader(open('db.csv',newline='')) if r['camera']=='FullHDwebcam']
by={}
for r in rows: by.setdefault(r['patient_id'],{})[r['step']]=r
ids=sorted(p for p,s in by.items() if {'before','after'}<=set(s)); pick=random.Random(2026).sample(ids,30)
man=[]
def get(p,o):
    if os.path.exists(o):return
    for k in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(B+p,headers={'User-Agent':'rppg-eval'}),timeout=180) as r,open(o+'.part','wb') as f:
                while (c:=r.read(1<<20)): f.write(c)
            os.replace(o+'.part',o);return
        except Exception as e: print(p,e,flush=True);time.sleep(15*(k+1))
    raise SystemExit('fail '+p)
for i,p in enumerate(pick):
    r=by[p]['after' if i%2 else 'before'];n=f"{p}_{r['step']}"
    for k,e in(('meta','.meta'),('ppg_sync','.ppg'),('video','.avi')): get(r[k],n+e)
    man.append(dict(id=n,split='dev' if i<10 else 'test',pulse=r['pulse'],resp=r['respiratory'],age=r['age'],sex=r['sex']));json.dump(man,open('manifest.json','w'));print(i,n,os.path.getsize(n+'.avi')>>20,'MB',flush=True)
