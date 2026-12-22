# Why we made these choices

## Setting up

We use Python 3.11 in a separate folder so other projects can keep their own tools. We keep the original data out of Git and save our work in separate files.

## Checking the data

We switched from Eedi to a smaller set of made-up school results. We can check six years quickly. We compare the same grade each year because the students move up. We use ten scores as the smallest group size because that is the smallest count in this file.

## Comparing scores

We leave blanks alone. We use 55% as an example and check the average before rounding. We look at 2020 to 2024 and keep 2025 for the final test. The first file check covered all six years.

We call a group consistently low if its average stayed below 55% every year. We count attendance once per student per year and class staffing once per school per year to avoid counting the same number eight times.

## Giving a short demo

Both notebooks read the CSV using pandas. NumPy helps count low scores. Matplotlib draws the charts. The full checks and file exports run separately so the demo is easy to follow.

See [the data checks](04_data_quality.md) and [the results](05_exploratory_analysis.md).

## Preparing the inputs

We match the same group exactly one year apart. That keeps an older result from filling a gap. We count available scores separately from students because some scores are blank. We keep next year's answers in separate files to avoid using them by mistake. See [the worked example](06_feature_engineering.md).

## First prediction rule

We start with last year's average because anyone can check the prediction by hand. We count missed groups and false alarms because accuracy alone can hide missed warnings. The first check uses 2024 outcomes only.

## Comparing warnings

We chose the same 95 warnings as the baseline so both methods ask teachers to do the same amount of work. We kept the model inputs and settings fixed before looking at validation results. We used NumPy for training to keep the demo dependencies simple. The 2025 answers remain outside this comparison.

## XGBoost

We kept the same seven clues, training years and 95-warning limit so the comparison with logistic regression would be fair. Logistic regression caught the most groups on 2024 results. We chose logistic regression for the final check because it caught the most groups at 95 warnings.

## 2025 final test

We kept the same 95 places for review and the same saved model so we could compare performance across years. The 2025 answers have now been used for evaluation. Keep future changes separate from this result.

## Explain the saved predictions

We used exact SHAP on probabilities so teachers can read changes in percentage points. Seven inputs make it practical to check every combination. We chose the training averages as the starting point to avoid using future answers. We show the middle warning as a worked example and include every group in the report.

## Teacher review

We wrote skill-specific activities instead of assuming a warning tells us what caused a low score. Past class averages suggest what to check first. We exclude final outcomes from these decisions. A teacher must review each draft. Edits return an approved activity to pending. The offline report exports a separate copy so no decisions are sent automatically.
