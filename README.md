# ByteForce | Which school groups may need help?

We use synthetic school results to study learning gaps and test group warnings for 2025.

## Deploy the hackathon demo

The [Render Blueprint](render.yaml) runs React and FastAPI together. Anyone can switch roles and see synthetic student records. Use only synthetic data. Review decisions disappear on refresh.

1. Push the configuration and the five synthetic files listed below to the same Git branch.
2. In Render, choose **New → Blueprint**, connect the ByteForce repository and select that branch. Review the single free web service before applying.
3. Open the service URL and check `/healthz`. It should return `{"status":"ok"}`. Open Division 1 and check that the 2025 watchlist has 65 warnings.

The Blueprint disables automatic deployments after setup. Use a manual deploy for later versions. See [Render's Blueprint guide](https://render.com/docs/infrastructure-as-code).

To test locally with Docker, run these commands from the project root and open http://127.0.0.1:10000/.

```sh
docker build -t byteforce-demo:local .
docker run --rm -p 127.0.0.1:10000:10000 byteforce-demo:local
```

The image builds the UI and serves a saved model without retraining. Keep these five inputs together when updating the demo.

- `artifacts/models/logistic.npz`
- `data/processed/synthetic_student_learning_outcomes.parquet`
- `data/processed/test_features.csv`
- `data/predictions/shap_2025.csv`
- `data/predictions/teacher_review_2025.csv`

## Show the project in two minutes

1. Open [Check the data](notebooks/01_data_understanding.ipynb). Show the first three rows. One student has several scores because we test several skills.
2. Point to the yearly chart. Each year has 864 students. We can compare the same 576 groups across six years. The students in each class change.
3. Open [Find learning gaps](notebooks/02_exploratory_analysis.ipynb). Show the orange bar. Geometry Basics had the lowest average in every grade.
4. Show the line chart. Cluster 06 stayed below 55% for five years. We chose 55% for this example. It is not an official pass mark.
5. Ask what a teacher could check next. For example, which geometry questions did students miss most often?

## Run the demo

Use the existing Python environment in Jupyter. Open each notebook and choose **Run All**. You can also read the saved results without running any code.

The notebooks use only pandas, NumPy and Matplotlib. Keep the original file at `data/raw/synthetic_student_learning_outcomes.csv`. Both notebooks read it directly. They leave it unchanged.

For a new computer with Python 3.11, run these commands in the project folder.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install notebook numpy pandas matplotlib
.\.venv\Scripts\python.exe -m notebook
```

## Read more or run every check

- [What is in the file?](docs/03_data_understanding.md)
- [How did we check it?](docs/04_data_quality.md)
- [What did we find?](docs/05_exploratory_analysis.md)
- [Why did we make these choices?](docs/12_decision_log.md)

The full project also saves a copy in Parquet, a file format for tables. That step needs PyArrow. The tests use pytest. Neither is needed for the demo.

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m scripts.verify_environment
.\.venv\Scripts\python.exe -m scripts.build_reports
.\.venv\Scripts\python.exe -m pytest -q
```

Use `requirements-windows-py311.txt` in place of `requirements.txt` for the exact Windows setup. The report script saves charts in `artifacts/figures`, tables in `artifacts/metrics` and the checked copy in `data/processed`. Git skips those folders' outputs and the original CSV.

## Andhra Pradesh demo

The updated CSV includes [12 town markers](configs/andhra_pradesh.tsv). The first notebook shows the map. These are real places with fictional school assignments. Never use these results to judge local schools. See [location sources](docs/andhra_pradesh.md).

Run the report script above to rebuild both the Parquet file and `data/processed/synthetic_andhra_pradesh_demo.csv` with the demo locations.

## Phase 3

Open [Notebook 3](03_feature_engineering.ipynb) to see how we use two years of results to prepare a question about the next year. Run all cells or use `python -m src.features.group_features`. See the [file guide](docs/06_feature_engineering.md) for the six files it saves.

## Phase 4 · First prediction

Run [Notebook 4](notebooks/04_baseline.ipynb) after Notebook 3. It checks how well the 2023 score predicts whether the next class will average below 55% in 2024. See [the results](docs/08_model_evaluation.md).

## Logistic regression

Run [Notebook 5](notebooks/05_logistic_regression.ipynb) after preparing the group files. Run `python -m src.models.logistic` to save the trained model and predictions. Open [the interactive report](ByteForce.html#next) to compare the two methods at the same number of warnings.

## Compare three methods

Open [Notebook 6](notebooks/06_xgboost.ipynb) or run `python -m src.models.boosted` after preparing the group files. This step needs XGBoost from the full project requirements. Open [the simple walkthrough](ByteForce.html) to see all the steps and try different numbers of warnings. The HTML works offline.

## 2025 final test

See [the final results](ByteForce.html#final) or [Notebook 7](notebooks/07_final_test.ipynb). Run `python -m src.evaluation.final_logistic` with the saved logistic model and prepared group files to reproduce the CSV results.

## Explain a warning

Open [Why did this group get a warning?](ByteForce.html#why) or [Notebook 8](notebooks/08_explain_warnings.ipynb). The [guide](docs/09_explainability.md) explains each number and how to run SHAP again.

## Teacher review

Open [the activity suggestions](ByteForce.html#review) or [Notebook 9](notebooks/09_teacher_recommendations.ipynb). See [how to review and export drafts](docs/10_recommendation_engine.md). Decisions stay in the open page until you refresh or close it.

## Open the live dashboard

Run this command from the project folder after installing the full requirements.

```powershell
.\.venv\Scripts\python.exe -m streamlit run dashboard/app.py --server.address=127.0.0.1 --server.port=8501
```

Open [ByteForce](http://127.0.0.1:8501). Use Overview to filter the 2025 results. Explore a group shows earlier scores and the reasons for the estimate. Teacher review covers the 95 warnings. Download selected reviews before refreshing. No decisions are sent or stored on a server after the session.

The app reads saved group results. To rebuild missing local files from the synthetic CSV, run these commands in order with the project environment active.

```powershell
python -m scripts.build_reports
python -m src.features.group_features
python -m src.models.logistic
python -m src.evaluation.final_logistic
python -m src.explainability.group_shap
python -m src.recommendations.engine
```
