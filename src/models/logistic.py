"""Train a group-level model and compare warnings on validation data only."""
import numpy as np
import pandas as pd

from configs.settings import METRICS, MODELS, PREDICTIONS, PROCESSED
from src.features.group_features import KEY

FEATURES = ["Current_Avg_Score", "Previous_Avg_Score", "Score_Std",
            "Below_55_Percentage", "Valid_Scores", "Average_Attendance", "Average_PTR"]


def read_split(name):
    years = {"train": [2021, 2022], "validation": [2023]}[name]
    x = pd.read_csv(PROCESSED / f"{name}_features.csv")
    y = pd.read_csv(PROCESSED / f"{name}_targets.csv")
    frame = x.merge(y, on=KEY, validate="one_to_one")
    if (len(x) != len(y) or len(frame) != len(x)
            or frame.groupby("Academic_Year").size().to_dict() != {yr: 576 for yr in years}
            or not frame.Outcome_Year.eq(frame.Academic_Year + 1).all()
            or not frame.Target.isin([0, 1]).all()
            or not np.isfinite(frame[FEATURES].to_numpy()).all()):
        raise ValueError("Check the years, labels, group coverage and numeric inputs")
    return frame.sort_values(KEY).reset_index(drop=True)


def sigmoid(z):
    return 1 / (1 + np.exp(-np.clip(z, -500, 500)))


def fit(train):
    """Minimize summed logistic loss with a unit L2 penalty, excluding intercept."""
    raw = train[FEATURES].to_numpy(float)
    center, scale = raw.mean(axis=0), raw.std(axis=0)
    scale[scale == 0] = 1
    x = np.column_stack([np.ones(len(raw)), (raw - center) / scale])
    y = train.Target.to_numpy()
    weights = np.zeros(x.shape[1])
    penalty = np.eye(len(weights))
    penalty[0, 0] = 0
    for _ in range(50):
        p = sigmoid(x @ weights)
        gradient = x.T @ (p - y) + penalty @ weights
        curvature = x.T @ ((p * (1 - p))[:, None] * x) + penalty
        step = np.linalg.solve(curvature, gradient)
        weights -= step
        if np.max(np.abs(step)) < 1e-9:
            return dict(center=center, scale=scale, weights=weights, features=np.array(FEATURES))
    raise RuntimeError("Logistic regression did not converge")


def predict(model, rows):
    raw = rows[list(model["features"])].to_numpy(float)
    x = (raw - model["center"]) / model["scale"]
    return sigmoid(model["weights"][0] + x @ model["weights"][1:])


def top_k(scores, k):
    # Stable sorting keeps the group key order when two scores tie.
    order = np.argsort(-np.asarray(scores), kind="stable")
    return np.argsort(order) < k


def compare(model, rows):
    results = rows[KEY + ["Outcome_Year", "Target", "Current_Avg_Score"]].copy()
    risk = predict(model, rows)
    results["Risk"] = risk
    results["Baseline"] = rows.Current_Avg_Score < 55
    results["Logistic_equal"] = top_k(risk, int(results.Baseline.sum()))
    results["Logistic_half"] = risk >= 0.5
    actual = rows.Target.eq(1)
    metrics = {}
    for name in ["Baseline", "Logistic_equal", "Logistic_half"]:
        alert = results[name]
        hits = int((alert & actual).sum())
        metrics[name] = dict(warnings=alert.sum(), caught=hits, missed=(~alert & actual).sum(),
                             false_alarms=(alert & ~actual).sum(), correct_no_alert=(~alert & ~actual).sum(),
                             precision=hits / alert.sum() if alert.any() else np.nan,
                             recall=hits / actual.sum(), accuracy=(alert == actual).mean())
    return results, pd.DataFrame.from_dict(metrics, orient="index")


if __name__ == "__main__":
    model = fit(read_split("train"))
    np.savez(MODELS / "logistic.npz", **model)
    predictions, scores = compare(model, read_split("validation"))
    predictions.to_csv(PREDICTIONS / "validation_logistic.csv", index=False)
    scores.to_csv(METRICS / "model_comparison.csv", index_label="method")
    print(scores.round(4).to_string())
