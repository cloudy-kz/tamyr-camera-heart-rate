# Tamyr

**Free, open-source pulse check from your camera. It runs in the browser, works offline, and your video never leaves the device.**

[Русская версия](README.ru.md) · [Accuracy](docs/ACCURACY.md) · [Model comparison](docs/RESEARCH.md) · [Paid alternatives and prices](docs/ALTERNATIVES.md) (Russian)

Look at the camera for 30 seconds and get your heart rate. No account, no server, no limits. The code is MIT-licensed, so you can build it into your own product, including a commercial one.

*Tamyr* (тамыр) is Kazakh for "blood vessel" and "root".

## How accurate

Tested against a finger sensor on 20 people the app was not tuned on:

| | Result |
|---|---|
| Average error, 30 s scan | **1.1 bpm** |
| Scans within 5 bpm | 37 of 38 |
| Scans with no number because the signal was weak | 2 of 40 |

The test videos come from a webcam. Phones have not been tested against a sensor yet. The method and limits are in [ACCURACY.md](docs/ACCURACY.md).

## Instead of a paid service

| Service | Price | Runs on the device | Open source |
|---|---|---|---|
| **Tamyr** | **0** | yes | yes |
| Shen.AI | from €500 a month for 500 scans | yes | no |
| Upvio | $500 for 500 scans | not checked | no |
| Binah.ai | on request | not checked | no |
| NuraLogix DeepAffex | on request | no, cloud | no |
| Saqtau AI | not published | not checked | no |

Prices were checked on 21 December 2026. Sources and more services are in [ALTERNATIVES.md](docs/ALTERNATIVES.md). Paid services often add blood pressure, oxygen or stress. Tamyr measures pulse only, because we could not verify the rest.

## Which model is best

We ran 45 published models and methods on the same videos. The top results:

| Model | Error, bpm | Licence |
|---|---|---|
| ME-rPPG, chunk version | 1.65 | MIT |
| FactorizePhys (PURE weights) | 1.70 | RAIL, use restrictions |
| ME-rPPG, streaming version | 3.03 | MIT, used in Tamyr |
| POS, no neural network | 3.33 | none needed |

The full table, failed runs and caveats are in [RESEARCH.md](docs/RESEARCH.md).

## Run it

You need Python 3 to serve the files. There is nothing to build or install.

```bash
python tools/serve.py
```

Open http://localhost:8737 and allow the camera. The first visit downloads about 37 MB, after which the app works offline.

To host it, put the folder on any static host with HTTPS. Browsers only allow camera access over HTTPS or on localhost.

## What it does

- Checks light, face position and stillness before you start.
- Shows the reason instead of a number when the signal is weak.
- Measures from the camera or a video file.
- Keeps history on the device, with tags, a chart and export to PDF, CSV and JSON.
- Supports several profiles, light and dark themes, and Russian, Kazakh and English.

## How it works

1. MediaPipe finds the face and six areas of skin.
2. The ME-rPPG neural network and the POS colour method each extract a pulse signal.
3. The engine compares the signals every second, trusts the clean ones more, and withholds the reading when the result is unclear.

| Path | Contents |
|---|---|
| `src/engine.js`, `src/dsp.js` | Pulse engine, no dependencies |
| `src/tracker.js`, `src/face.js` | Face tracking and skin areas |
| `src/net.js`, `src/net-worker.js` | Neural network in a Web Worker |
| `src/app.js`, `index.html`, `styles.css` | Interface |
| `research/` | Scripts and saved results of the experiments |

Run the tests with `node --test tests/`.

## Help wanted

- Scans on real phones next to a pulse oximeter or chest strap
- Tests across skin tones and in dim light
- A native speaker to check the Kazakh interface
- Corrections to the price list

## Licence

The code is [MIT](LICENSE). Bundled models and libraries keep their own licences, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Tamyr is not a medical device.
