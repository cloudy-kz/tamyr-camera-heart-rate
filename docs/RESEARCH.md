# Which camera-pulse model works best?

We ran 45 published models and classical methods on the same videos, with the same face crops and the same heart-rate estimator. This page has every result, including the ones that failed and the ones where our own method loses.

Accuracy of the finished app is in [ACCURACY.md](ACCURACY.md). Paid services and their prices are in [ALTERNATIVES.md](ALTERNATIVES.md). Commands to repeat everything are in [research/README.md](../research/README.md).

## Short answer

- **Use ME-rPPG.** Its `ME-chunk.rlap` weights had the lowest error of the published models (1.65 bpm). The code and weights are MIT-licensed, and the streaming version (`ME-flow.rlap`, 3.03 bpm) is 2.5 MB and runs in a browser.
- **FactorizePhys is nearly as accurate** (1.70 bpm) and about 9 times faster on our CPU. Its weights carry a Responsible AI licence with use restrictions.
- **Without a neural network, use POS.** It scored 3.33 bpm, ahead of most of the networks, and costs almost nothing to compute.
- **Training data matters more than architecture.** The same PhysNet scores 3.41 bpm when trained on RLAP and 13.31 when trained on PURE. ME-flow goes from 3.03 to 9.86, PhysFormer from 6.52 to 24.74.
- **Knowing when to stay silent helps more than a better model.** Our combined method is not the most accurate if it must answer every second. It is the most accurate on the seconds it chooses to show.

## All models

Eight recordings, one per person, about 60 seconds each. Every model gives a reading for each 10-second window, one second apart. Lower error is better.

- **Window error**: mean absolute error over the 10-second windows, bpm.
- **Within 5**: share of windows no more than 5 bpm off.
- **Clip error**: error of a single estimate over the whole recording, bpm. With eight recordings, this column is noisy.
- **Compute**: seconds of processing per second of video on a laptop CPU (Intel i5-1155G7). Above 1 is slower than real time.

