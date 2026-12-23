# Camera heart-rate services compared: prices, accuracy and free alternatives

Services such as Binah.ai, Shen.AI and NuraLogix read the pulse from a video of the face. The method is called remote photoplethysmography, or rPPG. This page lists what they cost, where they process the video, what accuracy they publish, and which free options exist.

We make one of the free options, Tamyr, so check our reading against the linked sources. Prices and claims were checked on 21 December 2026. Please send corrections through an issue.

## Short answer

- **You need pulse only, for free:** [Tamyr](../README.md) runs in the browser, on the device, with open code. Error in our test: 1.2 bpm on 20 people.
- **You need a ready SDK with more metrics and support:** Shen.AI publishes its prices, from €500 a month. Binah.ai sells on request. Both process video on the device.
- **You need the cheapest hosted API:** VitalLens is free up to 40 scans a month and costs $19 up to 400. Face crops go to its cloud.
- **You need regulatory clearance:** Presage, FaceHeart, PanopticAI and NuraLogix have FDA clearance for pulse and breathing, each for one specific product and use.
- **You want to build your own:** ME-rPPG is the best starting point under a permissive licence. See the [comparison of 45 models](RESEARCH.md).

## Comparison table

<!-- table:services -->
| Service | Price | Video is processed | What it measures | Published pulse accuracy | Regulator |
|---|---|---|---|---|---|
| **Tamyr** | Free | On the device | Pulse | MAE 1.2 bpm, 20 people, 20 s scan, our own test on open data | None |
| [Shen.AI](https://shen.ai) | €500 a month for 500 scans, €1,000 for 1,000, €1,500 for 2,000. Enterprise from €0.15 a scan. 30-day trial | On the device | Pulse, HRV, breathing, stress; blood pressure from the Standard plan; 30+ in Pro | MAE 0.14 bpm over 60 s, 35 people, seated, bright light. Peer-reviewed, supported by the vendor, run on its research app and server rather than the SDK | A separate CE edition is offered; class not found |
| [Binah.ai](https://www.binah.ai) | On request. In 2022 the press reported about $30 a user a year at 10,000 users | On the device | Vital signs, stress, “blood tests” and a wellness score, in the vendor's words | MAE 0.7 bpm, 4,246 people, seated, fixed light. The vendor's own report; recordings with very low signal quality were excluded | Not found |
| [VitalLens (Rouast)](https://www.rouast.com) | Free up to 40 scans a month, $19 up to 400, $199 up to 8,000, prepaid from $39 | Cloud | Pulse, breathing, HRV | MAE 1.57 bpm, 422 people, the vendor's own figure | None; the vendor says it is not a medical device |
| [Presage SmartSpectra](https://presagetech.com) | Free trial, then volume pricing on request | On the device | Pulse, HRV, breathing, uncalibrated blood-pressure changes | RMSE 1.73 bpm on Android and 1.77 on iPhone, 111 people, FDA filing for the clinical monitor | FDA K254169, 2026: pulse and breathing on a phone in a fixed mount, in clinics. The general SDK is not cleared |
| [NuraLogix (Anura, DeepAffex)](https://www.nuralogix.ai) | SDK on request. Anura Lite app is free | Cloud (DeepAffex) | Pulse, breathing, blood pressure, disease risk scores | RMSD 2.5 bpm, 57 people, FDA filing for the mobile SDK | FDA K253650, 2026: pulse and breathing only |
| [FaceHeart](https://faceheart.com) | Not published | Not stated | Pulse and breathing (cleared); markets blood pressure, SpO₂ and HRV too | 93.8% of readings within 3 bpm, 527 people, FDA filing. Its own motion test showed errors of 12 to 42 bpm | FDA K223622 (pulse, 2023), K243966 (breathing, 2025), K260395 (both, 2026) |
| [PanopticAI](https://www.panoptic.ai) | Not published | Cloud | Pulse, breathing | Mean bias 0.99 bpm on iPhone and 1.16 on iPad, 107 people, FDA filing | FDA K240890 (pulse, 2024), K260066 (breathing, 2026) |
| [Upvio Vitals AI](https://upvio.com/vitals-ai) | From $500 for 500 scans, one month. One free scan | On the device, results go to the platform | 20+ markers, blood pressure as an estimate | Vendor says ±1 to 3 bpm; number of people not found | Not found |
| [Lifelight (Xim)](https://lifelight.ai) | Not published | Off the device | Blood pressure, pulse | Pulse mean error 0.3 (SD 4.0) bpm, 8,585 people enrolled; systolic pressure 3.5 (SD 16.8) mmHg. A co-author holds company shares | Vendor states EU MDR CE Class IIa |
| [IntelliProve](https://intelliprove.com) | Not published | Cloud, EU | Pulse, HRV, breathing | Not found | The wellbeing product is stated to be non-medical |
| [Circadify](https://trycircadify.com) | Not found | Not confirmed | Pulse, HRV, breathing | Not found | Not found |
| [Saqtau AI](https://saqtauai.com) | Free app; family access, PDF reports, AI assistant and advanced analytics need Premium, price not found | Not stated | Pulse, HRV; breathing listed in the App Store, in development on the site | MAE 3.1 bpm, 73% within 5 bpm, 56 people, from the company's video. The site itself gives no error figures | None; the site says it is not for diagnosis |
<!-- /table -->

The accuracy figures come from each company or its regulator filing. People, cameras, light and exclusions differ, so a smaller number does not prove a better service. MAE is the average error. RMSE and RMSD weigh large errors more and are usually higher than MAE on the same data.

## What it costs in practice

| Scenario | Tamyr | VitalLens | Shen.AI | Upvio | Binah.ai |
|---|---|---|---|---|---|
| 500 scans a month | 0 | $199 | €500 | $500 | on request |
| 2,000 scans a month | 0 | $199 | €1,500 | not published | on request |
| 10,000 users | 0 | on request above 8,000 scans a month | from about €7,500 a month | not published | on request |

The 10,000-user figure for Shen.AI is our arithmetic from its "from €0.75 per user" Enterprise price, not a quote. Tamyr costs nothing per scan because each scan runs in the visitor's browser. You still pay for your own hosting, integration and support.

## Each service in detail

<!-- table:service-list -->
### Shen.AI

- **Form:** SDK for iOS, Android, web, Flutter, React Native
- **Price:** €500 a month for 500 scans, €1,000 for 1,000, €1,500 for 2,000. Enterprise from €0.15 a scan. 30-day trial
- **Processing:** On the device
- **Measures:** Pulse, HRV, breathing, stress; blood pressure from the Standard plan; 30+ in Pro
- **Accuracy:** MAE 0.14 bpm over 60 s, 35 people, seated, bright light. Peer-reviewed, supported by the vendor, run on its research app and server rather than the SDK
- **Regulator:** A separate CE edition is offered; class not found
- **Note:** The pricing page gives two different figures for extra scans, €0.20 and €0.10.
- **Sources:** [Pricing](https://shen.ai/pricing), [Docs](https://developer.shen.ai/), [Study](https://pmc.ncbi.nlm.nih.gov/articles/PMC12505149/)

### Binah.ai

- **Form:** SDK for iOS, Android and web
- **Price:** On request. In 2022 the press reported about $30 a user a year at 10,000 users
- **Processing:** On the device
- **Measures:** Vital signs, stress, “blood tests” and a wellness score, in the vendor's words
- **Accuracy:** MAE 0.7 bpm, 4,246 people, seated, fixed light. The vendor's own report; recordings with very low signal quality were excluded
- **Regulator:** Not found
- **Sources:** [Datasheet](https://www.binah.ai/wp-content/uploads/2026/08/SDK-datasheet_1_03_26.pdf), [Accuracy report](https://www.binah.ai/wp-content/uploads/2025/09/MED-000051-Pulse-Rate-Accuracy-Report-of-SDK-5.11_Rev1.pdf), [2022 price](https://medcitynews.com/2022/01/turning-the-smartphone-camera-into-a-blood-pressure-monitor/)

### VitalLens (Rouast)

- **Form:** API with Python, JavaScript, iOS and Android clients; iOS app
- **Price:** Free up to 40 scans a month, $19 up to 400, $199 up to 8,000, prepaid from $39
- **Processing:** Cloud
- **Measures:** Pulse, breathing, HRV
- **Accuracy:** MAE 1.57 bpm, 422 people, the vendor's own figure
- **Regulator:** None; the vendor says it is not a medical device
- **Note:** Face crops are sent to the cloud. The vendor says video is discarded after processing.
- **Sources:** [API and pricing](https://www.rouast.com/api/)

### Presage SmartSpectra

- **Form:** SDK for iOS, Android, C++, Node; API key required
- **Price:** Free trial, then volume pricing on request
- **Processing:** On the device
- **Measures:** Pulse, HRV, breathing, uncalibrated blood-pressure changes
- **Accuracy:** RMSE 1.73 bpm on Android and 1.77 on iPhone, 111 people, FDA filing for the clinical monitor
- **Regulator:** FDA K254169, 2026: pulse and breathing on a phone in a fixed mount, in clinics. The general SDK is not cleared
- **Sources:** [SDK](https://presagetech.com/smartspectra-sdk/), [FDA](https://www.accessdata.fda.gov/cdrh_docs/pdf25/K254169.pdf)

### NuraLogix (Anura, DeepAffex)

- **Form:** Apps, cloud API, mobile SDK, a smart mirror
- **Price:** SDK on request. Anura Lite app is free
- **Processing:** Cloud (DeepAffex)
- **Measures:** Pulse, breathing, blood pressure, disease risk scores
- **Accuracy:** RMSD 2.5 bpm, 57 people, FDA filing for the mobile SDK
- **Regulator:** FDA K253650, 2026: pulse and breathing only
- **Note:** Extracted blood-flow data, not the video itself, goes to the DeepAffex cloud.
- **Sources:** [DeepAffex guide](https://docs.deepaffex.ai/guide/about_guide.html), [FDA](https://www.accessdata.fda.gov/cdrh_docs/pdf25/K253650.pdf), [Anura Lite](https://apps.apple.com/us/app/anura-lite/id1358813934)

### FaceHeart

- **Form:** SDK for Android, iOS, Windows
- **Price:** Not published
- **Processing:** Not stated
- **Measures:** Pulse and breathing (cleared); markets blood pressure, SpO₂ and HRV too
- **Accuracy:** 93.8% of readings within 3 bpm, 527 people, FDA filing. Its own motion test showed errors of 12 to 42 bpm
- **Regulator:** FDA K223622 (pulse, 2023), K243966 (breathing, 2025), K260395 (both, 2026)
- **Sources:** [FDA, pulse](https://www.accessdata.fda.gov/cdrh_docs/pdf22/K223622.pdf), [K243966](https://fda.innolitics.com/device/K243966), [K260395](https://fda.innolitics.com/device/K260395)

### PanopticAI

- **Form:** iPhone and iPad app for health professionals
- **Price:** Not published
- **Processing:** Cloud
- **Measures:** Pulse, breathing
- **Accuracy:** Mean bias 0.99 bpm on iPhone and 1.16 on iPad, 107 people, FDA filing
- **Regulator:** FDA K240890 (pulse, 2024), K260066 (breathing, 2026)
- **Sources:** [K240890](https://fda.innolitics.com/device/K240890), [K260066](https://www.accessdata.fda.gov/cdrh_docs/pdf26/K260066.pdf)

### Upvio Vitals AI

- **Form:** Browser scan, embed, API, kiosk
- **Price:** From $500 for 500 scans, one month. One free scan
- **Processing:** On the device, results go to the platform
- **Measures:** 20+ markers, blood pressure as an estimate
- **Accuracy:** Vendor says ±1 to 3 bpm; number of people not found
- **Regulator:** Not found
- **Sources:** [Product and price](https://upvio.com/vitals-ai)

### Lifelight (Xim)

- **Form:** iOS and Android app, SDK
- **Price:** Not published
- **Processing:** Off the device
- **Measures:** Blood pressure, pulse
- **Accuracy:** Pulse mean error 0.3 (SD 4.0) bpm, 8,585 people enrolled; systolic pressure 3.5 (SD 16.8) mmHg. A co-author holds company shares
- **Regulator:** Vendor states EU MDR CE Class IIa
- **Sources:** [Site](https://lifelight.ai/), [Study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9706384)

### IntelliProve

- **Form:** API and app
- **Price:** Not published
- **Processing:** Cloud, EU
- **Measures:** Pulse, HRV, breathing
- **Accuracy:** Not found
- **Regulator:** The wellbeing product is stated to be non-medical
- **Note:** Face crops are streamed encrypted and, per the vendor, never stored.
- **Sources:** [Privacy](https://docs.intelliprove.com/privacy-policy), [Regulatory](https://docs.intelliprove.com/legal-terms-and-regulatory)

### Circadify

- **Form:** Web scanner and SDK
- **Price:** Not found
- **Processing:** Not confirmed
- **Measures:** Pulse, HRV, breathing
- **Accuracy:** Not found
- **Regulator:** Not found
- **Sources:** [Site](https://trycircadify.com/)

### Saqtau AI

- **Form:** iPhone app (iOS 18 or later), Android in testing
- **Price:** Free app; family access, PDF reports, AI assistant and advanced analytics need Premium, price not found
- **Processing:** Not stated
- **Measures:** Pulse, HRV; breathing listed in the App Store, in development on the site
- **Accuracy:** MAE 3.1 bpm, 73% within 5 bpm, 56 people, from the company's video. The site itself gives no error figures
- **Regulator:** None; the site says it is not for diagnosis
- **Note:** The privacy policy says face video is not stored. It does not say where the video is processed. Checked on 23 December 2026.
- **Sources:** [Site](https://saqtauai.com/), [App Store](https://apps.apple.com/kz/app/saqtau-ai/id6818860451), [Privacy](https://saqtauai.com/privacy)
<!-- /table -->

## What FDA clearance covers

Six FDA records for camera software that we read cover pulse, breathing or both. None of them covers blood pressure, oxygen, stress or glucose, even where the same company advertises those. Clearance applies to one named product and use, for example a phone in a fixed mount in a clinic.

One filing also shows why sitting still matters. FaceHeart's own test found pulse errors of 12 to 42 bpm during exercise or large movements.

## Phone apps that use a fingertip

These apps read the pulse from a finger pressed on the camera, which is a stronger signal than a face at a distance.

<!-- table:finger -->
| App | Price |
|---|---|
| [Instant Heart Rate](https://apps.apple.com/us/app/instant-heart-rate-hr-monitor/id409625068) | Free; $9.99 a month or $59.99 a year |
| [Cardiio](https://apps.apple.com/us/app/-/id542891434) | Free; $6.99 a week or $39.99 a year |
| [Welltory](https://apps.apple.com/us/app/welltory-health-heart-rate/id1074367771) | Free; $79.99 to $119.99 a year |
<!-- /table -->

In a [2017 study](https://doi.org/10.1177/2047487317702044) of 108 patients, two fingertip apps were off by 2.0 and 4.5 bpm on average and two face apps by 7.1 and 8.1. It tested old versions on an iPhone 4 and 5.

## Free and open-source projects

| Project | What it is | Licence | Good to know |
|---|---|---|---|
| [Tamyr](../README.md) | Web app, pulse, offline | MIT | Uses the ME-rPPG network below |
| [ME-rPPG](https://github.com/KegangWangCCNU/ME-rPPG) | Streaming pulse network | MIT, code and weights | 2.5 MB, runs in a browser |
| [open-rppg](https://github.com/KegangWangCCNU/open-rppg) | Python library with nine network architectures | MIT code, weights under the papers' terms | The widest set of ready weights |
| [rPPG-Toolbox](https://github.com/ubicomplab/rPPG-Toolbox) | Research toolkit with 36 weight files | RAIL, use restrictions | The usual reference for comparing methods |
| [rPPG-Engine](https://github.com/HogwartLegacy/rPPG-Engine) | C++ engine that fuses methods | Apache-2.0 | Publishes detailed accuracy tests |
| [FacePhys](https://github.com/KegangWangCCNU/FacePhys-Release-Archive) | Small, strong network | Academic use only | Needs written permission in a product |
| [tricorder](https://sacha9214.github.io/tricorder/) | Web app with a face signal map and a finger mode | MIT | |
| [Vitals](https://github.com/aboodgitawaida/Vitals) | Web app on Pyodide with a small network | MIT | Trained on MCD-rPPG, so our test data would flatter it |
| [pulse-glass](https://github.com/shreenipane/pulse-glass) | Web app | MIT | Hides the number when the signal is poor |
| [PulseLens](https://pulselens.ai.studio/) | Web app with HRV and a PDF report | MIT | |
| [pulsecanvas](https://thomasaquinas14.github.io/pulsecanvas/) | Web demo | MIT | |
| [Elata SDK](https://github.com/Elata-Biosciences/elata-bio-sdk) | SDK | MIT | |
| [webppg](https://github.com/friesipayung/webppg) | Rust and WebAssembly in the browser | MIT | |
| [systole](https://github.com/Eddiegah/systole) | Web app with two classical methods | MIT | |
| [vision-cardio](https://github.com/PFSV/vision-cardio) | iOS app, PhysNet in Core ML | MIT | |
| [heartbeat-js](https://github.com/prouast/heartbeat-js) | Browser demo | GPL-3.0 | |

## Questions

### Is there a free alternative to Binah.ai or Shen.AI?

Yes, for pulse. Tamyr is free, open source and also processes video on the device. It does not replace their HRV, breathing, blood pressure or stress figures, or their support contracts.

### How much does Shen.AI cost?

Its pricing page lists €500 a month for 500 scans, €1,000 for 1,000 and €1,500 for 2,000, excluding VAT, with a 30-day trial. Enterprise starts at €0.15 a scan.

### How much does Binah.ai cost?

Binah.ai does not publish prices. In 2022 MedCity News reported about $30 a user a year at 10,000 users and $12 at 100,000. Ask the company for current terms.

### Which services keep the video on the device?

Shen.AI, Binah.ai, Upvio and Presage state that they process video on the device, and so does Tamyr. VitalLens, IntelliProve and PanopticAI use a cloud. NuraLogix DeepAffex extracts blood-flow data first and sends that to its cloud.

### Can a phone camera measure blood pressure?

Some companies sell it, and Lifelight states a European Class IIa mark for it. The FDA records we read cover pulse and breathing only. In Lifelight's study, systolic errors varied widely, with a standard deviation of 16.8 mmHg. Tamyr does not report blood pressure.

### Is Saqtau AI open source, and what does it cost?

Saqtau AI, from Kazakhstan, does not publish its code. Its iPhone app is free to download and shows pulse and HRV; family access, PDF reports and the AI assistant need a Premium subscription, whose price we did not find. The company says the app is not for diagnosis. The error of 3.1 bpm on 56 people comes from the company's video, and we found no independent test.

## How we compiled this

We read public pages, vendor documents, FDA summaries and papers. We did not test the paid services ourselves. "Not found" means we did not find it, not that it does not exist. The same data is available as [services.json](data/services.json).
