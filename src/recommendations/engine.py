"""Draft skill practice for teacher review using only information at prediction time."""
import pandas as pd

from configs.settings import PREDICTIONS
from src.features.group_features import KEY

# Each entry gives a classroom prompt and a separate check for the next lesson.
ACTIVITIES = {
    "Basic Fractions": (
        "Fold two equal paper strips into halves and quarters. Shade one half and two quarters. Line them up and ask what matches.",
        "Ask students to draw two different fractions equal to one half and explain their drawings."),
    "Decimals & Percentages": (
        "Shade 25 squares on a 100-square grid. Label the shaded area as 0.25 and 25%. Try another amount together.",
        "Give students a fresh grid. Ask them to shade 40% and write it as a decimal."),
    "Geometry Basics": (
        "Sort drawings of triangles, squares and other rectangles by their sides and corners. Turn the drawings and sort them again.",
        "Show a tilted square and a different rectangle. Ask what makes them both rectangles and what makes only one a square."),
    "Word Problems": (
        "Read a short story problem aloud. Circle the quantities, underline the question and draw a picture before choosing an operation.",
        "Give a new story problem. Ask students to draw it, choose an operation and explain why it fits."),
    "Reading Comprehension": (
        "Read a short paragraph together. Ask students to state its main idea and underline a sentence that supports it.",
        "Give a new paragraph. Ask for the main idea and one detail that supports it."),
    "Vocabulary": (
        "Choose two unfamiliar words from a class text. Look for clues in nearby sentences, then check the meanings together.",
        "Give a new sentence with one of the words. Ask students to explain it in their own words."),
    "Grammar & Syntax": (
        "Write three sentences with a missing or mismatched verb. Ask pairs to choose a verb that fits the subject and read each sentence aloud.",
        "Ask students to write one sentence about a single person and one about several people. Check each verb."),
    "Written Expression": (
        "Plan a short paragraph with a main idea and two details. Write a first draft together and revise one unclear sentence.",
        "Ask students to write about a new topic. Check for a clear main idea and two related details."),
}


def draft(row):
    if not row.Warning or row.Competency not in ACTIVITIES:
        return None
    if not (10 <= row.Valid_Scores <= 12 and 0 <= row.Current_Avg_Score <= 100
            and 0 <= row.Previous_Avg_Score <= 100):
        return None
    if row.Current_Avg_Score < 55 and row.Previous_Avg_Score < 55:
        pattern = "Both years below 55%"
        first = "Check two recent examples of classwork for a repeated mistake before choosing practice."
    elif row.Current_Avg_Score < 55:
        pattern = "Latest year below 55%"
        first = "Compare a recent task with an earlier one. Check whether the wording or difficulty changed."
    else:
        pattern = "Latest year at or above 55%"
        first = "Start with a short question. Skip extra practice if the class already understands the skill."
    activity, follow_up = ACTIVITIES[row.Competency]
    return dict(Pattern=pattern, First_check=first, Activity=activity,
                Next_lesson=follow_up, Review="Pending")


def build(rows):
    if rows.duplicated(KEY).any() or not rows.Academic_Year.eq(2024).all():
        raise ValueError("Expected one row per 2024 group")
    if not pd.api.types.is_bool_dtype(rows.Warning) or rows.Warning.isna().any():
        raise ValueError("Warnings must be true or false")
    plans = []
    fields = KEY + ["Risk", "Current_Avg_Score", "Previous_Avg_Score", "Valid_Scores"]
    for row in rows.itertuples(index=False):
        plan = draft(row)
        if plan:
            plans.append({**{k: getattr(row, k) for k in fields}, **plan})
    return pd.DataFrame(plans, columns=fields + ["Pattern", "First_check", "Activity",
                                                "Next_lesson", "Review"])


def run():
    rows = pd.read_csv(PREDICTIONS / "shap_2025.csv")
    plans = build(rows)
    plans.to_csv(PREDICTIONS / "teacher_review_2025.csv", index=False)
    return plans


if __name__ == "__main__":
    print(run().Pattern.value_counts())
