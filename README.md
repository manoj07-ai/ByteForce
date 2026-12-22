# ByteForce

Predictive analytics and early warning for student learning outcomes. Phase 1 validates a fictional six-year assessment panel for same-grade group forecasting. No model, API, dashboard or database has been implemented.

## Install and verify

From the repository root with Python 3.11 on Windows PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m scripts.verify_environment
.\.venv\Scripts\python.exe -m pytest -q
```

To repeat the verified Windows Python 3.11 install, substitute `requirements-windows-py311.txt` for `requirements.txt` in the install command. The snapshot pins direct and transitive dependencies for this platform only. Refresh it with `python -m pip freeze` from a clean, verified virtual environment after dependency changes.

On macOS or Linux, create the environment with `python3.11 -m venv .venv` and substitute `.venv/bin/python` in the remaining commands. The verifier exits nonzero for missing directories, incompatible Python or missing or out-of-range packages.

Set optional environment variables in your shell as shown in `.env.example`. No dotenv loader is needed. Defaults are seed 42 and INFO logging. Future experiments should pass the seed explicitly to randomized operations and record exact versions.

## Project structure

```text
ByteForce/
|-- data/{raw,interim,processed,predictions}/
|-- notebooks/
|-- src/{data,features,models,evaluation,explainability,recommendations}/
|-- configs/settings.py
|-- artifacts/{models,figures,metrics}/
|-- backend/
|-- dashboard/
|-- tests/{test_setup,test_data_validation}.py
|-- docs/                         # 01 through 12
|-- scripts/{verify_environment,generate_synthetic_learning_outcomes}.py
|-- requirements.txt
|-- pyproject.toml
|-- .env.example
|-- .gitignore
`-- README.md
```

## Reproduce the synthetic audit

Copy the supplied synthetic_student_learning_outcomes.csv unchanged into data/raw/. The raw CSV is ignored by Git. The supplied generator in scripts/ is retained for provenance. Never regenerate over the supplied snapshot.

From the repository root in PowerShell, after installation:

```powershell
.\.venv\Scripts\python.exe -m nbconvert --execute --to notebook --inplace notebooks/01_data_understanding.ipynb
.\.venv\Scripts\python.exe -m pytest -q
```

Snapshot tests skip if the CSV is absent. The [executed notebook](notebooks/01_data_understanding.ipynb) writes eight PNGs to artifacts/figures/ and three audit tables to artifacts/metrics/.

Read the [synthetic data card](docs/SYNTHETIC_DATASET_README.md), [coverage and forecast design](docs/03_data_understanding.md), [quality report](docs/04_data_quality.md) and [decision log](docs/12_decision_log.md). The 55% cutoff is experimental. This project does not establish individual risk or real-world effectiveness.
