# One open-rppg model per process (keeps memory bounded), all recordings, cached per model.
import sys, os, json, time, logging, numpy as np
logging.disable(logging.WARNING); os.environ.setdefault('XLA_PYTHON_CLIENT_PREALLOCATE', 'false')
import rppg
from bench_common import load_rec, windows
D, OUT, name = sys.argv[1], sys.argv[2], sys.argv[3]; lim = int(sys.argv[4]) if len(sys.argv) > 4 else 999
os.makedirs(OUT, exist_ok=True); fo = os.path.join(OUT, name + '.json')
res = json.load(open(fo)) if os.path.exists(fo) else {}
m = rppg.Model(name)
for rec in json.load(open(os.path.join(D, 'manifest.json')))[:lim]:
    if rec['id'] in res: continue
    crops, T, ref_w, ref = load_rec(D, rec['id'])
    t0 = time.time()
    with m:
        for im, t in zip(crops, T - T[0]): m.update_face(im, t)
    bvp, bt = m.bvp(raw=False); el = time.time() - t0
    w, a = windows(np.asarray(bt) + T[0], np.asarray(bvp)) if len(bvp) > 300 else ([], None)
    res[rec['id']] = {'split': rec['split'], 'ref': ref, 'ref_w': list(ref_w), 'w': list(w), 'all': a, 'sec': el / (T[-1] - T[0])}
    json.dump(res, open(fo, 'w')); print(name, rec['id'], 'ref %.1f est %s  %.2fx' % (ref, a and round(a, 1), res[rec['id']]['sec']), flush=True)