<!-- table:models -->
| # | Model | Source | Window error | Within 5, % | Clip error | Compute | Licence of the weights |
|---|---|---|---|---|---|---|---|
| 1 | ME-chunk.rlap | open-rppg | 1.65 | 96.5 | 0.75 | 0.44 | MIT |
| 2 | PURE_FactorizePhys_FSAM_Res | rPPG-Toolbox | 1.70 | 95.9 | 1.08 | 0.05 | RAIL |
| 3 | iBVP_FactorizePhys_FSAM_Res | rPPG-Toolbox | 2.10 | 93.9 | 1.12 | 0.06 | RAIL |
| 4 | ME-flow.rlap | open-rppg | 3.03 | 90.5 | 0.83 | 0.46 | MIT |
| 5 | POS | classical | 3.33 | 89.5 | 1.15 | <0.01 | none needed |
| 6 | PhysNet.rlap | open-rppg | 3.41 | 92.8 | 0.48 | 0.10 | see paper |
| 7 | UBFC-rPPG_FactorizePhys_FSAM_Res | rPPG-Toolbox | 3.60 | 89.5 | 1.15 | 0.05 | RAIL |
| 8 | LGI | classical | 6.10 | 80.2 | 0.45 | <0.01 | none needed |
| 9 | PhysFormer.rlap | open-rppg | 6.52 | 88.2 | 0.25 | 1.09 | see paper |
| 10 | CHROM | classical | 6.61 | 76.2 | 0.45 | <0.01 | none needed |
| 11 | GREEN | classical | 9.21 | 72.2 | 8.97 | <0.01 | none needed |
| 12 | ME-flow.pure | open-rppg | 9.86 | 77.8 | 0.12 | 0.77 | MIT |
| 13 | EfficientPhys.rlap | open-rppg | 10.01 | 49.8 | 6.75 | 0.34 | see paper |
| 14 | ME-chunk.pure | open-rppg | 11.06 | 78.0 | 0.15 | 0.63 | MIT |
| 15 | EfficientPhys.pure | open-rppg | 11.30 | 33.5 | 9.47 | 0.32 | see paper |
| 16 | BP4D_PseudoLabel_EfficientPhys | rPPG-Toolbox | 12.17 | 63.9 | 9.37 | 0.12 | RAIL |
| 17 | SCAMPS_DeepPhys | rPPG-Toolbox | 12.70 | 43.1 | 11.90 | 0.22 | RAIL |
| 18 | PURE_EfficientPhys | rPPG-Toolbox | 12.78 | 58.8 | 7.35 | 0.11 | RAIL |
| 19 | BP4D_PseudoLabel_PhysNet_DiffNormalized | rPPG-Toolbox | 13.01 | 58.6 | 10.70 | 0.12 | RAIL |
| 20 | PhysNet.pure | open-rppg | 13.31 | 53.0 | 18.62 | 0.05 | see paper |
| 21 | UBFC-rPPG_EfficientPhys | rPPG-Toolbox | 14.96 | 38.7 | 15.45 | 0.12 | RAIL |
| 22 | PBV | classical | 15.13 | 56.0 | 11.20 | <0.01 | none needed |
| 23 | iBVP_EfficientPhys | rPPG-Toolbox | 16.10 | 57.5 | 14.97 | 0.11 | RAIL |
| 24 | RhythmMamba.rlap (6 of 8 recordings) | open-rppg | 17.09 | 52.3 | 18.97 | 0.55 | see paper |
| 25 | BP4D_PseudoLabel_TSCAN | rPPG-Toolbox | 18.18 | 23.3 | 21.47 | 0.20 | RAIL |
| 26 | SCAMPS_FactorizePhys_FSAM_Res | rPPG-Toolbox | 18.47 | 54.7 | 10.62 | 0.05 | RAIL |
| 27 | RhythmMamba.pure | open-rppg | 18.80 | 40.2 | 22.47 | 0.46 | see paper |
| 28 | UBFC-rPPG_PhysFormer_DiffNormalized | rPPG-Toolbox | 18.81 | 15.1 | 22.73 | 0.37 | RAIL |
| 29 | MA-UBFC_efficientphys | rPPG-Toolbox | 21.47 | 44.5 | 15.85 | 0.11 | RAIL |
| 30 | UBFC-rPPG_DeepPhys | rPPG-Toolbox | 22.09 | 13.8 | 26.88 | 0.20 | RAIL |
| 31 | MA-UBFC_tscan | rPPG-Toolbox | 22.51 | 3.3 | 22.70 | 0.20 | RAIL |
| 32 | UBFC-rPPG_TSCAN | rPPG-Toolbox | 23.14 | 13.8 | 22.50 | 0.21 | RAIL |
| 33 | MA-UBFC_physnet | rPPG-Toolbox | 23.67 | 2.0 | 24.08 | 0.11 | RAIL |
| 34 | PURE_TSCAN | rPPG-Toolbox | 24.08 | 2.6 | 23.75 | 0.21 | RAIL |
| 35 | PURE_DeepPhys | rPPG-Toolbox | 24.08 | 2.3 | 25.10 | 0.20 | RAIL |
| 36 | UBFC-rPPG_PhysNet_DiffNormalized | rPPG-Toolbox | 24.13 | 0.3 | 24.08 | 0.12 | RAIL |
| 37 | PURE_PhysNet_DiffNormalized | rPPG-Toolbox | 24.16 | 0.3 | 24.08 | 0.11 | RAIL |
| 38 | SCAMPS_EfficientPhys | rPPG-Toolbox | 24.41 | 11.6 | 23.82 | 0.11 | RAIL |
| 39 | MA-UBFC_deepphys | rPPG-Toolbox | 24.48 | 3.1 | 25.10 | 0.20 | RAIL |
| 40 | BP4D_PseudoLabel_DeepPhys | rPPG-Toolbox | 24.57 | 3.3 | 24.93 | 0.21 | RAIL |
| 41 | PhysFormer.pure | open-rppg | 24.74 | 41.8 | 28.95 | 0.98 | see paper |
| 42 | SCAMPS_TSCAN | rPPG-Toolbox | 27.96 | 6.1 | 33.33 | 0.19 | RAIL |
| 43 | PURE_PhysFormer_DiffNormalized | rPPG-Toolbox | 34.08 | 10.0 | 39.08 | 0.32 | RAIL |
| 44 | SCAMPS_PhysFormer_DiffNormalized | rPPG-Toolbox | 50.92 | 0.3 | 47.62 | 0.35 | RAIL |
| 45 | SCAMPS_PhysNet_DiffNormalized | rPPG-Toolbox | 56.01 | 0.0 | 63.42 | 0.11 | RAIL |
<!-- /table -->

