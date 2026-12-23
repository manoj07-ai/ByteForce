import numpy as np
import pandas as pd
import pytest
from fastapi import HTTPException

from backend.forecast import calculate, explain, source, template
from configs.settings import MODELS, PREDICTIONS
from src.models.logistic import FEATURES


def test_explanations_match_saved_shap():
    frame = pd.read_csv(PREDICTIONS / "shap_2025.csv")
    with np.load(MODELS / "logistic.npz") as model:
        base, effects = explain(model, frame)
    np.testing.assert_allclose(base, frame.Reference_pct)
    np.testing.assert_allclose(effects, frame[[f+"_pp" for f in FEATURES]], atol=1e-8)


def test_prediction_upload_and_student_support():
    clusters = set(source().Cluster)
    rows = calculate(None, clusters)
    from types import SimpleNamespace
    school = "SCH-017"
    request = SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(workspaces={
        ("Teacher", school): {"clusterId": "Cluster 09"},
        ("Block Officer", "Guntur"): {}, ("Divisional Office", "Division 1"): {}
    })))
    for role, key in [("Block Officer", "Guntur"), ("Divisional Office", "Division 1")]:
        with pytest.raises(HTTPException) as denied:
            template(request, role, key)
        assert denied.value.status_code == 403
    csv = template(request, "Teacher", school).body
    assert len(csv.splitlines()) == 289
    assert len(rows) == 576
    assert sum(r["warning"] for r in rows) == 95
    for r in rows:
        assert r["risk"] == pytest.approx(r["reference"] + sum(x["impact"] for x in r["drivers"]))
        assert bool(r["plan"]) == r["warning"]
    first = next(r for r in rows if r["cluster"] == "Cluster 09")
    scope = {first["cluster"]}
    results = calculate(csv, scope, school)
    assert len(results) == 48
    assert results[0]["risk"] == pytest.approx(first["risk"])
    for result in results:
        assert len(result["students"]) == 6
        assert result["activity"] and result["followUp"]
    from io import BytesIO
    frame = pd.read_csv(BytesIO(csv))
    row = frame.iloc[0]
    for value in (np.nan, 40.0, 85.0):
        frame.loc[0, "Score_Pct"] = value
        updated = calculate(frame.to_csv(index=False).encode(), scope, school)
        matches = [s["score"] for g in updated if g["skill"] == row.Competency
                   for s in g["students"] if s["id"] == row.Student_ID]
        assert matches == [None if pd.isna(value) else value]
    with pytest.raises(HTTPException):
        calculate(b"bad,file", scope, school)


def test_upload_selects_school_and_year():
    from backend.forecast import uploaded
    data = source()
    expected = data[(data.School_ID == "SCH-001") & (data.Academic_Year == 2025)]
    for frame in [data, data.drop(columns="School_ID"), expected]:
        result = uploaded(frame.to_csv(index=False).encode(), expected)
        assert len(result) == 288
        assert set(result.Student_ID) == set(expected.Student_ID)
        assert result.Academic_Year.eq(2025).all()
    for frame, message in [(expected.iloc[1:], "1 missing"),
                           (pd.concat([expected, expected.iloc[:1]]), "1 duplicate"),
                           (data[data.School_ID == "SCH-002"], "No matching")]:
        with pytest.raises(HTTPException) as error:
            uploaded(frame.to_csv(index=False).encode(), expected)
        assert message in error.value.detail
