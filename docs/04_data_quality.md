# Phase 1 | Synthetic data quality

## Objective

Verify the supplied file against its documented structure, quantify missing evidence and identify constraints on next-year group analysis.

## Input

The original 15-column backup is `data/raw/original/synthetic_student_learning_outcomes.csv` (5,450,038 bytes). SHA-256 matched the Downloads original before final reporting and remained unchanged through notebook execution.

```text
1fec10adfd8f9c1a2d4fcdc8d7f4d5f0e71a2fb0f10e80e16a7f99acb7b58025
```

The active file at `data/raw/synthetic_student_learning_outcomes.csv` now includes Attendance_Missing and six location fields. All 15 original columns are unchanged. The pipeline accepts either verified file and checks the location fields against the lookup table.

Current SHA-256 fingerprint

```text
b4826115574807cd2abe50c1df28966a011cf073c6277f583fd0a6f5091db611
```

## What did we check?

We looked for repeated scores, missing details and numbers outside the allowed range. We checked that each school belongs to one cluster and that each student moves up one grade each year. The [tests](../tests/test_data_validation.py) also check that we can spot mistakes in a copy of the data.

## Output

| Missing field | Rows | Share of 41,472 | Interpretation |
|---|---:|---:|---|
| Score_Pct | 207 | 0.50% | No observed result |
| Status | 207 | 0.50% | Exactly the same rows as missing scores |
| Attendance_Pct | 416 | 1.00% | 52 of 5,184 student-years, eight rows each |
| All remaining columns | 0 | 0% | Complete |

622 distinct rows have at least one missing value. One assessment lacks both attendance and score. Status adds no independent missing rows.

## How did we handle blanks?

We kept every row. A missing score is not a zero. If attendance is missing, we still use the score. We count attendance once per student each year. We count pupils per teacher once per school each year.

## Validation

| Check | Result |
|---|---|
| Exact duplicates and repeated student-year-competency keys | 0 each |
| Required nulls, invalid years, grades or gender categories | 0 |
| IDs associated with multiple schools or genders | 0 |
| Multiple grades or inconsistent attendance within a student-year | 0 |
| Calendar gaps, grade jumps or repeats | 0 |
| Entry above grade 4 after 2020 or exit below grade 6 before 2025 | 0 |
| Schools with multiple clusters, clusters with multiple blocks, blocks with multiple districts, districts with multiple divisions | 0 each |
| School-years with conflicting PTR | 0 |
| Observed scores or attendance outside 0–100 | 0 |
| Unknown or incorrectly assigned competencies, incomplete sets | 0 |
| Status conflicts with missingness or score bands below 40, 40 to below 55, and 55 or above | 0 |

## Limits

We can check that the same ID has consistent details. We cannot verify a person’s identity from this file alone.

## Findings

3,254 group-years have 12 valid scores, 197 have 11 and five have 10. These sum to 3,456 group-years and 41,265 valid results. No group falls below ten. With ten observations, changing one score by ten points moves the mean by one point. Investigate sensitivity near 55% before setting any operational rule.

## How do we save a clean copy?

The full report checks the file fingerprint above. It stops if the file has changed.

- Remove extra spaces around names so the same name matches every time. Keep IDs as text.
- Keep years, grades and pupils per teacher as whole numbers. Keep decimals for scores and attendance.
- Keep missing values blank. Attendance_Missing is true when attendance is blank.
- Stop if the score and its label disagree. Do not guess a replacement.
- Save a separate Parquet file. Read it back and compare every value and column type before replacing the old copy.

The short demo reads the CSV directly. It does not need the Parquet file.