`rlap`, `pure`, `UBFC-rPPG`, `iBVP`, `SCAMPS`, `BP4D` and `MA-UBFC` name the dataset the weights were trained on. "See paper" means open-rppg redistributes the weights under the terms of the original papers, so check before you use them. RAIL is the Responsible AI Source Code License.

### Read this table with care

- **Eight people is few.** Differences of a few tenths between neighbours mean nothing. The gap between 2 and 20 does.
- **The bottom of the table is not a verdict on those models.** Many rPPG-Toolbox weights land at 20 bpm or worse. Always answering the average pulse would give about 7. We fed every model the same face crop, which differs from the detector and crop those weights were trained with. That mismatch is the likeliest cause, and we have not confirmed it.
- **One dataset.** All recordings come from MCD-rPPG, filmed in similar rooms with one webcam. Other cameras and lighting may reorder the table.

### Did not run

| Weights | What happened |
|---|---|
| PURE_RhythmFormer, UBFC-rPPG_RhythmFormer | Our loader fed an input shape the model rejects |
| PURE_iBVPNet | Same, the output length did not match |
| PURE_PhysMamba, UBFC-rPPG_PhysMamba | Skipped. The model depends on `mamba_ssm`, which needs CUDA, and we tested on a CPU |
| open-rppg PhysMamba, rlap and pure | Started but produced no result on our CPU, cause not found |
| BP4D_BigSmall, 3 folds | Need a different two-stream input we did not build |
| open-rppg TSCAN, rlap and pure | Returned no usable signal |
| open-rppg FacePhys | Not run. The licence allows academic research only |

## Where Tamyr stands

Tamyr combines the ME-flow network with POS computed on six areas of the face. Each second it compares the seven signals, weights each by how clean its spectrum is, and withholds the reading when the result is unclear.

The eight recordings above belong to the set we tuned Tamyr on, so our 1.05 bpm there is **not** a fair score and is left out of the table. The fair comparison uses people the engine never saw.

Six held-out people, a reading forced every second (ten tuning recordings shown for contrast):

| Method | Tuning, 10 people | Held-out, 6 people |
|---|---|---|
| Our tracker + network only | 1.30 | **1.71** |
| Tamyr, combined | **1.02** | 3.39 |
| ME-chunk.rlap in open-rppg | 1.76 | 3.82 |
| ME-flow.rlap in open-rppg | 3.14 | 7.85 |

Our face tracking and crop improve the same network a lot. Combining it with the colour signals did not help on these six people when every reading counts. Six people cannot settle the question.

All 20 held-out people, our pipeline only:

| Variant | Error, every second | Error, shown seconds | Seconds shown |
|---|---|---|---|
| Combined (in the app) | 2.50 | **0.67** | 68% |
| Network only | **2.16** | 0.90 | 82% |
| Colour signals only | 4.99 | 0.78 | 37% |

At equal strictness, keeping the surest 68% of seconds from each variant, the combined method has an error of 0.67 bpm and the network alone 0.79. That is a small gain, and the reason the combination stays in the app: agreement between independent signals tells us which seconds to trust.

## The models and what their papers report

