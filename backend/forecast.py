"""Score the next same-grade cohort. Nothing from an upload is persisted."""
from io import BytesIO
from math import comb

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, Request, Response
from starlette.concurrency import run_in_threadpool

from configs.settings import PROCESSED, MODELS
from src.features.group_features import GROUP, summarize
from src.models.logistic import FEATURES, predict
from src.evaluation.final_logistic import BUDGET
from src.recommendations.engine import ACTIVITIES, draft

router = APIRouter()
KEY = GROUP + ["Student_ID"]
VALUES = ["Score_Pct", "Attendance_Pct", "PTR"]
COLUMNS = ["Academic_Year"] + KEY + VALUES
LIMIT = 12 * 1024 * 1024
NAMES = ["2025 average", "2024 average", "Score spread", "Share below 55%",
         "Recorded scores", "Attendance", "Pupils per teacher"]


def explain(model, rows):
    """Exact single-reference SHAP for the seven logistic inputs, in points."""
    n = len(FEATURES)
    bits = 1 << np.arange(n)
    masks = np.arange(2**n)
    active = (masks[:, None] & bits) != 0
    terms = (rows[FEATURES].to_numpy(float) - model["center"]) / model["scale"]
    logits = (terms * model["weights"][1:]) @ active.T + model["weights"][0]
    probabilities = 100 / (1 + np.exp(-np.clip(logits, -500, 500)))
    effects = []
    for bit in bits:
        off = masks[(masks & bit) == 0]
        weights = [1 / (n * comb(n-1, int(k))) for k in active[off].sum(axis=1)]
        effects.append((probabilities[:, off | bit] - probabilities[:, off]) @ weights)
    return probabilities[:, 0], np.column_stack(effects)


def source():
    return pd.read_parquet(PROCESSED / "synthetic_student_learning_outcomes.parquet",
                           columns=COLUMNS + ["School_ID"], filters=[("Academic_Year", ">=", 2024)])


def teacher_scope(request, role, assignment):
    scope = request.app.state.workspaces.get((role, assignment))
    if role != "Teacher" or not scope:
        raise HTTPException(403, "Choose a teacher workspace.")
    return scope["clusterId"]


@router.get("/api/forecast/template")
def template(request: Request, role: str, assignment: str):
    teacher_scope(request, role, assignment)
    data = source()
    rows = data.loc[(data.Academic_Year == 2025) & (data.School_ID == assignment)]
    return Response(rows.to_csv(index=False), media_type="text/csv",
                    headers={"Content-Disposition": f"attachment; filename=ByteForce-{assignment}-2025.csv"})


def uploaded(body, expected):
    try:
        frame = pd.read_csv(BytesIO(body), encoding="utf-8-sig", dtype=str, keep_default_na=False)
        if not set(COLUMNS).issubset(frame) or not isinstance(frame.index, pd.RangeIndex):
            raise ValueError
        school = expected.School_ID.iloc[0]
        for field in COLUMNS + (["School_ID"] if "School_ID" in frame else []):
            frame[field] = frame[field].str.strip()
        years = frame.Academic_Year
        if not years.isin([str(i) for i in range(2020, 2026)]).all():
            raise HTTPException(422, "Use academic years from 2020 to 2025. Only 2025 is used.")
        frame = frame.loc[years == "2025"]
        if frame.empty:
            raise HTTPException(422, "This file has no 2025 rows. Use the 2025 sample or the full project CSV.")
        if "School_ID" in frame:
            frame = frame.loc[frame.School_ID == school]
        elif len(frame) > len(expected):
            # Earlier multi-school templates used student IDs without a school column.
            frame = frame.loc[frame.Student_ID.isin(expected.Student_ID)]
        if frame.empty or not frame.Student_ID.isin(expected.Student_ID).any():
            raise HTTPException(422, f"No matching 2025 students for {school}. Select the correct school or download its sample CSV.")
        frame = frame[COLUMNS].copy()
        for name in ["Academic_Year", "Grade"] + VALUES:
            frame[name] = pd.to_numeric(frame[name].replace("", np.nan), errors="raise")
    except (ValueError, UnicodeError, pd.errors.ParserError):
        raise HTTPException(422, "Use the UTF-8 CSV template with numeric scores, attendance and PTR.")
    duplicates = int(frame.duplicated(KEY).sum())
    given, required = frame.set_index(KEY).index, expected.set_index(KEY).index
    missing, unexpected = len(required.difference(given)), len(given.difference(required))
    if duplicates or missing or unexpected:
        raise HTTPException(422, f"{school} needs {len(expected)} assessments for 2025. "
                            f"Found {len(frame)} rows with {missing} missing, {duplicates} duplicate "
                            f"and {unexpected} unmatched records. Check IDs, grades, gender, cluster and skill.")
    for col in VALUES[:2]:
        if not frame[col].dropna().between(0, 100).all():
            raise HTTPException(422, f"{col} must be blank or between 0 and 100.")
    if not (np.isfinite(frame.PTR) & (frame.PTR > 0)).all():
        raise HTTPException(422, "PTR must be a positive number.")
    return frame


