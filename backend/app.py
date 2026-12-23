"""Serve the React dashboard and synthetic school workspaces."""
from contextlib import asynccontextmanager

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from backend.forecast import router as forecast_router

from configs.settings import ROOT, PROCESSED, PREDICTIONS, MODELS
from src.features.group_features import KEY
from src.models.logistic import FEATURES, predict, top_k
from src.evaluation.final_logistic import BUDGET

LABELS = ["2024 score", "2023 score", "Score spread", "Share below 55%",
          "Score count", "Attendance", "Pupils per teacher"]


# Synthetic placements. See frontend/README.md for sources and assumptions.
MANDALS = {
    "Guntur": "Guntur East", "Tenali": "Tenali",
    "Mangalagiri-Tadepalli": "Mangalagiri", "Ponnur": "Ponnur",
    "Machilipatnam": "Machilipatnam North", "Gudivada": "Gudivada",
    "Pedana": "Pedana", "Avanigadda": "Avanigadda",
    "Ongole": "Ongole Urban", "Chimakurthy": "Chimakurthi",
    "Tangutur": "Tanguturu", "Singarayakonda": "Singaraya Konda",
}


def load_forecasts():
    x = pd.read_csv(PROCESSED / "test_features.csv").sort_values(KEY)
    with np.load(MODELS / "logistic.npz", allow_pickle=False) as model:
        risk = predict(model, x)
    x = x.assign(probability=risk, flagged=top_k(risk, BUDGET))
    effects = pd.read_csv(PREDICTIONS / "shap_2025.csv")
    plans = pd.read_csv(PREDICTIONS / "teacher_review_2025.csv")
    cols = [f + "_pp" for f in FEATURES]
    data = x.merge(effects[KEY + cols + ["Reference_pct", "Risk", "Warning"]],
                   on=KEY, validate="1:1")
    data = data.merge(plans[KEY + ["First_check", "Activity", "Next_lesson"]],
                      on=KEY, how="left", validate="1:1")
    if (len(data) != 576 or len(x) != 576 or len(plans) != BUDGET
            or not data.Academic_Year.eq(2024).all()
            or not data.flagged.equals(data.Warning)
            or not data.flagged.equals(data.Activity.notna())
            or not np.allclose(data.probability, data.Risk, atol=1e-10, rtol=0)
            or not np.allclose(data[cols].sum(axis=1) + data.Reference_pct, 100 * data.Risk)):
        raise ValueError("Rebuild the 2025 predictions, SHAP and activities before serving")
    return data.set_index(KEY[1:])


def school_records(raw):
    # One record per pupil and year. Keep unobserved values as JSON null.
    keys = ["School_ID", "Student_ID", "Academic_Year", "Grade", "Gender"]
    scores = raw.pivot(index=keys, columns="Competency", values="Score_Pct")
    scores["attendance"] = raw.groupby(keys).Attendance_Pct.first()
    scores = scores.astype(object).where(scores.notna(), None)
    schools = {}
    for (school, student, year, grade, gender), values in scores.to_dict("index").items():
        schools.setdefault(school, []).append(dict(
            id=student, year=str(year), grade=f"Grade {grade}",
            gender="Girls" if gender == "Female" else "Boys",
            attendance=values.pop("attendance"), scores=values))
    return schools


def school_summary(rows):
    groups = {}
    for row in rows:
        key = (row["year"], row["grade"], row["gender"])
        group = groups.setdefault(key, dict(year=key[0], grade=key[1], gender=key[2],
                                            students=0, total=0, observed=0))
        group["students"] += 1
        for value in row["scores"].values():
            if value is not None:
                group["observed"] += 1
                group["total"] += value
    return list(groups.values())


