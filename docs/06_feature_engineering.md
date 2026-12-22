# How we prepare the data for prediction

Open [Notebook 3](../03_feature_engineering.ipynb) and run the cells in order. You can also use `python -m src.features.group_features` from the project folder. Both read the original synthetic CSV and save the same six files in `data/processed`.

## What does one row mean?

One row describes a cluster, grade, gender and skill in a year. Academic_Year tells us when we would make the prediction. We assume the year's scores and attendance are ready then. Each year we look at the same grade. The students change.

## What do we know at that time?

| Column | Meaning |
|---|---|
| Current_Avg_Score | Average of the scores we have for this year |
| Previous_Avg_Score | Same group's average exactly one year earlier |
| Score_Change | This year's average minus last year's, in percentage points |
| Average_Attendance | Average attendance for students with attendance records |
| Average_PTR | Average pupils per teacher across the students' schools, counting each student once |
| Student_Count | Number of students in the group |
| Valid_Scores | Number with a score, so we can see how much information we have |
| Below_55_Percentage | Scores below 55 divided by valid scores, times 100 |
| Score_Std | Sample standard deviation, which shows how spread out the scores are |

We keep missing scores and attendance blank. A group needs ten scores in each year we use. We match exact years so we never skip a gap. We leave out student IDs, individual status labels and the town names chosen for the demo.

## What do we find out later?

Target is 1 if the next year's average is below 55% and 0 if it is 55% or higher. We compare before rounding. This is an experimental rule. If we lack ten scores for the answer, the export stops so we can check that group.

For Grade 5 girls in Cluster 03, the Basic Fractions average rose from 60.87% in 2021 to 76.98% in 2022. The change was 16.12 points using the original numbers. The 2023 average was 76.50%, so the answer for the 2022 row was 0. We did not use the 2023 result to calculate the 2022 inputs.

## Which files should we use?

| Files | Input years | Answer years | Rows per file |
|---|---|---|---:|
| train_features.csv and train_targets.csv | 2021, 2022 | 2022, 2023 | 1,152 |
| validation_features.csv and validation_targets.csv | 2023 | 2024 | 576 |
| test_features.csv and test_targets.csv | 2024 | 2025 | 576 |

2020 supplies the first previous average. Match the files by year, cluster, grade, gender and skill. Keep Outcome_Year and Target out of the inputs. Save the test answers for final scoring. No model has been trained.

## How did we check the work?

We changed later scores in a test copy. Earlier inputs stayed the same. We checked missing scores, the 55% boundary, year gaps and the number of groups. Both ways of running the work gave identical files.

The groups have only 10 to 12 scores each. A few scores can change the average. The data are made up, so we cannot use these results to judge real schools.
