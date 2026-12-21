# Contributing

The most useful contributions, in order:

1. **Comparisons with a sensor.** Measure with Tamyr and a pulse oximeter or chest strap at the same time and open a "Measurement" issue with both numbers, the phone and the light. Do not post face videos.
2. **Price and fact corrections.** Paid services are in `docs/data/services.json`. Link a page that shows the new value.
3. **Model results.** Add a script under `research/` that prints the same metrics on the same recordings.
4. **Code.** Plain JavaScript modules, no build step, no new runtime dependencies without a reason.

Before a pull request:

```bash
node --test tests/*.test.mjs
pip install markdown && python tools/build_pages.py
```

The second command refreshes the tables and the static pages. Do not edit `alternatives/`, `benchmark/`, `accuracy/` or `ru/` by hand.