def build_dashboard(raw=None):
    forecasts = load_forecasts()
    if raw is None:
        raw = pd.read_parquet(PROCESSED / "synthetic_student_learning_outcomes.parquet")
    divisions, entries = [], []
    for div, area in raw.groupby("Division"):
        districts = []
        divisions.append(dict(id=div, name=div, districts=districts))
        for dist, district in area.groupby("AP_District"):
            blocks = []
            districts.append(dict(id=dist, name=dist, divisionId=div, blocks=blocks))
            mandals = district.Demo_Place.map(MANDALS)
            if mandals.isna().any():
                raise ValueError("Missing demo mandal assignment")
            for block_name, section in district.groupby(mandals):
                clusters = []
                ids = dict(divisionId=div, districtId=dist)
                block = f"{dist}/{block_name}"
                blocks.append(dict(id=block, name=block_name, **ids, clusters=clusters))
                for cluster, school in section.groupby("Cluster"):
                    name = f"{block_name} · {cluster}"
                    records = []
                    clusters.append(dict(id=cluster, name=name, code=cluster, **ids,
                                         blockId=block, schoolsCount=school.School_ID.nunique(),
                                         schools=sorted(school.School_ID.unique().tolist()), records=records))
                    for (year, grade, sex), cohort in school.groupby(["Academic_Year", "Grade", "Gender"]):
                        group = dict(grade=f"Grade {grade}", gender="Girls" if sex == "Female" else "Boys")
                        values = cohort.groupby("Competency").Score_Pct.mean()
                        counts = dict(onTrack=0, watchlist=0, highRisk=0, criticalDrop=0, noData=0)
                        risks = []
                        for skill, mean in values.items():
                            band = ("noData" if pd.isna(mean) else "criticalDrop" if mean < 40
                                    else "highRisk" if mean < 55 else "watchlist" if mean < 70 else "onTrack")
                            counts[band] += 1
                            if year != 2025:
                                continue
                            row = forecasts.loc[(cluster, grade, sex, skill)]
                            risks.append(float(row.Risk) * 100)
                            drivers = sorted([dict(factor=label, impact=round(float(row[f + "_pp"]), 2))
                                              for label, f in zip(LABELS, FEATURES)],
                                             key=lambda item: -abs(item["impact"]))
                            main = drivers[0]
                            direction = "raised" if main["impact"] > 0 else "lowered"
                            tier = ("Caught" if mean < 55 else "False alarm") if row.Warning else (
                                "Missed" if mean < 55 else "Clear")
                            entries.append(dict(
                                id=f"{cluster[-2:]}-G{grade}-{sex[0]}-{skill}", entityType="Group",
                                label=skill, **ids, **group, blockId=block, clusterId=cluster,
                                clusterName=name, blockName=block_name, riskScore=round(float(row.Risk)*100, 2),
                                tier=tier, warning=bool(row.Warning), year="2025", score=round(mean, 2),
                                shapReason=f"{main['factor']} {direction} risk by {abs(main['impact']):.2f} points.",
                                shapDrivers=drivers, reference=round(float(row.Reference_pct), 2),
                                firstCheck=row.First_check if row.Warning else "",
                                recommendedAction=row.Activity if row.Warning else "",
                                followUp=row.Next_lesson if row.Warning else "",
                                validScores=int(row.Valid_Scores), previous=float(row.Previous_Avg_Score),
                                current=float(row.Current_Avg_Score)))
                        records.append(dict(**group, year=str(year), studentsAssessed=cohort.Student_ID.nunique(),
                                            competencies=values.to_dict(), riskCounts=counts,
                                            predictedNextYearRisk=float(np.mean(risks)) if risks else None))
    if len(entries) != 576 or sum(e["warning"] for e in entries) != BUDGET:
        raise ValueError("Incomplete group coverage")
    return {"hierarchy": divisions, "entries": sorted(entries, key=lambda e: -e["riskScore"])}


def build_workspaces():
    raw = pd.read_parquet(PROCESSED / "synthetic_student_learning_outcomes.parquet")
    data = build_dashboard(raw)
    students = school_records(raw)
    summaries = {key: school_summary(rows) for key, rows in students.items()}
    workspaces = {}
    for division in data["hierarchy"]:
        districts = division["districts"]
        for district in districts:
            for block in district["blocks"]:
                for cluster in block["clusters"]:
                    for school in cluster["schools"]:
                        workspaces[("Teacher", school)] = dict(
                            location=f"{district['name']} / {block['name']} / {cluster['id']}",
                            clusterId=cluster["id"], students=students[school], hierarchy=[], entries=[])
        for role, name, areas in [
            ("Divisional Office", division["id"], districts),
            *(("Block Officer", district["id"], [district]) for district in districts),
        ]:
            clusters = [c for area in areas for b in area["blocks"] for c in b["clusters"]]
            ids = {c["id"] for c in clusters}
            workspaces[(role, name)] = dict(
                hierarchy=[dict(division, districts=areas)],
                entries=[e for e in data["entries"] if e["clusterId"] in ids],
                schools={key: summaries[key] for c in clusters for key in c["schools"]})
    return workspaces


@asynccontextmanager
async def lifespan(app):
    app.state.workspaces = build_workspaces()
    yield


app = FastAPI(lifespan=lifespan)
app.include_router(forecast_router)


@app.get("/healthz")
def health():
    if len(app.state.workspaces) != 29 or not (dist / "index.html").is_file():
        raise HTTPException(503, "Dashboard not ready")
    return {"status": "ok"}


@app.get("/api/dashboard")
def dashboard(role: str = "Divisional Office", assignment: str = ""):
    # Local synthetic demo. Switching workspaces is not authentication.
    workspaces = app.state.workspaces
    choices = sorted(key for kind, key in workspaces if kind == role)
    if not choices or (assignment and assignment not in choices):
        raise HTTPException(404, "Unknown workspace")
    key = assignment or choices[0]
    return dict(role=role, assignment=key, choices=choices, **workspaces[(role, key)])


dist = ROOT / "frontend" / "dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True), name="dashboard")
