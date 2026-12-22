# How good was our first rule?

We checked 576 group predictions against the 2024 results. This was a practice check using synthetic data. The final test is described below.

| 2024 result | Warning | No warning |
|---|---:|---:|
| Below 55% | 60 | 75 |
| 55% or higher | 35 | 406 |

- **Precision** was 60 out of 95 warnings, or 63.2%.
- **Recall** was 60 out of 135 groups below the cutoff, or 44.4%.
- **Accuracy** was 466 out of 576 decisions, or 80.9%.

Giving no warnings at all would still get 441 decisions right (76.6%). That is why we also count misses and false alarms. The rule missed 75 groups, more than it caught.

## How did the trained model do?

| Method | Warnings | Correct warnings | Missed | False alarms | Precision | Recall | Accuracy |
|---|---:|---:|---:|---:|---:|---:|---:|
| Baseline | 95 | 60 | 75 | 35 | 63.2% | 44.4% | 80.9% |
| Logistic regression, top 95 | 95 | 64 | 71 | 31 | 67.4% | 47.4% | 82.3% |
| Logistic regression, risk at least 50% | 43 | 36 | 99 | 7 | 83.7% | 26.7% | 81.6% |

At 95 warnings, both lists caught 50 of the same groups. The trained model caught 14 more and lost 10 that the baseline caught. That is four extra correct warnings overall.

The 50% rule refers to the estimated chance of a low score. The definition of a low score stays below 55%. We have not checked whether the risk estimates match real-world rates.

We saved group results in `data/predictions/validation_logistic.csv` and totals in `artifacts/metrics/model_comparison.csv`. This comparison covers one synthetic year. It does not establish that the method will do better in future years.

## Comparing all three methods

Each method flagged 95 of the same 576 groups using 2023 inputs. Of the 135 groups below 55% in 2024, the simple rule found 60, logistic regression found 64 and XGBoost found 59.

XGBoost gave 36 false alarms and missed 76 groups. Its precision was 62.11%, recall was 43.70% and accuracy was 80.56%. Logistic regression led by five correct warnings over XGBoost. It still missed 71 groups. We have only one year of comparison, so the difference could change in another year.

See `artifacts/metrics/three_model_comparison.csv` and `data/predictions/validation_three_models.csv`. The slider ranks groups by lowest current score or highest estimated risk. Ties follow the group key order. The 2025 test answers were left out.

## 2025 final test

We used the saved logistic regression model without retraining. We ranked all 576 groups using information available in 2024. We selected the 95 highest risk estimates before opening the 2025 answers. We checked the answers against the original scores. The project had previously counted the 2025 groups during the data audit. We did not use 2025 outcomes to fit or pick a model.

| Actual 2025 average | Warning | No warning |
|---|---:|---:|
| Below 55% | 70 | 82 |
| 55% or more | 25 | 399 |

70 of 95 warnings were right (73.68% precision). The model found 70 of 152 groups below 55% (46.05% recall). Across both rows, 469 of 576 decisions were correct (81.42% accuracy).

The list could only hold 95 groups. Even with no false alarms it would miss 57. The 25 false alarms brought the number missed to 82. A teacher should still check how other groups are doing. These are synthetic results. Any changes based on this test would need fresh data for an independent check.
