import pandas as pd
import pytest

from configs.settings import MODELS, RAW, PROCESSED
from src.evaluation.final_logistic import check_answers, make_warnings
from src.features.group_features import GROUP


@pytest.mark.skipif(not all(p.exists() for p in [
    MODELS / "logistic.npz", PROCESSED / "test_features.csv",
    PROCESSED / "test_targets.csv", RAW / "synthetic_student_learning_outcomes.csv"
]), reason="Requires local data and trained model")
def test_holdout_against_raw_averages():
    alerts = make_warnings()
    assert alerts.Warning.sum() == 95
    assert alerts.loc[alerts.Warning, "Risk"].min() >= alerts.loc[~alerts.Warning, "Risk"].max()
    answers = pd.read_csv(PROCESSED / "test_targets.csv")
    rows, metrics = check_answers(alerts, answers.iloc[::-1])
    raw = pd.read_csv(RAW / "synthetic_student_learning_outcomes.csv")
    scores = raw[raw.Academic_Year == 2025].groupby(GROUP).Score_Pct
    assert scores.count().min() >= 10
    actual = scores.mean().lt(55)
    pd.testing.assert_series_equal(rows.set_index(GROUP).Target.astype(bool).sort_index(),
                                   actual, check_names=False)
    assert metrics.loc[0, ["caught", "missed", "false_alarms", "correct_no_warning"]].tolist() == [70, 82, 25, 399]
    with pytest.raises(ValueError):
        check_answers(alerts, answers.iloc[:-1])
    with pytest.raises(ValueError):
        check_answers(alerts, answers.assign(Outcome_Year=2024))
