# Reproducing the experiments

Everything in `docs/RESEARCH.md` and `docs/ACCURACY.md` comes from these scripts. No video is stored in this repository.

## Data

[MCD-rPPG](https://huggingface.co/datasets/kyegorov/mcd_rppg) (CC BY 4.0): frontal FullHD webcam recordings with a synchronised finger PPG.
`download_mcd.py` picks 30 people with a fixed seed (2026), one recording each, alternating rest and after-exercise, and writes `manifest.json`.
The first 10 are the development split, the other 20 are the test split. The engine was never tuned on the test split.
About a third of the videos have a wrong frame rate in the file header, so frame times are read from the dataset's `.meta` timestamps.

## 1. Every published model on the same frames (Python)

```bash
python -m venv v && v/Scripts/pip install torch --index-url https://download.pytorch.org/whl/cpu
v/Scripts/pip install open-rppg opencv-python-headless scipy timm pyyaml
git clone --depth 1 https://github.com/ubicomplab/rPPG-Toolbox tb
curl -L -o yunet.onnx https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx
python one.py ../mcd res_or ME-chunk.rlap 8      # one open-rppg model, first 8 recordings
python tbbench.py ../mcd res_tb                    # all rPPG-Toolbox weights
python classic.py ../mcd res_cls                   # POS, CHROM, GREEN, LGI, PBV
python table8.py                                   # the comparison table, saved in results_8_recordings.txt
```

`bench_common.py` holds what all models share: face detection (YuNet, every 5 frames, smoothed box), face crops, and one heart-rate estimator (band-pass 0.7–3.5 Hz, Hann window, peak of the spectrum). The reference heart rate is computed from the finger PPG with the same estimator, over the same 10-second windows (1 s step) and over the whole clip.

FacePhys is not run: its licence allows academic research only.

## 2. The shipped app pipeline (browser)

```bash
python tools/serve.py --data path/to/mcd           # serves the app and the recordings, frame by frame
node tools/capture.mjs traces                       # runs tools/eval.html in headless Chrome: real tracker + network
node tools/replay.mjs traces test                   # scores src/engine.js on the test split
node research/scan_length.mjs traces test           # scans of 10 to 60 s, the app's default scan, and each part of the engine on its own
node research/compare_heldout.mjs traces research/res_or   # Tamyr against ME-rPPG on people it was not tuned on
python research/hrv_breathing.py traces             # why the app shows no HRV or breathing; saved in results_hrv_breathing.txt
EYES=1 node tools/capture.mjs eyes                  # eye openness per frame, for the blink counter
node research/blink_count.mjs eyes test             # blink counter against blink_labels.json; saved in results_blinks.txt
```

The output of the scoring, scan-length and ME-rPPG scripts is saved in `results_heldout.txt`. The first 8 recordings of the model comparison all belong to the development split, so never quote the engine's score on them as its accuracy.

`capture.mjs` needs `npm i playwright-core` and an installed Chrome. The traces hold per-frame colour averages, network output and head position, not images.
