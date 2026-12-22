"""Regression checks for the supplied snapshot plus isolated fault tests."""

import pandas as pd
import pytest

from configs.settings import RAW
from src.data.validation import GROUP, ID, YEAR, group_coverage, transitions, validate


@pytest.fixture(scope="module")
def data():
    path = RAW / "synthetic_student_learning_outcomes.csv"
    if not path.exists():
        pytest.skip("Local synthetic CSV required for snapshot checks")
    return pd.read_csv(path)


def test_snapshot(data):
    assert data.shape in {(41472, 15), (41472, 22)}
    assert data[ID].nunique() == 2304
    assert data.groupby(YEAR)[ID].nunique().eq(864).all()
    assert data.Score_Pct.isna().sum() == data.Status.isna().sum() == 207
    assert data.Attendance_Pct.isna().sum() == 416
    issues = validate(data)
    assert not issues.any(), issues[issues > 0]


def test_coverage(data):
    groups = group_coverage(data)
    assert groups.students.eq(12).all()
    assert groups.valid_scores.value_counts().to_dict() == {12: 3254, 11: 197, 10: 5}
    assert groups.groupby(level=GROUP).size().eq(6).sum() == 576
    pairs = transitions(groups)
    assert pairs.index.tolist() == list(range(2020, 2025))
    assert pairs.matched.eq(576).all() and pairs.eligible.eq(576).all()
    assert pairs.below_55.tolist() == [145, 135, 95, 135, 152]


@pytest.mark.parametrize("field,value,check", [
    ("Gender", "Male", "Student_ID -> Gender"),
    ("Grade", 5, "Student_ID+Academic_Year -> Grade"),
    ("School_ID", "other", "Student_ID -> School_ID"),
    ("Cluster", "other", "School_ID -> Cluster"),
    ("Block", "other", "Cluster -> Block"),
    ("District", "other", "Block -> District"),
    ("Division", "other", "District -> Division"),
    ("Subject", "Mathematics", "invalid subject mapping"),
    ("Score_Pct", -1, "Score_Pct"),
    ("Attendance_Pct", 101, "Attendance_Pct"),
    ("Status", "High Risk", "status mismatch"),
])
def test_conflicts(data, field, value, check):
    sample = data.iloc[:8].copy()
    sample.loc[0, field] = value
    assert validate(sample)[check] > 0


def test_identity_and_progression(data):
    sample = data[data[ID] == data.loc[data.Grade.eq(4), ID].iloc[0]].copy()
    assert not validate(sample).any()
    assert validate(pd.concat([sample, sample.iloc[:1]]))["duplicate keys"] == 1
    assert validate(sample[sample.Grade != 5])["progression"] == 1
    sample.loc[sample.Grade == 5, ID] = "changed"
    assert validate(sample)["late entry above grade 4"] == 1


def test_missing_schema():
    with pytest.raises(ValueError, match="Student_ID"):
        validate(pd.DataFrame())


def test_same_grade_strict_threshold_and_insufficient_evidence():
    # Boundary values for the matching function only, independent of the CSV.
    keys = pd.MultiIndex.from_product(
        [[2020, 2021], ["A"], [4, 5, 6], ["Female"], ["X"]], names=[YEAR, *GROUP]
    )
    groups = pd.DataFrame({"valid_scores": [12, 12, 12, 10, 11, 9],
                           "mean": [60, 60, 60, 55, 54.99, 40]}, index=keys)
    row = transitions(groups).loc[2020]
    assert (row.matched, row.eligible, row.below_55) == (3, 2, 1)
    assert transitions(groups.iloc[[0, 4]]).loc[2020, "matched"] == 0
    assert transitions(groups.rename(index={2021: 2022}, level=YEAR)).matched.eq(0).all()
