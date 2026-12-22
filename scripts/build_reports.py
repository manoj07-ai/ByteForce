"""Rebuild the full audit and charts outside the short classroom demos."""

import matplotlib.pyplot as plt
import pandas as pd

from configs.settings import FIGURES, METRICS
from src.data.exploration import analyze
from src.data.preprocessing import development, prepare
from src.data.validation import ID, YEAR, group_coverage, transitions


def save(name):
    plt.tight_layout()
    plt.savefig(FIGURES / f"{name}.png", dpi=150, bbox_inches="tight")
    plt.close()


def bars(values, title, unit, name):
    ax = values.plot.barh(figsize=(9, 4), color="#217477", title=title)
    ax.bar_label(ax.containers[0], fmt="%.0f", padding=4)
    ax.set_xlim(0, values.max() * 1.15)
    ax.set_xlabel(unit)
    save(name)


def audit(df):
    groups = group_coverage(df)
    pairs = transitions(groups)
    groups.to_csv(METRICS / "group_coverage.csv")
    pairs.to_csv(METRICS / "transitions.csv")
    categories = df.select_dtypes(include="string")
    values = [(key, v) for key in categories for v in sorted(df[key].dropna().unique())]
    pd.DataFrame(values, columns=["column", "value"]).to_csv(METRICS / "categories.csv", index=False)
    for key, name in [(YEAR, "01_year"), ("Grade", "02_grade")]:
        bars(df.groupby(key)[ID].nunique(), f"Synthetic students by {key}", "Students", name)
    for key, name in [("Subject", "03_subject"), ("Competency", "04_competency")]:
        bars(df.groupby(key).size(), f"Synthetic records by {key}", "Records", name)
    df.Score_Pct.hist(bins=range(0, 101, 5), color="#217477")
    plt.title("Synthetic scores (%)")
    save("05_scores")
    missing = df.isna().sum()
    bars(missing[missing > 0], "Missing values", "Rows", "06_missing")
    bars(groups.valid_scores.value_counts().sort_index(), "Scores per group", "Group-years", "07_group_sizes")
    bars(pairs.matched, "Groups found again next year", "Groups", "08_matching")


def charts(df, tables):
    fig, axes = plt.subplots(3, figsize=(10, 9), height_ratios=[3, 2, 8])
    for ax, key in zip(axes, ["Grade", "Subject", "Competency"]):
        df.boxplot(column="Score_Pct", by=key, vert=False, ax=ax)
        ax.set(title=key, xlabel="Score (%)", ylabel="")
        ax.axvline(55, ls="--", color="brown")
    fig.suptitle("Synthetic scores, 2020â€“2024")
    save("eda_distributions")

    for key in ["Grade", "Cluster"]:
        grid = tables[key + "_competency"]["mean"].unstack()
        fig, ax = plt.subplots(figsize=(11, 6))
        image = ax.imshow(grid, cmap="RdBu", aspect="auto", vmin=30, vmax=80)
        fig.colorbar(image, label="Average score (%)")
        ax.set_xticks(range(len(grid.columns)), grid.columns, rotation=30, ha="right")
        ax.set_yticks(range(len(grid)), grid.index)
        ax.set_title(f"Synthetic scores by {key.lower()}, 2020â€“2024")
        for i, row in enumerate(grid.values):
            for j, score in enumerate(row):
                ax.text(j, i, f"{score:.1f}", ha="center", va="center",
                        color="white" if abs(score - 55) > 15 else "black")
        save(f"eda_{key.lower()}_heatmap")

    for name, table in [("clusters", tables["Cluster_annual"]["mean"].unstack()),
                        ("trends", tables["skill_trends"])]:
        ax = table.T.plot(marker="o", figsize=(10, 5), xticks=table.columns)
        ax.set(title=f"Synthetic {name}, 2020â€“2024", ylabel="Average score (%)")
        ax.legend(bbox_to_anchor=(1, 1))
        save("eda_" + name)
    gaps = tables["gender_pairs"].reset_index()
    gaps.boxplot(column="gap_pp", by="Competency", vert=False, figsize=(10, 5))
    plt.suptitle("")
    plt.title("Female minus Male within matching groups, 2020â€“2024")
    plt.xlabel("Percentage points")
    save("eda_gender")


if __name__ == "__main__":
    path = prepare()
    full = pd.read_parquet(path)
    full.to_csv(path.with_name("synthetic_andhra_pradesh_demo.csv"), index=False)
    audit(full.drop(columns=["State", "AP_District", "Demo_Place", "Latitude",
                             "Longitude", "Location_Use"]))
    data = development(path)
    reports = analyze(data)
    for label, table in reports.items():
        table.to_csv(METRICS / f"eda_{label}.csv")
    charts(data, reports)
