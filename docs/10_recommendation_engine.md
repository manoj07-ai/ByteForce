# From a warning to a lesson

Open [Teacher review](../ByteForce.html#review) and choose a warning. Example 48 covers Grade 4 boys working on word problems in Cluster 09. The teacher can check recent work, edit an activity, approve it, skip it or leave it pending. The page never sends work to students.

## What we used

We used the list of 95 groups flagged by the saved model. The skill selects a practice idea. Scores from 2023 and 2024 guide what to check first. Each year covers a different class at the same grade. Gender, location and the 2025 results do not choose the activity. SHAP explains the warning separately.

| Past scores | Groups | First step |
|---|---:|---|
| Both averages below 55% | 54 | Look for a repeated mistake in two recent examples. |
| Only 2024 below 55% | 27 | Check whether the task changed. |
| 2024 at least 55% | 14 | Ask a quick question before choosing extra practice. |

The 55% cutoff is a demo choice. A warning is not proof of a learning gap. The rules skip groups without a warning, known skill, valid averages or 10 to 12 recorded scores. We check for duplicate groups. All 95 flagged groups in this snapshot met the checks. All drafts start pending.

## What the teacher sees

For Word Problems, try drawing the story before choosing an operation. In the next lesson, give a new problem and ask why the operation fits. The [activity list](../src/recommendations/engine.py) has one example and one follow-up for each of the eight skills. Adapt the difficulty to the class.

These ideas have not been tested. Check students' work even when there is no warning. We know the model missed some groups.

## Save the review

Click **Download review CSV** before closing or refreshing. The file includes the edited activities and teacher decisions. The offline page does not store or reload decisions. Do not enter student names or private information.

[Notebook 9](../notebooks/09_teacher_recommendations.ipynb) or `python -m src.recommendations.engine` rebuilds the pending draft CSV from the SHAP file. Save reviewed copies separately. The HTML contains the current 95 drafts as a standalone snapshot.
