import os, numpy as np, cv2
from datetime import datetime
from scipy.signal import butter, filtfilt, detrend
T0, DUR = 10, 60
det = cv2.FaceDetectorYN.create(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'yunet.onnx'), '', (320, 240), 0.6)
def hr_of(x, fs):
    x = filtfilt(*butter(3, [0.7 / fs * 2, 3.5 / fs * 2], 'band'), detrend(np.asarray(x, float)))
    f = np.linspace(0.7, 3.5, 841); n = len(x); w = np.hanning(n) * x; k = np.arange(n)
    p = np.abs(np.exp(-2j * np.pi * np.outer(f, k) / fs) @ w) ** 2
    return f[p.argmax()] * 60, p.max() / p.sum()
def grid(t, x, fs=30.):
    g = np.arange(t[0], t[-1], 1 / fs); return g, np.interp(g, t, x)
def windows(t, x, fs=30.):
    t = np.asarray(t, float); x = np.asarray(x, float); ok = np.isfinite(x); t, x = t[ok], x[ok]
    g, y = grid(t, x, fs); out = []
    for s in np.arange(g[0], g[-1] - 10 + 1e-6, 1.0):
        m = (g >= s) & (g < s + 10); out.append(hr_of(y[m], fs)[0])
    return np.array(out), hr_of(y, fs)[0]
def load_rec(D, rid, scale=1.2, size=128):
    b = os.path.join(D, rid)
    ts = [datetime.fromisoformat(l.split(maxsplit=1)[1].strip()).timestamp() for l in open(b + '.meta') if len(l.split()) == 3]
    ts = np.array(ts) - ts[0]; ppg = np.array([float(l.split()[0]) for l in open(b + '.ppg') if l.strip()])
    cap = cv2.VideoCapture(b + '.avi'); crops, T, P, box, i = [], [], [], None, -1
    while True:
        ok, f = cap.read(); i += 1
        if not ok or i >= len(ts) or ts[i] >= T0 + DUR: break
        if ts[i] < T0: continue
        if i % 5 == 0 or box is None:
            _, fs_ = det.detect(cv2.resize(f, (320, 240)))
            if fs_ is not None:
                x, y, w, h = fs_[0][:4] * f.shape[1] / 320
                nb = np.array([x + w / 2, y + h / 2 - 0.1 * h, max(w, h) * scale])
                box = nb if box is None or abs(nb - box)[:2].max() > 0.3 * box[2] else box + 0.3 * (nb - box)
        if box is None: continue
        cx, cy, s = box; x0, y0, p = int(cx - s / 2), int(cy - s / 2), 400
        c = cv2.copyMakeBorder(f, p, p, p, p, cv2.BORDER_CONSTANT)[y0 + p:y0 + p + int(s), x0 + p:x0 + p + int(s)]
        crops.append(cv2.cvtColor(cv2.resize(c, (size, size), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)); T.append(ts[i]); P.append(ppg[i] if i < len(ppg) else np.nan)
    T = np.array(T); P = np.array(P); ok = ~np.isnan(P)
    ref_w, ref = windows(T[ok], P[ok])
    return np.stack(crops), T, ref_w, ref