def calculate(body, allowed, school=None):
    data = source()
    current = data.loc[data.Academic_Year == 2025].copy()
    mask = current.School_ID == school
    local = current.loc[mask, COLUMNS]
    if body:
        local = uploaded(body, current.loc[mask])
        current = pd.concat([current.loc[~mask, COLUMNS], local], ignore_index=True)
    students = {}
    for key, group in local.groupby(GROUP):
        students[key] = [
            dict(id=r.Student_ID, score=None if pd.isna(r.Score_Pct) else float(r.Score_Pct))
            for r in group.sort_values(["Score_Pct", "Student_ID"]).itertuples()
        ]
    previous = summarize(data[data.Academic_Year == 2024]).set_index(GROUP).Current_Avg_Score
    rows = summarize(current).set_index(GROUP).sort_index()
    rows["Previous_Avg_Score"] = previous
    if len(rows) != 576 or not np.isfinite(rows[FEATURES].to_numpy(float)).all():
        raise HTTPException(422, "Each group needs at least 10 scores and one attendance record.")
    rows = rows.reset_index()
    rows["id"] = np.arange(1, len(rows)+1)
    with np.load(MODELS / "logistic.npz", allow_pickle=False) as model:
        if list(model["features"]) != FEATURES:
            raise ValueError("Unexpected model features")
        rows["Risk"] = predict(model, rows)
        rows = rows.sort_values("Risk", ascending=False, kind="stable")
        rows["rank"] = np.arange(1, len(rows)+1)
        rows["Warning"] = rows["rank"] <= BUDGET
        rows = rows[rows.Cluster.isin(allowed)]
        base, impacts = explain(model, rows)
    results = []
    for i, row in enumerate(rows.itertuples()):
        plan = draft(row)
        results.append(dict(id=row.id, cluster=row.Cluster, grade=f"Grade {row.Grade}",
            gender="Girls" if row.Gender=="Female" else "Boys", skill=row.Competency,
            risk=row.Risk*100, rank=row.rank, warning=row.Warning, reference=base[i],
            drivers=[dict(name=n, impact=v, value=float(getattr(row,f)))
                     for n,v,f in zip(NAMES,impacts[i],FEATURES)],
            students=students.get((row.Cluster, row.Grade, row.Gender, row.Competency), []),
            activity=ACTIVITIES[row.Competency][0], followUp=ACTIVITIES[row.Competency][1],
            plan=plan))
    return results


@router.post("/api/forecast")
async def forecast(request: Request, role: str, assignment: str):
    cluster = teacher_scope(request, role, assignment)
    body = bytearray()
    async for chunk in request.stream():
        if len(body)+len(chunk)>LIMIT:
            raise HTTPException(413, "Choose a CSV under 12 MB.")
        body.extend(chunk)
    if not body and request.headers.get("content-type","").startswith("text/csv"):
        raise HTTPException(422, "The CSV is empty.")
    return await run_in_threadpool(calculate, body, {cluster}, assignment)

