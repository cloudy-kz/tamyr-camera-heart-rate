# Every rPPG-Toolbox released weight, run the way its trainer runs it, on the same recordings and HR estimator.
import sys, os, json, glob, time, re, numpy as np, cv2, torch, yaml
sys.path.insert(0, 'tb'); torch.set_num_threads(8)
from bench_common import load_rec, windows
D, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
DEF = {'PHYSNET': {'FRAME_NUM': 64}, 'iBVPNet': {'FRAME_NUM': 160, 'CHANNELS': 3}, 'TSCAN': {'FRAME_DEPTH': 10}, 'EFFICIENTPHYS': {'FRAME_DEPTH': 10},
  'PHYSFORMER': {'PATCH_SIZE': 4, 'DIM': 96, 'FF_DIM': 144, 'NUM_HEADS': 4, 'NUM_LAYERS': 12, 'THETA': 0.7},
  'FactorizePhys': {'FRAME_NUM': 160, 'CHANNELS': 3, 'MD_FSAM': False, 'MD_TYPE': 'NMF', 'MD_TRANSFORM': 'T_KAB', 'MD_R': 1, 'MD_S': 1, 'MD_STEPS': 4, 'MD_INFERENCE': True, 'MD_RESIDUAL': True}}
cfgs = {}
for y in glob.glob('tb/configs/infer_configs/*.yaml'):
    c = yaml.safe_load(open(y)); p = os.path.basename(c.get('INFERENCE', {}).get('MODEL_PATH', '')); p and cfgs.setdefault(p, c)
def build(c):
    from neural_methods.model.DeepPhys import DeepPhys
    from neural_methods.model.TS_CAN import TSCAN
    from neural_methods.model.EfficientPhys import EfficientPhys
    from neural_methods.model.PhysNet import PhysNet_padding_Encoder_Decoder_MAX
    from neural_methods.model.PhysFormer import ViT_ST_ST_Compact3_TDC_gra_sharp
    from neural_methods.model.iBVPNet import iBVPNet
    from neural_methods.model.RhythmFormer import RhythmFormer
    pp = c['TEST']['DATA']['PREPROCESS']; L = pp['CHUNK_LENGTH']; S = pp['RESIZE']['H']; M = c['MODEL']; n = M['NAME']
    for k, d in DEF.items(): M[k] = {**d, **(M.get(k) or {})}
    if n == 'DeepPhys': return DeepPhys(img_size=S)
    if n == 'Tscan': return TSCAN(frame_depth=M['TSCAN']['FRAME_DEPTH'], img_size=S)
    if n == 'EfficientPhys': return EfficientPhys(frame_depth=M['EFFICIENTPHYS']['FRAME_DEPTH'], img_size=S)
    if n == 'Physnet': return PhysNet_padding_Encoder_Decoder_MAX(frames=M['PHYSNET']['FRAME_NUM'])
    if n == 'PhysFormer':
        P = M['PHYSFORMER']; return ViT_ST_ST_Compact3_TDC_gra_sharp(image_size=(L, S, S), patches=(P['PATCH_SIZE'],) * 3, dim=P['DIM'], ff_dim=P['FF_DIM'], num_heads=P['NUM_HEADS'], num_layers=P['NUM_LAYERS'], dropout_rate=M['DROP_RATE'], theta=P['THETA'])
    if n == 'iBVPNet': return iBVPNet(frames=L, in_channels=M['iBVPNet']['CHANNELS'])
    if n == 'RhythmFormer': return RhythmFormer()
    if n == 'PhysMamba':
        from neural_methods.model.PhysMamba import PhysMamba; return PhysMamba()
    if n == 'FactorizePhys':
        from neural_methods.model.FactorizePhys.FactorizePhys import FactorizePhys
        F = M['FactorizePhys']; md = {k.lower(): v for k, v in F.items() if k.startswith('MD_')}; md['md_type'] = F['MD_TYPE']
        md = {'FRAME_NUM': F['FRAME_NUM'], 'MD_TYPE': F['MD_TYPE'], 'MD_FSAM': F['MD_FSAM'], 'MD_TRANSFORM': F.get('MD_TRANSFORM', 'T_KAB'), 'MD_S': F['MD_S'], 'MD_R': F['MD_R'], 'MD_STEPS': F['MD_STEPS'], 'MD_INFERENCE': F['MD_INFERENCE'], 'MD_RESIDUAL': F['MD_RESIDUAL']}
        return FactorizePhys(frames=F['FRAME_NUM'], md_config=md, in_channels=F['CHANNELS'], dropout=M['DROP_RATE'], device=torch.device('cpu'))
    raise KeyError(n)
