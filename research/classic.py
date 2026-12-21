# Classical colour methods on the same crops (skin box of the face crop).
import sys, os, json, numpy as np
from bench_common import load_rec, windows
D, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
def pos(c, fs=30):
    l = int(1.6 * fs); h = np.zeros(len(c))
    for s in range(len(c) - l):
        n = c[s:s + l] / c[s:s + l].mean(0); S = n @ np.array([[0, 1, -1], [-2, 1, 1]]).T
        p = S[:, 0] + S[:, 0].std() / (S[:, 1].std() + 1e-9) * S[:, 1]; h[s:s + l] += p - p.mean()
    return h
def chrom(c):
    n = c / c.mean(0); x = 3 * n[:, 0] - 2 * n[:, 1]; y = 1.5 * n[:, 0] + n[:, 1] - 1.5 * n[:, 2]; return x - x.std() / y.std() * y
def lgi(c):
    n = c / c.mean(0); u, s, vt = np.linalg.svd(n.T @ n); P = np.eye(3) - np.outer(u[:, 0], u[:, 0]); return (n @ P.T)[:, 1]
def pbv(c):
    n = c / c.mean(0); pb = n.std(0) / np.linalg.norm(n.std(0)); Q = n.T @ n; w = np.linalg.solve(Q, pb); return n @ w
for rec in json.load(open(os.path.join(D, 'manifest.json')))[:16]:
    fo = os.path.join(OUT, rec['id'] + '.json')
    if os.path.exists(fo): continue
    crops, T, ref_w, ref = load_rec(D, rec['id'])
    c = crops[:, 40:110, 25:103].reshape(len(T), -1, 3).astype(float).mean(1)
    m = {}
    for k, f in (('POS', pos), ('CHROM', chrom), ('GREEN', lambda c: c[:, 1]), ('LGI', lgi), ('PBV', pbv)):
        w, a = windows(T, f(c)); m['classical ' + k] = {'w': list(w), 'all': a}
    json.dump({'id': rec['id'], 'split': rec['split'], 'ref': ref, 'ref_w': list(ref_w), 'm': m}, open(fo, 'w')); print(rec['id'], flush=True)