Published errors in bpm. "PURE to UBFC-rPPG" means trained on the first dataset and tested on the second. Figures come from the [rPPG-Toolbox paper](https://arxiv.org/abs/2210.00716), and those marked * from the authors of the model. Classical methods need no training, so their figure is simply the result on the test set.

| Model | Year | Idea | Parameters | Error, PURE to UBFC-rPPG | Error, UBFC-rPPG to PURE |
|---|---|---|---|---|---|
| [GREEN](https://doi.org/10.1364/oe.16.021434) | 2008 | Green channel only | 0 | 19.73 | 10.09 |
| [CHROM](https://doi.org/10.1109/tbme.2013.2266196) | 2013 | Colour differences that cancel motion | 0 | 4.06 | 5.77 |
| [PBV](https://doi.org/10.1088/0967-3334/35/9/1913) | 2014 | Fixed direction of pulse colour change | 0 | 15.90 | 3.92 |
| [POS](https://doi.org/10.1109/tbme.2016.2609282) | 2016 | Projection across the skin tone | 0 | 4.08 | 3.67 |
| [DeepPhys](https://arxiv.org/abs/1805.07888) | 2018 | Frame differences with attention | 0.53M | 1.21 | 5.54 |
| [PhysNet](https://arxiv.org/abs/1905.02419) | 2019 | 3D convolution from video to pulse wave | 0.77M | 0.98 | 8.06 |
| [TS-CAN](https://arxiv.org/abs/2006.03790) | 2020 | Cheap 2D network that shifts features in time | 0.53M | 1.30 | 3.69 |
| [PhysFormer](https://arxiv.org/abs/2111.12082) | 2022 | Video transformer | 7.38M | 1.44 | 12.92 |
| [EfficientPhys](https://arxiv.org/abs/2110.04447) | 2023 | Raw frames, no preprocessing | 2.16M | 2.07 | 5.47 |
| [FactorizePhys](https://arxiv.org/abs/2411.01542) | 2024 | Matrix-factorisation attention | 0.05M | 1.04* | 0.48* |
| [PhysMamba](https://arxiv.org/abs/2409.12031) | 2024 | State-space blocks at two speeds | 0.56M | 0.97* | 1.20* |
| [RhythmMamba](https://arxiv.org/abs/2404.06483) | 2025 | State-space model with frequency layers | 1.07M | 0.95* | 1.98* |
| [ME-rPPG](https://arxiv.org/abs/2504.01774) | 2025 | Streaming, keeps a small running state | 0.58M | 0.53* | not found |
| [FacePhys](https://arxiv.org/abs/2512.06275) | 2025 | ME-rPPG successor with a heart oscillator | 0.72M | 0.48* | not found |

Published numbers look much better than ours, for three reasons worth knowing before you pick a model:

- **The usual test sets are easy.** ME-rPPG reports 0.25 bpm on PURE and 5.38 on MMPD, a phone dataset with movement and varied skin tones. Its streaming version, the one Tamyr uses, reports 0.38 and 6.94.
- **One run can be lucky.** The 0.48 of FactorizePhys is the best of ten training runs. The [same paper](https://arxiv.org/abs/2411.01542) gives an average of 1.80 and a worst run of 4.31.
- **Preprocessing decides a lot.** In the Toolbox paper, PhysNet has an error of 0.98 on frame differences and 11.17 on raw frames.

On MCD-rPPG, the dataset we used, [its authors](https://github.com/ksyegorov/mcd_rppg) report 3.80 for POS, 4.08 for PhysFormer and 15.37 for PBV. We got 3.33, 6.52 (RLAP weights) and 15.13 on our eight recordings.

## Datasets

| Dataset | People | What is in it | Access |
|---|---|---|---|
| [MCD-rPPG](https://huggingface.co/datasets/kyegorov/mcd_rppg) | 600 | Rest and after exercise, three cameras, ECG, PPG, blood pressure | Open, CC BY 4.0 |
| [UBFC-rPPG](https://sites.google.com/view/ybenezeth/ubfcrppg) | 42 videos | Seated, webcam, a maths game | Open download, no licence stated |
| [UBFC-Phys](https://sites.google.com/view/ybenezeth/ubfc-phys) | 56 | Rest, speech, arithmetic under stress | Open download, no licence stated |
| [SCAMPS](https://github.com/danmcduff/scampsdataset) | 2,800 synthetic videos | Rendered faces | Non-commercial research |
| [MMPD](https://github.com/McJackTang/MMPD_rPPG_dataset) | 33 | Phone video, four kinds of light, movement, skin types 3 to 6 | Signed agreement, no commercial use |
| [iBVP](https://github.com/PhysiologicAILab/iBVP-Dataset) | 32 | Colour and thermal video | Signed agreement, academic use |
| [VIPL-HR](https://vipl.ict.ac.cn/resources/databases/201811/t20181129_32716.html) | 107 | Nine conditions, webcam and phone | Signed agreement, research |
| [BP4D+](https://www.cs.binghamton.edu/~lijun/Research/3DFE/3DFE_Analysis.html) | 140 | Emotion tasks, blood pressure, breathing | Signed agreement |
| [RLAP](https://arxiv.org/abs/2305.04161) | 58 | Relaxation, games, remote study | Licence not found |
| [COHFACE](https://zenodo.org/records/4081054) | 40 | One-minute webcam clips | On request |

MCD-rPPG is the only one where we found a standard open licence, which is why our tests use it.

## What published studies say about cameras

- **Still and seated works, movement does not.** On [MMPD](https://arxiv.org/abs/2302.03840) the error of one network rose from 5.3 bpm sitting still to 24.9 walking.
- **High pulse is harder than dim light.** In the [CHILL study](https://doi.org/10.1038/s41746-025-02192-y) of 45 people, five of eight methods got significantly worse at high heart rates. Darkness mattered less.
- **Dark skin is under-tested and often measured worse.** In a [test on 100 people](https://arxiv.org/abs/2404.05003), PhysNet had an error of 1.6 bpm on skin type 2 and 14.7 on type 6, with only nine people in the last group. A [study of 140 people](https://pmc.ncbi.nlm.nih.gov/articles/PMC8175478) in India and Sierra Leone found no significant difference between groups.
- **Heart-rate variability is rough.** The best method in one [comparison](https://doi.org/10.3390/bioengineering10070851) was off by 10.5 ms on RMSSD. On about 90 people, [another study](https://pmc.ncbi.nlm.nih.gov/articles/PMC10568358) found 22.5 ms.
- **Blood pressure is not ready to replace a cuff.** In a [2026 field study in Nigeria](https://doi.org/10.1136/bmjopen-2026-119311), an app missed the systolic pressure by 15.4 mmHg on average and detected 4% of people with high systolic pressure.
- **Oxygen needs more than an ordinary face video.** With a [finger on the camera](https://doi.org/10.1038/s41746-022-00665-y) and oxygen lowered to 70%, the error was 5 points.
- **A finger beats a face after exercise.** In a [study of 40 adults](https://doi.org/10.2196/mhealth.7275) both were off by about 1 bpm (RMSE) at rest. After hard exercise it was 2.0 for the finger and 3.8 for the face. Two of the authors worked for the app maker.

For several of these studies we read the abstract, not the full paper. "Within 5 bpm" follows the rule for ECG monitors in ANSI/AAMI EC13, 10% or 5 bpm, whichever is greater, as quoted by [Sartor et al.](https://doi.org/10.2196/10108). It is a common yardstick, not a certificate.

## What we tried to learn from commercial apps

We studied only public material: open repositories, documentation, licences, app-store pages and press. We did not decompile apps or bypass any protection.

The services that explain their method all read small changes in skin colour with each heartbeat, as the open models do. Several publish good accuracy figures, collected in [ALTERNATIVES.md](ALTERNATIVES.md). We found no test that puts a paid service and the open models on the same videos, so nobody can say from public data which is better.

## Open questions

- Does FactorizePhys beat ME-rPPG on more people? With eight, the two are tied.
- Would ME-chunk, run once after the scan, improve the final number? It needs a whole block of frames, so it cannot drive the live reading.
- Which preprocessing brings the weaker rPPG-Toolbox weights back to their published accuracy?
- How does each model behave across skin tones, phones and dim light? This data cannot answer that.

If you can answer one of these, please open an issue with your numbers.