def prep(x, kinds):  # x: (T,H,W,3) float
    out = []
    for k in kinds:
        if k == 'Raw': out.append(x)
        elif k == 'Standardized': out.append((x - x.mean()) / (x.std() + 1e-7))
        elif k == 'DiffNormalized':
            d = (x[1:] - x[:-1]) / (x[1:] + x[:-1] + 1e-7); d = d / (d.std() + 1e-7); out.append(np.concatenate([d, np.zeros_like(d[:1])]))
    return np.nan_to_num(np.concatenate(out, -1)).astype(np.float32)
@torch.no_grad()
def run(model, c, crops):
    pp = c['TEST']['DATA']['PREPROCESS']; L = pp['CHUNK_LENGTH']; S = pp['RESIZE']['H']; n = c['MODEL']['NAME']
    x = np.stack([cv2.resize(f, (S, S), interpolation=cv2.INTER_AREA) for f in crops]).astype(np.float32)
    pred = []
    for s in range(0, len(x) - L + 1, L):   # non-overlapping chunks, like the toolbox
        ch = prep(x[s:s + L], pp['DATA_TYPE'])
        if n in ('DeepPhys', 'Tscan', 'EfficientPhys'):
            t = torch.from_numpy(ch).permute(0, 3, 1, 2).contiguous()
            if n == 'EfficientPhys': t = torch.cat([t, t[-1:]], 0)
            y = model(t).flatten()
        else:
            t = torch.from_numpy(ch).permute(3, 0, 1, 2)[None].contiguous()
            if n == 'PhysFormer': y = model(t, 2.0)[0]
            elif n == 'Physnet': y = model(t)[0]
            elif n == 'FactorizePhys': y = model(torch.cat([t, t[:, :, -1:]], 2))[0]
            else: y = model(t)
            y = y.flatten()
        y = y.numpy()[:L]
        if c['TEST']['DATA']['PREPROCESS']['LABEL_TYPE'] == 'DiffNormalized': y = np.cumsum(y)
        pred.append((y - y.mean()) / (y.std() + 1e-9))
    return np.concatenate(pred)
ARCH = {'deepphys': 'PURE_DeepPhys.pth', 'efficientphys': 'PURE_EfficientPhys.pth', 'physnet': 'PURE_PhysNet_DiffNormalized.pth', 'tscan': 'PURE_TSCAN.pth'}
for w in glob.glob('tb/final_model_release/*.pth'):
    b = os.path.basename(w)
    if b not in cfgs:
        for k, v in ARCH.items():
            if k in b.lower() and v in cfgs: cfgs[b] = cfgs[v]; break
weights = sorted(glob.glob('tb/final_model_release/*.pth'))
models = {}
for w in weights:
    b = os.path.basename(w)
    if 'BigSmall' in b or 'PhysMamba' in b or b not in cfgs: print('skip', b, flush=True); continue
    try:
        m = build(cfgs[b]); sd = torch.load(w, map_location='cpu'); sd = {k.replace('module.', '', 1): v for k, v in sd.items()}
        print(b, m.load_state_dict(sd, strict=False), flush=True); models[b] = m.eval()
    except Exception as e: print('FAIL', b, repr(e)[:200], flush=True)
for rec in json.load(open(os.path.join(D, 'manifest.json')))[:8]:
    fo = os.path.join(OUT, rec['id'] + '.json')
    if os.path.exists(fo): continue
    crops, T, ref_w, ref = load_rec(D, rec['id'], scale=1.5)
    res = {'id': rec['id'], 'split': rec['split'], 'ref': ref, 'ref_w': ref_w.tolist(), 'm': {}}
    for b, m in models.items():
        t0 = time.time()
        try:
            y = run(m, cfgs[b], crops); tt = T[:len(y)]
            w, a = windows(tt, y); res['m'][b] = {'w': w.tolist(), 'all': a, 'sec': (time.time() - t0) / (tt[-1] - tt[0])}
        except Exception as e: res['m'][b] = None; print('ERR', b, repr(e)[:200], flush=True)
    json.dump(res, open(fo, 'w'))
    print(rec['id'], 'ref', round(ref, 1), ' '.join(f"{k[:-4]}:{v['all']:.0f}" for k, v in res['m'].items() if v), flush=True)
