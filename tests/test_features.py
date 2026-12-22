import pandas as pd
import pytest

from src.data.preprocessing import SOURCE
from src.features.group_features import KEY, SPLITS, make_features, make_targets, save_splits


def sample():
    return pd.DataFrame([
        [year, "A", 5, "Female", "Skill", i, 55.0, 80.0, 30]
        for year in range(2020, 2026) for i in range(11)
    ], columns=KEY + ["Student_ID", "Score_Pct", "Attendance_Pct", "PTR"])


def test_later_scores_cannot_change_earlier_inputs():
    data = sample()
    before = make_features(data)
    data.loc[data.Academic_Year >= 2023, ["Score_Pct", "Attendance_Pct", "PTR"]] = 20
    after = make_features(data)
    pd.testing.assert_frame_equal(before.iloc[:2], after.iloc[:2])
    assert make_targets(data).Target.tolist() == [0, 1, 1, 1]
    data.loc[data.Academic_Year == 2025, "Score_Pct"] = 100
    pd.testing.assert_frame_equal(after, make_features(data))


def test_missing_values_and_year_gaps(tmp_path):
    data = sample()
    data.loc[11, ["Score_Pct", "Attendance_Pct"]] = float("nan")
    data.loc[12, "Score_Pct"] = 54
    row = make_features(data).iloc[0]
    assert row.Student_Count == 11 and row.Valid_Scores == 10
    assert row.Below_55_Percentage == 10 and row.Average_Attendance == 80
    data.loc[22:23, "Score_Pct"] = float("nan")
    assert make_features(data).Academic_Year.tolist() == [2021, 2024]
    assert 2021 not in make_targets(data).Academic_Year.values
    with pytest.raises(ValueError, match="Missing next-year"):
        save_splits(make_features(data), make_targets(data), tmp_path)


@pytest.mark.skipif(not SOURCE.exists(), reason="Local CSV required")
def test_group_files(tmp_path):
    data = pd.read_csv(SOURCE)
    features = make_features(data)
    assert len(features) == 2304 and not features.duplicated(KEY).any()
    assert not {"Target", "Outcome_Year", "Status", "Student_ID"} & set(features)
    save_splits(features, make_targets(data), tmp_path)
    for name, years in SPLITS.items():
        inputs = pd.read_csv(tmp_path / f"{name}_features.csv")
        labels = pd.read_csv(tmp_path / f"{name}_targets.csv")
        pd.testing.assert_frame_equal(inputs[KEY], labels[KEY])
        assert inputs.groupby("Academic_Year").size().to_dict() == {y: 576 for y in years}
        assert labels.Outcome_Year.eq(inputs.Academic_Year + 1).all()
        assert labels.Target.isin([0, 1]).all()
