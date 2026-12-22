"""Explain saved group probabilities in percentage points, without fitting."""
import numpy as np
import pandas as pd
import shap

from configs.settings import METRICS, MODELS, PREDICTIONS, PROCESSED
from src.models.logistic import FEATURES, KEY, predict

LABELS = ["2024 average", "2023 average", "Spread of scores", "Share below 55%",
          "Number of scores", "Attendance", "Pupils per teacher"]
POINTS = [name + "_pp" for name in FEATURES]


def explain(model, inputs):
    """Exact probability SHAP relative to a single training-mean profile."""
    if list(model["features"]) != FEATURES:
        raise ValueError("Unexpected feature order")
    x = inputs[FEATURES].to_numpy(float)
    if not np.isfinite(x).all():
        raise ValueError("Incomplete model inputs")

    def probability(values):
        return predict(model, pd.DataFrame(values, columns=FEATURES))

    reference = model["center"].reshape(1, -1)
    explainer = shap.Explainer(probability, reference, algorithm="exact")
    result = explainer(x, max_evals=2 ** len(FEATURES))
    points = pd.DataFrame(result.values * 100, columns=POINTS, index=inputs.index)
    points["Reference_pct"] = result.base_values * 100
    np.testing.assert_allclose(points.sum(axis=1), probability(x) * 100, atol=1e-9, rtol=0)
    return points


def run():
    inputs = pd.read_csv(PROCESSED / "test_features.csv")
    saved = pd.read_csv(PREDICTIONS / "logistic_2025.csv", usecols=KEY + ["Risk", "Warning"])
    rows = inputs.merge(saved, on=KEY, validate="one_to_one")
    if len(rows) != 576 or not rows.Academic_Year.eq(2024).all():
        raise ValueError("Expected all 576 groups from 2024")
    with np.load(MODELS / "logistic.npz", allow_pickle=False) as model:
        points = explain(model, rows)
    np.testing.assert_allclose(points.sum(axis=1), rows.Risk * 100, rtol=0, atol=1e-9)
    report = pd.concat([rows[KEY + ["Risk", "Warning"] + FEATURES], points], axis=1)
    report = report.sort_values("Risk", ascending=False, kind="stable").reset_index(drop=True)
    summary = pd.DataFrame({"Clue": LABELS, "Mean_absolute_pp": points[POINTS].abs().mean().values})
    summary = summary.sort_values("Mean_absolute_pp", ascending=False)
    report.to_csv(PREDICTIONS / "shap_2025.csv", index=False)
    summary.to_csv(METRICS / "shap_2025.csv", index=False)
    return report, summary


if __name__ == "__main__":
    report, summary = run()
    print(summary.round(3).to_string(index=False))
    print(report.iloc[47].to_string())
