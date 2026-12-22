from types import SimpleNamespace

import pandas as pd
import pytest

from configs.settings import PREDICTIONS
from src.recommendations.engine import ACTIVITIES, build, draft


def test_rules():
    row = SimpleNamespace(Warning=True, Competency="Word Problems", Valid_Scores=10,
                          Current_Avg_Score=54, Previous_Avg_Score=54)
    assert draft(row)["Pattern"] == "Both years below 55%"
    row.Previous_Avg_Score = 55
    assert draft(row)["Pattern"] == "Latest year below 55%"
    row.Current_Avg_Score = 55
    assert draft(row)["Pattern"] == "Latest year at or above 55%"
    for field, value in [("Warning", False), ("Competency", "Unknown"), ("Valid_Scores", 9),
                         ("Current_Avg_Score", float("nan"))]:
        assert draft(SimpleNamespace(**{**vars(row), field: value})) is None


@pytest.mark.skipif(not (PREDICTIONS / "shap_2025.csv").exists(), reason="Run Notebook 8")
def test_review_data():
    rows = pd.read_csv(PREDICTIONS / "shap_2025.csv")
    plans = build(rows)
    assert len(plans) == rows.Warning.sum() == 95
    assert plans.Review.eq("Pending").all()
    assert set(plans.Competency) == set(ACTIVITIES)
    assert plans.Pattern.value_counts().tolist() == [54, 27, 14]
    pd.testing.assert_frame_equal(build(rows.assign(Target=1)), plans)
    with pytest.raises(ValueError):
        build(pd.concat([rows, rows.iloc[:1]]))
