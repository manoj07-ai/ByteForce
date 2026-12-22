"""Build same-grade group inputs and keep next year's answers in separate files."""

import numpy as np
import pandas as pd

GROUP = ["Cluster", "Grade", "Gender", "Competency"]
KEY = ["Academic_Year"] + GROUP
SPLITS = {"train": [2021, 2022], "validation": [2023], "test": [2024]}


def summarize(data):
    if data.duplicated(KEY + ["Student_ID"]).any():
        raise ValueError("Repeated student in a group")

    # A missing score must stay missing when we count scores below 55.
    scores = data["Score_Pct"]
    data = data.assign(low=np.where(scores.isna(), np.nan, scores < 55))
    annual = data.groupby(KEY).agg(
        Current_Avg_Score=("Score_Pct", "mean"),
        Score_Std=("Score_Pct", "std"),
        Student_Count=("Student_ID", "nunique"),
        Valid_Scores=("Score_Pct", "count"),
        Below_55_Percentage=("low", "mean"),
        Average_Attendance=("Attendance_Pct", "mean"),
        Average_PTR=("PTR", "mean"),
    ).reset_index()
    annual["Below_55_Percentage"] *= 100
    return annual[annual["Valid_Scores"] >= 10].copy()


def make_features(data):
    history = data[data["Academic_Year"].between(2020, 2024)]
    annual = summarize(history)
    previous = annual[KEY + ["Current_Avg_Score"]].copy()
    previous["Academic_Year"] += 1
    previous = previous.rename(columns={"Current_Avg_Score": "Previous_Avg_Score"})

    features = annual.merge(previous, on=KEY, validate="one_to_one")
    features["Score_Change"] = features["Current_Avg_Score"] - features["Previous_Avg_Score"]
    return features


def make_targets(data):
    outcomes = data[data["Academic_Year"].between(2022, 2025)]
    annual = outcomes.groupby(KEY)["Score_Pct"].agg(["count", "mean"]).reset_index()
    answers = annual[annual["count"] >= 10].copy()
    answers["Target"] = (answers["mean"] < 55).astype(int)
    answers["Outcome_Year"] = answers["Academic_Year"]
    answers["Academic_Year"] -= 1
    return answers[KEY + ["Outcome_Year", "Target"]]


def save_splits(features, answers, folder):
    for name, years in SPLITS.items():
        rows = features[features["Academic_Year"].isin(years)]
        labels = rows[KEY].merge(answers, how="left", on=KEY, validate="one_to_one")
        if labels["Target"].isna().any():
            raise ValueError("Missing next-year answers. Check group coverage.")
        rows.to_csv(f"{folder}/{name}_features.csv", index=False)
        labels.to_csv(f"{folder}/{name}_targets.csv", index=False)
        print(name, len(rows), "groups with a next-year answer")


if __name__ == "__main__":
    from configs.settings import PROCESSED, RAW

    data = pd.read_csv(RAW / "synthetic_student_learning_outcomes.csv")
    save_splits(make_features(data), make_targets(data), PROCESSED)
