# Which camera-pulse model works best?

We ran 45 published models and classical methods on the same videos, with the same face crops and the same heart-rate estimator. This page has every result, including the ones that failed and the ones where our own method loses.

Accuracy of the finished app is in [ACCURACY.md](ACCURACY.md). Paid services and their prices are in [ALTERNATIVES.md](ALTERNATIVES.md) (Russian). Commands to repeat everything are in [research/README.md](../research/README.md).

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

## What we tried to learn from commercial apps

We studied only public material: open repositories, documentation, licences, app-store pages and press. We did not decompile apps or bypass any protection.

All of these services measure the same thing, small changes in skin colour with each heartbeat. We found no independent evaluation that puts a paid service ahead of the open models. That does not prove they are worse, because most of them publish no comparable numbers.

## Open questions

- Does FactorizePhys beat ME-rPPG on more people? With eight, the two are tied.
- Would ME-chunk, run once after the scan, improve the final number? It needs a whole block of frames, so it cannot drive the live reading.
- Which preprocessing brings the weaker rPPG-Toolbox weights back to their published accuracy?
- How does each model behave across skin tones, phones and dim light? This data cannot answer that.

If you can answer one of these, please open an issue with your numbers.
