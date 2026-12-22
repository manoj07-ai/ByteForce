# Phase 1 | Synthetic data quality

## Objective

Verify the supplied file against its documented structure, quantify missing evidence and identify constraints on next-year group analysis.

## Input

`data/raw/synthetic_student_learning_outcomes.csv` (5,450,038 bytes). SHA-256 matched the Downloads original before final reporting and remained unchanged through notebook execution.

```text
1fec10adfd8f9c1a2d4fcdc8d7f4d5f0e71a2fb0f10e80e16a7f99acb7b58025
```

## Methodology

[Validation code](../src/data/validation.py) counts duplicate occurrences after the first, inconsistent mappings by source key and out-of-domain values by row. Compare each competency with the dictionary in the supplied generator, independent of observed pair frequencies. Collapse repeated assessments to distinct student-year grades to test progression. The [tests](../tests/test_data_validation.py) also introduce faults on in-memory copies and exercise the strict threshold, minimum count and calendar gaps.

## Output

| Missing field | Rows | Share of 41,472 | Interpretation |
|---|---:|---:|---|
| Score_Pct | 207 | 0.50% | No observed result |
| Status | 207 | 0.50% | Exactly the same rows as missing scores |
| Attendance_Pct | 416 | 1.00% | 52 of 5,184 student-years, eight rows each |
| All remaining columns | 0 | 0% | Complete |

622 distinct rows have at least one missing value. One assessment lacks both attendance and score. Status adds no independent missing rows.

## Technical decisions

Preserve all rows. Exclude unavailable scores only from score denominators. Do not impute outcomes or discard scores because attendance is absent. Count attendance once per student-year and PTR once per school-year in later summaries to avoid weighting by repeated competency rows. The minimum of ten is a provisional coverage convention, without a statistical reliability guarantee.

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

## Limitations

ID checks establish internal consistency only. A perfectly consistent relabeling is undetectable without an external roster. Random omission is described by the generator and cannot be proven from the observed missing counts alone. Synthetic regularity cannot establish real-world validity.

## Findings

3,254 group-years have 12 valid scores, 197 have 11 and five have 10. These sum to 3,456 group-years and 41,265 valid results. No group falls below ten. With ten observations, changing one score by ten points moves the mean by one point. Investigate sensitivity near 55% before setting any operational rule.
