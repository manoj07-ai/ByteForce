# What is in the file?

Each row gives one student's result for one skill in one year. All students and schools are made up. We used the supplied CSV and kept the [original description](SYNTHETIC_DATASET_README.md) and [code that made it](../scripts/generate_synthetic_learning_outcomes.py).

The [first notebook](../notebooks/01_data_understanding.ipynb) shows a few rows and counts the students. The [report script](../scripts/build_reports.py) saves all the group counts. A student can appear in more than one grade over time.

## Output

The original file had 41,472 rows and 15 columns. The current CSV keeps all rows and adds seven columns for attendance gaps and demo locations. It covers 2,304 students. Each student has eight results per year. There are 24 schools, 12 clusters, six blocks, three districts and two divisions.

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

## How do we compare years?

A cluster is a set of schools. We match the same cluster, grade, gender and skill from one year to the next. We compare Grade 4 with the next Grade 4 class. Following the same students into Grade 5 would answer a different question.

12 clusters × 3 grades × 2 gender categories × 8 skills gives 576 groups. Each has at least ten scores every year. We leave out blanks when we find the average. We check whether next year's average falls below 55% before we round it. Exactly 55% does not count. This is a made-up rule for the demo.

The full file check counted all years. The second notebook keeps 2025 out of the charts and comparisons. The table shows our plan for later tests. We have not trained a model.

| Origin → outcome | Intended role | Matched / possible | Next means below 55% | Rate |
|---|---|---:|---:|---:|
| 2020 → 2021 | Coverage only | 576 / 576 | 145 | 25.17% |
| 2021 → 2022 | Training | 576 / 576 | 135 | 23.44% |
| 2022 → 2023 | Training | 576 / 576 | 95 | 16.49% |
| 2023 → 2024 | Validation | 576 / 576 | 135 | 23.44% |
| 2024 → 2025 | Testing | 576 / 576 | 152 | 26.39% |

## What should we be careful about?

The groups are small. Several groups share the same students or schools. We have only six years of made-up results.

## What did we learn?

800 of 3,456 yearly group averages fell below 55%. We can compare all 576 groups across years. We do not yet know how well we can predict next year's scores.
