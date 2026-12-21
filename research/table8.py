# One table: every weight, same recordings, same estimator. Window MAE (10 s, 1 s hop), share within 5 bpm, whole-clip MAE.
import json, glob, os, numpy as np, sys
rows = {}
IDS={os.path.basename(f)[:-5] for f in glob.glob("res_tb/*.json")}
def add(name, rid, ref, ref_w, w, a, sec, src, lic):
    if rid not in IDS: return
    r = rows.setdefault(name, {'src': src, 'lic': lic, 'win': [], 'all': [], 'sec': [], 'ids': set()})
    if a is None or not len(w): return
    n = min(len(w), len(ref_w)); e = np.abs(np.array(w[:n]) - np.array(ref_w[:n]))
    r['win'] += list(e); r['all'].append(abs(a - ref)); r['sec'].append(sec); r['ids'].add(rid)
LIC_OR = {'ME': 'MIT', 'PhysNet': '?', 'TSCAN': '?', 'EfficientPhys': '?', 'PhysFormer': '?', 'RhythmMamba': '?', 'PhysMamba': '?'}
for f in glob.glob('res_or/*.json'):
    name = os.path.basename(f)[:-5]
    for rid, v in json.load(open(f)).items(): add('open-rppg ' + name, rid, v['ref'], v['ref_w'], v['w'], v['all'], v['sec'], 'open-rppg', LIC_OR.get(name.split('-')[0].split('.')[0], '?'))
for f in glob.glob('res_tb/*.json'):
    d = json.load(open(f))
    for k, v in d['m'].items():
        if v: add('toolbox ' + k[:-4], d['id'], d['ref'], d['ref_w'], v['w'], v['all'], v['sec'], 'rPPG-Toolbox', 'RAIL')
for f in glob.glob('res_cls/*.json'):
    d = json.load(open(f))
    for k, v in d['m'].items(): add(k, d['id'], d['ref'], d['ref_w'], v['w'], v['all'], 0, 'classical', 'n/a')
common = set.intersection(*[r['ids'] for r in rows.values() if r['ids']]) if rows else set()
print('recordings per model:', {k: len(v['ids']) for k, v in rows.items()})
out = sorted(((k, np.mean(v['win']), np.mean(np.array(v['win']) <= 5) * 100, np.mean(v['all']), np.mean(v['sec']) if v['sec'] else 0, v['lic'], len(v['ids'])) for k, v in rows.items() if v['win']), key=lambda r: r[1])
print(f"{'model':45s} {'win MAE':>8s} {'<=5bpm%':>8s} {'clip MAE':>8s} {'x RT':>6s}  lic  n")
for r in out: print(f"{r[0]:45s} {r[1]:8.2f} {r[2]:8.1f} {r[3]:8.2f} {r[4]:6.2f}  {r[5]:4s} {r[6]}")
json.dump(out, open('table.json', 'w'))
