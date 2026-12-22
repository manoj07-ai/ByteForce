# Our first prediction rule

Open [Notebook 4](../notebooks/04_baseline.ipynb) after running Notebook 3.

Our first guess is that next year's group average will stay the same. We use the 2023 average to issue a warning for 2024 if the score is below 55%. Exactly 55% gets no warning. The cutoff is a choice for our synthetic example.

We call this a baseline because it gives us a starting point. It needs no training. It cannot spot a sudden drop in a group that was doing well.

The notebook makes the predictions first. It then reads the 2024 answers and matches the same cluster, grade, gender and skill. It checks that each of the 576 predictions has exactly one answer.

## How logistic regression learns

Open [Notebook 5](../notebooks/05_logistic_regression.ipynb). Run it from the project folder or the notebooks folder. Run `python -m src.models.logistic` from the project folder to save the model and results.

We used 1,152 examples from 2021 and 2022. Each example includes the answer from one year later. The model learns how strongly to count each input. It combines the numbers to estimate the chance that the next class will average below 55%.

We used both yearly averages, the spread of scores, the share below 55%, the number of recorded scores, average attendance and pupils per teacher. Every group had 12 students. We left that constant count out. The change in score is already covered by the two averages.

We used training averages and standard deviations to put inputs on similar scales. We saved those values with the weights in `artifacts/models/logistic.npz`. The NumPy code uses Newton's method to minimize total logistic loss with an L2 penalty of 1 on the weights. The intercept has no penalty. We did not adjust the model using validation answers.

We ranked 2023 groups by estimated risk and chose the same number as the baseline. Ties follow the group key order. We also tried sending warnings for risk estimates of 50% or more. See [results](08_model_evaluation.md).

## XGBoost

Open [Notebook 6](../notebooks/06_xgboost.ipynb) or run `python -m src.models.boosted`. XGBoost asks short sets of questions called decision trees. Each new tree adjusts earlier guesses to reduce mistakes. Both trained methods use the same seven inputs and training years. XGBoost uses their original units.

We chose 100 trees with at most three levels of questions, a learning rate of 0.05 and a minimum child weight of 5 before checking the results. We used the project seed and one CPU thread. We did not search for better settings on 2024 answers. The model is saved as `artifacts/models/xgboost.ubj`.

## Final check

We kept the saved logistic regression weights, input scaling and 95-warning limit unchanged. See the [2025 test results](08_model_evaluation.md#2025-final-test).
