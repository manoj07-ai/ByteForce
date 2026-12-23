# Student learning dashboard

## Predict 2026

Choose the Teacher role and open **Predict 2026**. Click **Predict 2026** to score the built-in data. The model compares 2025 with 2024 for the same cluster, grade, gender and skill. Students may change. The 95 highest estimated risks across all 576 groups get warnings before filters apply. The 55% score cutoff is experimental. No 2026 outcomes are available.

Select a group and then a student from the selected school. Suggestions use the student's recorded 2025 score for that skill. The 2026 forecast applies to the next same-grade group. No individual risk is predicted.

For custom inputs, upload the full synthetic project CSV or download **Sample CSV**. The server selects the assigned school and year automatically. Keep the 288 synthetic assessment keys for the selected school. The model still predicts at cluster level using saved records from the other school. Edit Score_Pct, Attendance_Pct or PTR, upload the UTF-8 file and click **Predict 2026**. The server uses only the uploaded 2025 rows and the saved 2024 history. Keep attendance consistent across skills for each student. Uploads are processed in memory. Reload to clear the session. Never upload real student information.

Adapted from [gvp-hackthon](https://github.com/saibalanaramsetti-cmd/gvp-hackthon/tree/44ce530). The original React layout now uses the project's FastAPI service.

From the project root, use the Python environment with requirements.txt installed and Node 22.12+ or 24. Run notebooks 02 through 09 if the processed data, trained model or reports are missing.

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\.venv\Scripts\python.exe -m uvicorn backend.app:app --host 127.0.0.1 --port 8010
```

Open http://127.0.0.1:8010/ locally. Restart the server after changing the data. Rebuild after changing the UI.

- All school results are synthetic. Place names are demo labels.
- Each group is a cluster, grade, gender and skill. Each group mean uses observed scores only. Summary averages give groups equal weight. All years counts a student once per year.
- The saved logistic model uses 2023 and 2024 information to estimate the chance that the same group's 2025 mean falls below 55%. This experimental cutoff is not an official standard. The children can change each year.
- The 95 highest risks receive warnings before filtering. The server checks the warning list, SHAP contributions and teacher suggestions against the saved results. The observed 2025 score only determines whether the prediction was correct.
- Click a SHAP explanation to see changes in percentage points. These describe the model, not causes. Small rounding differences are possible.
- Practice plans are suggestions. Review choices stay in this browser tab until refresh. Use the watchlist CSV export to keep filtered decisions. The grade chart compares observed years and cannot show an activity's effect.
## Switchable hackathon roles

Choose a role at the top right and an assignment at the top left. Switching reloads the workspace and clears unsaved reviews. These demo selectors have no sign-in. Anyone can choose any assignment. Use synthetic data only.

- Teacher opens one school. Search an ID or select any year, grade and gender. Expand a row to see available years, attendance and eight skills. Missing observations display a dash and never count as zero. All years shows the latest matching record per student.
- Block Officer opens a whole district. Divisional Office opens all districts in one division. Choose Schools & Regions to see schools, filter by mandal and open a school for grade averages. School averages weight each recorded assessment equally. The officer overview averages group means equally.
- Officers receive no individual records or access to the 2026 forecast. The model, SHAP and practice suggestions describe cluster groups only. No individual predictions are made.

## Mandal dropdown

Names follow the [Guntur](https://guntur.ap.gov.in/mandals/), [Krishna](https://krishna.ap.gov.in/about_district/administrative-setup/new_mandals/) and [Prakasam](https://prakasam.ap.gov.in/tehsil/) district lists. Each synthetic cluster has one demo mandal. The source places Guntur, Mangalagiri-Tadepalli, Machilipatnam and Ongole cover multiple mandals. For this demo they use Guntur East, Mangalagiri, Machilipatnam North and Ongole Urban respectively. These assignments do not locate real schools. The original six synthetic blocks remain in the source data.
