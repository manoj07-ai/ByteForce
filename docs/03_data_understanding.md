# Phase 1 | Understanding the synthetic assessment panel

## Objective

Can we observe the same cluster, grade, gender and competency one year later, with sufficient scores to calculate a group mean? Yes for this file. Whether history predicts those outcomes remains untested.

## Input

The supplied [data card](SYNTHETIC_DATASET_README.md) describes a fictional simulation with seed 42. The [generator](../scripts/generate_synthetic_learning_outcomes.py) documents the design. We inspected the supplied CSV directly without regenerating it. See [quality report](04_data_quality.md) for the checksum.

## Methodology

The [executed notebook](../notebooks/01_data_understanding.ipynb) profiles all rows with Pandas. It reports inferred types, sample rows, numeric summaries, categorical values and missingness. The complete category list is in local `artifacts/metrics/categories.csv`. Validate uniqueness before counting assessments as students within a group. Count distinct IDs separately in each reporting stratum.

## Output

41,472 rows × 15 columns represent 5,184 student-years and 2,304 unique students. The grain is one student × academic year × competency. Each student-year has eight assessments. There are 24 schools, 12 clusters, six blocks, three districts and two divisions.

| Reporting unit | Observed coverage |
|---|---|
| Each year, 2020–2025 | 864 students and 6,912 assessments |
| Each grade, 4–6 | 288 students per year and 1,728 distinct IDs across six years |
| Each cluster, 01–12 | 72 students per year and 192 distinct IDs overall |
| Each subject | 20,736 assessments for Language and the same for Mathematics |
| Each of eight competencies | 5,184 assessments |
| Each annual prediction group | 12 students, 10–12 observed scores |

Grade counts overlap because students progress. Each of 576 IDs appears for one year, another 576 appear for two years and 1,152 for three years. There are 576 advancing IDs per transition and zero returning at the same grade.

| Measure | Valid observations | Mean | Standard deviation | Min | Q1 | Median | Q3 | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Assessment score (%) | 41,265 | 60.91 | 14.87 | 5.4 | 50.8 | 60.9 | 71.0 | 100 |
| Attendance (%) per student-year | 5,132 | 85.88 | 7.03 | 60.9 | 81.1 | 86.0 | 91.0 | 100 |

## Technical decisions

Compute each annual mean from available valid scores only. Match the four group fields exactly across consecutive years. Count an event if the unrounded next-year mean is strictly below 55%. Exactly 55% is outside the event. **55% is an experimental synthetic threshold, not an official educational proficiency standard.** Individual Status describes a current assessment and cannot serve as the future outcome.

For example, grade 4 in 2023 maps to grade 4 in 2024. Following the same children into grade 5 would answer a separate cohort question. No individual forecast follows from this analysis.

## Validation

12 clusters × 3 grades × 2 gender categories × 8 competencies = 576 keys per year. All recur in every year. The audit requires ten valid scores in both years, the documented minimum for this simulation. All 2,880 adjacent pairs qualify. The first transition lacks a prior year for a two-observation trend.

| Origin → outcome | Intended role | Matched / possible | Next means below 55% | Rate |
|---|---|---:|---:|---:|
| 2020 → 2021 | Coverage only | 576 / 576 | 145 | 25.17% |
| 2021 → 2022 | Training | 576 / 576 | 135 | 23.44% |
| 2022 → 2023 | Training | 576 / 576 | 95 | 16.49% |
| 2023 → 2024 | Validation | 576 / 576 | 135 | 23.44% |
| 2024 → 2025 | Testing | 576 / 576 | 152 | 26.39% |

## Limitations

Only two training origins and one validation and test origin remain. Competencies share students and groups share clusters. Pair counts overstate independent evidence. Balanced enrollment, binary simulated gender categories and random omissions reflect design assumptions. Forecasts require each origin year's measurements to be finalized before use.

## Findings

800 of 3,456 annual means (23.15% rounded) fall below the cutoff, including 2020. The proposed split supports 1,152 training, 576 validation and 576 testing pairs. These are coverage counts only. The notebook exports group counts and means to `artifacts/metrics/group_coverage.csv`, transition summaries to `artifacts/metrics/transitions.csv` and eight charts to `artifacts/figures/`. No feature matrix or model was created.
