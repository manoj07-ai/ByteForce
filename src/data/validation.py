"""Read-only checks for the supplied synthetic dataset and same-grade forecasts."""

import pandas as pd

YEAR = "Academic_Year"
ID = "Student_ID"
SY = [ID, YEAR]
GROUP = ["Cluster", "Grade", "Gender", "Competency"]
SUBJECTS = {
    "Mathematics": ["Basic Fractions", "Decimals & Percentages", "Geometry Basics", "Word Problems"],
    "Language": ["Reading Comprehension", "Vocabulary", "Grammar & Syntax", "Written Expression"],
}
SUBJECT_OF = {c: s for s, competencies in SUBJECTS.items() for c in competencies}
REQUIRED = [YEAR, ID, "Division", "District", "Block", "Cluster", "School_ID",
            "Grade", "Gender", "Subject", "Competency", "PTR"]
OPTIONAL = ["Score_Pct", "Attendance_Pct", "Status"]


def validate(df):
    """Return violation counts. Null scores and attendance are profiled separately."""
    missing = set(REQUIRED + OPTIONAL) - set(df)
    if missing:
        raise ValueError(f"Missing columns: {sorted(missing)}")
    issues = {
        "empty dataset": int(df.empty),
        "required nulls": df[REQUIRED].isna().sum().sum(),
        "duplicate rows": df.duplicated().sum(),
        "duplicate keys": df.duplicated(SY + ["Competency"]).sum(),
        "invalid year": (~df[YEAR].isin(range(2020, 2026))).sum(),
        "invalid grade": (~df.Grade.isin([4, 5, 6])).sum(),
        "invalid gender": (~df.Gender.isin(["Female", "Male"])).sum(),
        "invalid subject mapping": df.Competency.map(SUBJECT_OF).ne(df.Subject).sum(),
        "incomplete competency sets": df.groupby(SY).Competency.nunique().ne(8).sum(),
    }
    for key, field in [
        ([ID], "Gender"), ([ID], "School_ID"), (SY, "Grade"), (SY, "Attendance_Pct"),
        (["School_ID", YEAR], "PTR"), (["School_ID"], "Cluster"), (["Cluster"], "Block"),
        (["Block"], "District"), (["District"], "Division"),
    ]:
        counts = df.groupby(key)[field].nunique(dropna=False)
        issues[f"{'+'.join(key)} -> {field}"] = counts.ne(1).sum()

    # Every grade below 6 must reappear one year later unless observation ends.
    history = df[SY + ["Grade"]].drop_duplicates().sort_values(SY)
    gaps = history.groupby(ID)[[YEAR, "Grade"]].diff()
    issues["progression"] = (gaps[YEAR].notna() & (
        gaps[YEAR].ne(1) | gaps.Grade.ne(1))).sum()
    first = history.drop_duplicates(ID)
    last = history.drop_duplicates(ID, keep="last")
    issues["late entry above grade 4"] = ((first[YEAR] > 2020) & (first.Grade != 4)).sum()
    issues["early exit before grade 6"] = ((last[YEAR] < 2025) & (last.Grade != 6)).sum()

    for field in ["Score_Pct", "Attendance_Pct"]:
        numeric = pd.to_numeric(df[field], errors="coerce")
        issues[field] = (df[field].notna() & ~numeric.between(0, 100)).sum()
    scores = pd.to_numeric(df.Score_Pct, errors="coerce")
    expected = pd.cut(scores, [-float("inf"), 40, 55, float("inf")],
                      labels=["High Risk", "Below Avg", "Pass"], right=False)
    issues["status mismatch"] = (
        expected.astype("string").fillna("").ne(df.Status.astype("string").fillna(""))
    ).sum()
    return pd.Series(issues, name="violations", dtype="int64")


def group_coverage(df):
    """Use after key validation. Each assessment represents one distinct student here."""
    valid = df.Score_Pct.where(df.Score_Pct.between(0, 100))
    return df.assign(valid=valid).groupby([YEAR, *GROUP]).agg(
        students=(ID, "nunique"), valid_scores=("valid", "count"), mean=("valid", "mean")
    )


def transitions(groups, minimum=10):
    """Count matching keys and observed outcomes, never imputing an absent mean."""
    years = groups.index.get_level_values(YEAR)
    rows = []
    for year in range(years.min(), years.max()):
        current = groups[years == year].droplevel(YEAR)
        future = groups[years == year + 1].droplevel(YEAR)
        pairs = current.join(future, how="inner", rsuffix="_next", validate="1:1")
        eligible = pairs.valid_scores.ge(minimum) & pairs.valid_scores_next.ge(minimum)
        outcomes = pairs.loc[eligible, "mean_next"].dropna()
        rows.append((year, len(current), len(future), len(pairs), len(outcomes),
                     outcomes.lt(55).sum(), outcomes.lt(55).mean() * 100))
    return pd.DataFrame(rows, columns=["origin", "current", "future", "matched",
                                       "eligible", "below_55", "percent"]).set_index("origin")
