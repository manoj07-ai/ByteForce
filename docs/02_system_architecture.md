# How the project works

## The short demo

1. Read the original CSV. A CSV is a table saved as text.
2. Use pandas to put similar rows together and find averages.
3. Use NumPy to find the share of scores below 55%.
4. Use Matplotlib to draw charts.

## The full checks

Run `python -m scripts.build_reports` from the project folder after installing the full project.

- `src/data/preprocessing.py` checks that the file has not changed. It saves a clean copy.
- `src/data/validation.py` checks student IDs, grades, schools and scores.
- `src/data/exploration.py` compares results from 2020 to 2024.
- `scripts/build_reports.py` saves the charts and tables.

## Later

We plan to compare a simple guess with other ways to predict next year's results. Our first guess will be that next year's average stays the same. We will keep 2025 for the final test. Teachers will decide what help to offer.
