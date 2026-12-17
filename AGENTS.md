# Project guidance

- Keep k6 runtime code in `config/`, `services/`, `scenarios/`, `tests/`, and `utils/`.
- Keep test inputs in `data/`; do not commit real account credentials or session recordings.
- Keep data-loader paths relative to `utils/data-loader.js`; it resolves them with `import.meta.resolve()`.
- Keep registered thresholds in `config/thresholds.js` and use `BASE_URL` from `config/env.js`.
- The `archive/` directory contains the original experiments and is not part of the maintained test suite.
