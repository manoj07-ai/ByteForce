"""Score the saved logistic model on the 2025 holdout, without refitting."""
import numpy as np
import pandas as pd

from configs.settings import METRICS, MODELS, PREDICTIONS, PROCESSED
from src.models.logistic import FEATURES, KEY, predict, top_k

BUDGET = 95


def make_warnings():
    inputs = pd.read_csv(PROCESSED / "test_features.csv").sort_values(KEY)
    if (len(inputs) != 576 or not inputs.Academic_Year.eq(2024).all()
            or inputs.duplicated(KEY).any() or inputs[KEY].isna().any().any()
            or not np.isfinite(inputs[FEATURES]).all().all()):
        raise ValueError("Expected 576 unique groups with complete 2024 inputs")
    with np.load(MODELS / "logistic.npz", allow_pickle=False) as model:
        if list(model["features"]) != FEATURES:
            raise ValueError("Unexpected saved model inputs")
        risk = predict(model, inputs)
    if not np.isfinite(risk).all():
        raise ValueError("Invalid model estimates")
    return inputs[KEY].assign(Risk=risk, Warning=top_k(risk, BUDGET))


def check_answers(warnings, answers):
    rows = warnings.merge(answers, on=KEY, how="outer", validate="one_to_one", indicator=True)
    if (not rows["_merge"].eq("both").all() or not rows.Outcome_Year.eq(2025).all()
            or not rows.Target.isin([0, 1]).all()):
        raise ValueError("Expected exactly one 2025 answer per prediction")
    low = rows.Target.eq(1)
    alert = rows.Warning
    hits = (low & alert).sum()
    stats = dict(groups=len(rows), below_55=low.sum(), warnings=alert.sum(),
                 caught=hits, missed=(low & ~alert).sum(), false_alarms=(~low & alert).sum(),
                 correct_no_warning=(~low & ~alert).sum(), precision=hits / alert.sum(),
                 recall=hits / low.sum(), accuracy=(low == alert).mean())
    return rows.drop(columns="_merge"), pd.DataFrame([stats])


def run():
    warnings = make_warnings()
    answers = pd.read_csv(PROCESSED / "test_targets.csv")
    results, scores = check_answers(warnings, answers)
    results.to_csv(PREDICTIONS / "logistic_2025.csv", index=False)
    scores.to_csv(METRICS / "logistic_2025.csv", index=False)
    return scores


if __name__ == "__main__":
    print(run().to_string(index=False))
