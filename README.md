# Tamyr: free heart rate monitor by camera

**Open-source rPPG in the browser. Measure your pulse with a phone or laptop camera, offline, and keep the video on your device. A free alternative to Binah.ai, Shen.AI and NuraLogix when you need pulse.**

[Русская версия](README.ru.md) · [Accuracy](docs/ACCURACY.md) · [45 models compared](docs/RESEARCH.md) · [Paid services and prices](docs/ALTERNATIVES.md)

![Tamyr on a phone: start screen, history and the model comparison](assets/social.png)

Look at the camera for 10 seconds and get your heart rate. No account, no server, no limits. The code is MIT-licensed, so you can build it into your own product, including a commercial one.

*Tamyr* (тамыр) is Kazakh for "blood vessel" and "root".

## How accurate

Tested against a finger sensor on 20 people the app was not tuned on:

| | Result |
|---|---|
| Average error, 10 s scan | **1.4 bpm** |
| Scans within 5 bpm | 53 of 54 |
| Scans with no number because the signal was weak | 6 of 60 |

The test videos come from a webcam. Phones have not been tested against a sensor yet. The method and limits are in [ACCURACY.md](docs/ACCURACY.md).

## Instead of a paid service

| Service | Price | Video processed | Pulse error it publishes | Open source |
|---|---|---|---|---|
| **Tamyr** | **0** | on the device | 1.4 bpm, 20 people | yes |
| Shen.AI | from €500 a month | on the device | 0.14 bpm, 35 people | no |
| Binah.ai | on request | on the device | 0.7 bpm, 4,246 people | no |
| VitalLens | free to 40 scans, then from $19 a month | cloud | 1.57 bpm, 422 people | API closed, clients open |
| Upvio | $500 for 500 scans | on the device | ±1 to 3 bpm | no |
| Saqtau AI | free app, Premium price not found | not stated | 3.1 bpm, 56 people | no |

Everyone tested different people in different conditions, so these errors do not rank the services. Paid services also sell HRV, breathing, blood pressure or stress. Tamyr measures pulse and counts blinks: in [our test](docs/ACCURACY.md#what-we-leave-out) HRV and breathing from the camera did not match the sensor. Sources, FDA status and seven more services are in [ALTERNATIVES.md](docs/ALTERNATIVES.md), checked on 21 December 2026.

## Which model is best

We ran 45 published models and methods on the same videos. The top results:

| Model | Error, bpm | Licence |
|---|---|---|
| ME-rPPG, chunk version | 1.65 | MIT |
| FactorizePhys (PURE weights) | 1.70 | RAIL, use restrictions |
| ME-rPPG, streaming version | 3.03 | MIT, used in Tamyr |
| POS, no neural network | 3.33 | none needed |

The full table, failed runs and caveats are in [RESEARCH.md](docs/RESEARCH.md).

## Put it on your site

```html
<iframe src="https://cloudy-kz.github.io/tamyr-camera-heart-rate/?mode=embed&lang=en" allow="camera; screen-wake-lock" title="Heart rate by camera" width="100%" height="680" style="border:0"></iframe>
```

Free, with no scan limit. Receiving the result and running it on a shared tablet are covered in [EMBED.md](docs/EMBED.md).

## Run it

Upload the files to any web host and open the address. There is no server code, no build step and nothing to install: it is plain HTML and JavaScript, and it also works from a subfolder.

1. On GitHub choose **Code → Download ZIP** and unpack it.
2. Upload the contents to your site, for example to `/pulse/`.
3. Open `https://your-site/pulse/` and allow the camera.

The site needs HTTPS, because browsers do not give camera access without it. The first visit downloads about 37 MB, after which the app works offline.

To try it on your own computer, use any static file server. One is included, for those who have Python: `python tools/serve.py`, then http://localhost:8737.

## What it does

- Checks light, face position and stillness before you start.
- Shows the reason instead of a number when the signal is weak.
- Measures from the camera or a video file.
- Counts blinks for a minute and offers a break from the screen: [how it was tested](docs/ACCURACY.md#blinks).
- Keeps history on the device, with tags, a chart and export to PDF, CSV and JSON.
- Shares up to 120 measurements with a doctor or family as a link, free. The data is inside the link, after the `#`, so it never reaches a server. Anyone who gets the link can open it, and it cannot be revoked. Names and notes are left out.
- "Ask AI" opens ChatGPT, Claude, Perplexity or Gemini with a ready question and your last 20 measurements. Data goes to the service you pick only when you press the button. Video is never included.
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

See [CONTRIBUTING.md](CONTRIBUTING.md). To cite the project, use [CITATION.cff](CITATION.cff).

## Questions

**Does it work on iPhone and Android?** It is a web page, so it opens in a phone browser and can be installed as an app. We have tested it in desktop Chrome at phone sizes, not yet on real phones against a sensor.

**Is my video uploaded?** No. There is no server, and a scan makes no requests to other sites. History stays in the browser's own storage.

**Can I use it in a commercial product?** Yes. The code and the ME-rPPG weights are MIT-licensed.

**Does it measure blood pressure, oxygen or stress?** No.

## Licence

The code is [MIT](LICENSE). Bundled models and libraries keep their own licences, listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Tamyr is not a medical device.
