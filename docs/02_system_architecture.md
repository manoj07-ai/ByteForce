# Proposed architecture

Only configuration, directory boundaries and environment checks exist in Phase 0. All data relationships and the feasibility of forecasting are pending dataset inspection.

1. **Inspect.** Read immutable originals from `data/raw`. Inventory files and validate schemas, grain, joins and timing before choosing a unit of analysis.
2. **Prepare.** Record quality issues and cleaning decisions in docs. Write derived copies to `data/interim`. Use notebooks for exploration and move repeatable operations into `src/data`.
3. **Define examples.** In `src/features`, build historical inputs using only evidence available at each cutoff. Construct labels separately from later observations. Save versioned examples in `data/processed`.
4. **Train.** Split chronologically. Ensure training outcomes are observable before validation begins and validation outcomes before testing. Fit preprocessing only on training records. Compare a historical-performance baseline, logistic regression and XGBoost in `src/models`.
5. **Evaluate.** Use validation data for selection and separate validation windows for calibration and threshold selection where feasible. Reserve the final test period for evaluation in `src/evaluation`. Store metrics, plots and trusted Joblib pipelines under `artifacts` with data version, cutoffs, seed and dependency versions.
6. **Explain and review.** At inference, apply the saved pipeline to eligible history. Store outputs in `data/predictions`. Use SHAP in `src/explainability` to describe model associations. Map evidence to proposed interventions in `src/recommendations`. Require teacher approval before action.
7. **Deliver later.** FastAPI would expose authorized results to Streamlit teacher and administrator views. Separate individual review from group reporting. Defer PostgreSQL until access, retention and storage needs are defined.

Revisit the design if timing, linkage or competency evidence is insufficient. Record revisions in the [decision log](12_decision_log.md).
