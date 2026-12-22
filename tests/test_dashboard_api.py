"""Check that the dashboard tells the same story as the final evaluation."""
from collections import Counter
import json

import pytest

from backend.app import build_dashboard
from configs.settings import PREDICTIONS


@pytest.mark.skipif(not (PREDICTIONS / "teacher_review_2025.csv").exists(), reason="Run Notebook 9")
def test_dashboard_results():
    data = build_dashboard()
    assert 'Student_ID' not in json.dumps(data, allow_nan=False)
    entries = data["entries"]
    labels = {b["id"]: b["name"] for div in data["hierarchy"]
              for district in div["districts"] for b in district["blocks"]}
    assert len(labels) == 12
    assert Counter(e["blockId"] for e in entries) == {key: 48 for key in labels}
    assert {e["clusterId"] for e in entries if e["blockName"] == "Pedana"} == {"Cluster 07"}
    assert {e["clusterId"] for e in entries if e["blockName"] == "Avanigadda"} == {"Cluster 08"}
    assert all(e["blockName"] == labels[e["blockId"]] for e in entries)
    assert len(set(e["id"] for e in entries)) == len(entries) == 576
    assert Counter(e["tier"] for e in entries) == {
        "Caught": 70, "Missed": 82, "False alarm": 25, "Clear": 399
    }
    for e in entries:
        assert bool(e["recommendedAction"]) == e["warning"]
        assert len(e["shapDrivers"]) == 7
        risk = e["reference"] + sum(d["impact"] for d in e["shapDrivers"])
        assert abs(risk - e["riskScore"]) < 0.05
    clusters = [c for div in data["hierarchy"] for district in div["districts"]
                for block in district["blocks"] for c in block["clusters"]]
    assert len(clusters) == 12
    for cluster in clusters:
        assert Counter(r["year"] for r in cluster["records"]) == {str(y): 6 for y in range(2020, 2026)}
        for row in cluster["records"]:
            assert sum(row["riskCounts"].values()) == len(row["competencies"]) == 8
            assert (row["predictedNextYearRisk"] is not None) == (row["year"] == "2025")



@pytest.mark.skipif(not (PREDICTIONS / "teacher_review_2025.csv").exists(), reason="Run Notebook 9")
def test_demo_scopes(monkeypatch, tmp_path):
    import pandas as pd
    from fastapi import HTTPException
    from backend import app as service
    from backend.app import app, build_workspaces, dashboard, health
    from configs.settings import PROCESSED

    raw = pd.read_parquet(PROCESSED / "synthetic_student_learning_outcomes.parquet")
    workspaces = build_workspaces()
    monkeypatch.setattr(app.state, "workspaces", workspaces, raising=False)
    assert len(workspaces) == 29
    monkeypatch.setattr(service, "dist", tmp_path)
    with pytest.raises(HTTPException) as error:
        health()
    assert error.value.status_code == 503
    (tmp_path / "index.html").write_text("<html></html>", encoding="utf8")
    assert health() == {"status": "ok"}
    for (role, key) in workspaces:
        payload = dashboard(role, key)
        json.dumps(payload, allow_nan=False)
        if role == "Teacher":
            school = raw[raw.School_ID == key]
            roster = {(r["id"], r["year"]): r for r in payload["students"]}
            assert len(roster) == len(payload["students"]) == 216
            assert not payload["entries"] and not payload["hierarchy"]
            for r in school.itertuples():
                record = roster[r.Student_ID, str(r.Academic_Year)]
                assert record["scores"][r.Competency] == (None if pd.isna(r.Score_Pct) else r.Score_Pct)
                assert record["attendance"] == (None if pd.isna(r.Attendance_Pct) else r.Attendance_Pct)
        else:
            field = "Division" if role == "Divisional Office" else "AP_District"
            area = raw[raw[field] == key]
            assert set(payload["schools"]) == set(area.School_ID)
            assert "STU-" not in json.dumps(payload)
            assert {e["clusterId"] for e in payload["entries"]} == set(area.Cluster)
            assert len(payload["entries"]) == 48 * area.Cluster.nunique()
            for school, rows in payload["schools"].items():
                assert sum(r["observed"] for r in rows) == area[area.School_ID == school].Score_Pct.count()
    for role, assignment in [("Teacher", "Guntur"), ("Block Officer", "Division 1"),
                             ("Divisional Office", "SCH-002"), ("Policy Admin", "")]:
        with pytest.raises(HTTPException) as error:
            dashboard(role, assignment)
        assert error.value.status_code == 404
