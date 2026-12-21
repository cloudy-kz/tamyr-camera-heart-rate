# Third-party components

Tamyr's own code is MIT-licensed (see `LICENSE`). It bundles the following unmodified third-party files so the app works offline and never calls a CDN.

| Component | Files | Licence | Source |
|---|---|---|---|
| ME-rPPG pulse network (weights + ONNX graph) | `models/me_rppg.onnx`, `models/me_rppg.state.*` | MIT (code and pretrained weights, per the authors' README); the demo distribution is Apache-2.0, copy in `models/LICENSE.me-rppg.txt` | [KegangWangCCNU/ME-rPPG](https://github.com/KegangWangCCNU/ME-rPPG), [Health-HCI-Group/ME-rPPG-demo](https://github.com/Health-HCI-Group/ME-rPPG-demo) |
| MediaPipe Tasks Vision (Face Landmarker runtime) | `vendor/mediapipe/*` | Apache-2.0, `vendor/mediapipe/LICENSE`, `NOTICE` | [google-ai-edge/mediapipe](https://github.com/google-ai-edge/mediapipe), npm `@mediapipe/tasks-vision` 1.5.0 |
| Face Landmarker model | `models/face_landmarker.task` | Apache-2.0 | [MediaPipe models](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) |
| ONNX Runtime Web | `vendor/ort/*` | MIT, `vendor/ort/LICENSE` | [microsoft/onnxruntime](https://github.com/microsoft/onnxruntime), npm `onnxruntime-web` 1.31.1 |

`models/me_rppg.state.bin` is the network's initial recurrent state from the upstream `state.json`, stored as little-endian float32 (same numbers, smaller file).

Reference: K. Wang et al., *Memory-efficient Low-latency Remote Photoplethysmography through Temporal-Spatial State Space Duality*, arXiv:2504.01774, 2025.

The accuracy evaluation uses the MCD-rPPG dataset (CC BY 4.0, [kyegorov/mcd_rppg](https://huggingface.co/datasets/kyegorov/mcd_rppg)); no video from it is included in this repository.

## Considered and not bundled

- **FacePhys** weights: their licence allows only non-commercial academic research and requires written authorisation for any deployment, so they are not used or redistributed here.
- **rPPG-Toolbox** released weights: Responsible AI Source Code License (use restrictions); evaluated in `docs/RESEARCH.md`, not bundled.
- **heartbeat-js**: GPL-3.0, not used.

## Geist and Geist Mono (`assets/fonts`)
Copyright (c) 2023 Vercel, in collaboration with basement.studio. SIL Open Font License 1.1, see `assets/fonts/OFL.txt`.
