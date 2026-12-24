# How accurate is Tamyr?

On 20 people the engine never saw during tuning, a 10-second scan was off by 1.4 bpm on average, compared with a finger sensor worn at the same time.

| Held-out scans | Scans | Got a number | Mean error | Median error | Within 5 bpm | Worst |
|---|---|---|---|---|---|---|
| **10 s, the default, three scans per person** | 60 | 54 | 1.35 | 1.00 | 53 of 54 | 6.1 |
| 10 s, the default, first scan of each person | 20 | 16 | 1.92 | 2.10 | 16 of 16 | 4.3 |
| 20 s, three scans per person | 60 | 54 | 1.18 | 0.61 | 52 of 54 | 5.9 |
| 20 s, first scan of each person | 20 | 16 | 0.73 | 0.47 | 16 of 16 | 2.3 |
| 30 s, first scan of each person | 20 | 18 | 1.10 | 0.62 | 18 of 18 | 4.6 |
| 30 s, two scans per person | 40 | 38 | 1.14 | 0.73 | 37 of 38 | 5.1 |
| 60 s | 20 | 20 | 1.56 | 1.32 | 20 of 20 | 5.0 |

Errors are in beats per minute. When a scan got no number, the app says the signal is weak and asks for another.

The app scans for 10 seconds by default. You can also choose 20, 30 or 60. If the signal is not clear after 10 seconds, the scan goes on until the first clear reading, for 20 seconds at most. That happened in 25 of 60 test scans, and the average scan took 12 seconds. With a hard stop at 10 seconds, 43 of 120 scans gave no number.

The short scan is slightly less accurate than the 20-second one: 1.35 against 1.18 bpm. Both gave a number in 54 of 60 scans. For the fewest failed scans choose 30 or 60 seconds.

Longer scans have a slightly larger error, most likely because pulse changes within a minute: Tamyr reports the middle of its readings, while the reference is the strongest frequency over the whole minute.

For scale, answering "77" for everyone would be off by 11.9 bpm on the same people.

## Live number

The number on screen updates once a second and uses the last 10 seconds. Tamyr showed it for 68% of seconds, with an average error of 0.67 bpm. If it had to show something every second, the error would be 2.50.

## How we tested

- **Data:** [MCD-rPPG](https://huggingface.co/datasets/kyegorov/mcd_rppg) (CC BY 4.0), front webcam video with a synchronised finger sensor.
- **People:** 30, picked at random with a fixed seed before any tuning. Ten were used for tuning and 20 only for the final score. The held-out group is 12 women and 8 men aged 18 to 58, half of them recorded right after exercise. Their pulse ranged from 55 to 105 bpm.
- **What ran:** the app's own face tracking and network in Chrome, fed every video frame, then the app's own engine.
- **Reference:** pulse from the finger sensor over the same seconds.

Saved output: [results_heldout.txt](../research/results_heldout.txt). Commands: [research/README.md](../research/README.md).

## What this does not show

- **Phones.** All test videos come from one fixed webcam. We have not compared Tamyr with a sensor on real phones yet.
- **Slow devices.** The test used every frame at 30 per second. A slow phone will skip some, and we have not measured the effect.
- **All ages and skin tones.** Half of the people were 19 or younger, and we have no skin-tone labels for them.
- **High pulse.** Nobody in the test was above 105 bpm.
- **Irregular rhythm.** Tamyr reports an average rate and cannot detect arrhythmia.

## Blinks

The counter watches the face for 60 seconds and shows blinks per minute. On 10 people it was not tuned on, it differed from a frame-by-frame count by 1.9 blinks a minute on average. It found 227 of 247 blinks and added 11 false ones. Answering "25" for everyone would be off by 10.9. At 10 frames per second the difference is 2.3; with fewer frames the app shows no number.

- **Weakest case:** people who blink very often. For one person it counted 40 instead of 49.
- **Reference:** an AI assistant marked the blinks from every second frame before seeing the app's count. Nobody marked them a second time. Two or three people keep their eyelids low, so some of their marks are debatable.
- **Video:** the same webcam as for pulse. Phones have not been tested.

This is a counter and a reason to look away from the screen. It does not detect dry eye, tiredness or illness.

Marks and output: [blink_labels.json](../research/blink_labels.json), [results_blinks.txt](../research/results_blinks.txt).

## What we leave out

Heart rate variability, breathing, blood pressure, oxygen and stress. We tested the first two on 60-second recordings of all 30 people against the finger sensor.

- **Variability (RMSSD).** The camera was off by 58 ms on average and read higher than the sensor for every person. Giving everyone the same number would be off by 26 ms.
- **Breathing.** This data has no solid reference: two ways of reading breathing from the sensor agreed for only 12 of the 30 people. On those 12, head movement was off by 3.8 breaths a minute, and one fixed answer for everyone by 4.4. It barely tracked the sensor.

Both stay off the screen until a better method passes a test like this. Script and output: [hrv_breathing.py](../research/hrv_breathing.py), [results_hrv_breathing.txt](../research/results_hrv_breathing.txt).

## Compared with paid services

Several companies publish smaller errors than ours. Binah.ai reports 0.7 bpm on 4,246 people and a study supported by Shen.AI reports 0.14 bpm on 35. Those tests used seated people in controlled light, and Binah.ai left out recordings with very low signal quality. VitalLens reports 1.57 bpm on 422 people. Saqtau AI's video gives 3.1 bpm on 56.

These numbers cannot rank the services, because everyone tested different people under different conditions. Ours has one advantage: the data is public and the scripts are here, so you can check it. All figures with sources are in [ALTERNATIVES.md](ALTERNATIVES.md).

Tamyr is not a medical device.
