"""Descriptive comparisons for the synthetic development panel."""

import pandas as pd

from src.data.preprocessing import YEARS
from src.data.validation import GROUP, ID, SY, YEAR, group_coverage

GEO = ["Division", "District", "Block", "Cluster"]


def summarize(df, keys):
    g = df.groupby(keys)
    scores = g.Score_Pct
    result = g.agg(rows=(ID, "size"), students=(ID, "nunique"),
                   observed=("Score_Pct", "count"), mean=("Score_Pct", "mean"),
                   median=("Score_Pct", "median"), sd=("Score_Pct", "std"))
    for q in [10, 25, 75, 90]:
        result[f"p{q}"] = scores.quantile(q / 100)
    result["below55_pct"] = scores.apply(lambda s: 100 * s.dropna().lt(55).mean())
    return result


def analyze(df):
    if set(df[YEAR]) != set(YEARS):
        raise ValueError("Analysis restricted to 2020-2024")
    tables = {key: summarize(df, key) for key in [YEAR, "Grade", "Subject", "Competency"]}
    tables["overall"] = summarize(df.assign(period="2020-24"), "period")
    for key in ["Grade", "Cluster"]:
        tables[key + "_competency"] = summarize(df, [key, "Competency"])
    for key in GEO:
        annual = summarize(df, [key, YEAR])
        tables[key + "_annual"] = annual
        means = annual["mean"].unstack()
        tables[key] = summarize(df, key).assign(
            years_below_panel=means.lt(tables[YEAR]["mean"], axis=1).sum(axis=1),
            years_below55=means.lt(55).sum(axis=1))

    groups = group_coverage(df)
    tables["groups"] = groups
    eligible = groups[groups.valid_scores >= 10]
    paired = eligible[["mean", "valid_scores"]].unstack("Gender").dropna()
    paired.columns = ["_".join(c) for c in paired.columns]
    paired["gap_pp"] = paired.mean_Female - paired.mean_Male
    tables["gender_pairs"] = paired
    for key in [YEAR, "Competency"]:
        tables["gender_" + key] = paired.groupby(level=key).gap_pp.agg(
            ["size", "mean", "median", "std"])

    panel = eligible["mean"].unstack(YEAR).reindex(columns=YEARS).dropna()
    changes = panel.diff(axis=1).iloc[:, 1:]
    trends = panel.copy()
    trends["years_below55"] = panel.lt(55).sum(axis=1)
    trends["change_pp"] = panel[2024] - panel[2020]
    trends["improving"] = changes.gt(0).all(axis=1)
    trends["declining"] = changes.lt(0).all(axis=1)
    tables["trends"] = trends
    tables["matched_annual"] = pd.DataFrame({
        "groups": panel.count(), "mean": panel.mean(), "below55": panel.lt(55).sum(),
        "mean_change_pp": changes.mean(), "rising": changes.gt(0).sum(),
        "falling": changes.lt(0).sum()})
    tables["skill_trends"] = panel.groupby(level="Competency").mean()

    for name, keys, indicator in [("attendance", SY, "Attendance_Pct"),
                                  ("ptr", ["School_ID", YEAR], "PTR")]:
        units = df.groupby(keys).agg(indicator=(indicator, "first"),
                                      score=("Score_Pct", "mean"),
                                      observed=("Score_Pct", "count"))
        pairs = units.dropna()
        tables[name] = pd.DataFrame([dict(
            units=len(units), complete=len(pairs), missing=units.indicator.isna().sum(),
            mean=pairs.indicator.mean(), pearson_r=pairs.indicator.corr(pairs.score)
        )], index=[name])
    return tables
