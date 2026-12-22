# Why did this group get a warning?

Open the [interactive report](../ByteForce.html#why) or [Notebook 8](../notebooks/08_explain_warnings.ipynb). Choose a group to see how each clue changed the model's estimate.

## A worked example

We picked rank 48 because it sits in the middle of the 95 warnings. This group covers Grade 4 boys in Cluster 09 working on word problems. We used the same saved logistic regression model as the final test.

- The model starts at 9.33% when all seven inputs equal their training averages. This is a reference for the calculation, not the actual share of groups below 55%.
- The 2024 group average of 52.33% added 19.42 percentage points to the estimate.
- The 2023 group average of 52.50% added another 15.09 points.
- The other five clues together added about 1.54 points.
- The model estimated a 45.38% chance of the next class averaging below 55%. We chose the top 95 estimates, so rank 48 received a warning even though the estimate was below 50%.

A teacher could check recent work to see which parts of word problems students find difficult. The model cannot tell us what caused a learning gap.

## How we measured each clue

SHAP compares the selected group with the reference. It tries every combination of the seven inputs, using the reference value where an input is left out. It averages each clue's change across possible orders of adding clues. The changes add up to the difference in estimated probability, measured in percentage points.

We used the training means stored with the model. We used 2024 inputs and saved predictions, without reading the 2025 outcome labels. We checked that the reference plus all seven changes matched each of the 576 saved estimates before rounding.

## What mattered most?

Across all groups, the 2024 average moved the estimate by 7.80 points on average and the 2023 average by 5.65 points. These figures count changes in either direction as positive sizes. Some clues come from the same marks and overlap. A different reference can change the contributions. These are explanations of estimates from synthetic data, not evidence about real schools.

## Run again

Run `python -m src.explainability.group_shap` from the project folder with the full requirements installed. The group table is in `data/predictions/shap_2025.csv`. Columns ending in `_pp` show changes in percentage points. Risk uses a zero-to-one scale. The summary is in `artifacts/metrics/shap_2025.csv`.
