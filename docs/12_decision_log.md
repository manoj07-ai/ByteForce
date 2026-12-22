# Decision log

## Objective

Track decisions and why they were made.

## Input

Project brief and verified evidence.

## Methodology

Append rationale, impact and review triggers at each phase.

## Output

Decision history.

## Technical decisions

### Phase 0

- Use the ByteForce repository root to keep one project and one set of setup commands.
- Isolate Python 3.11 in a local virtual environment to avoid global package conflicts. Declare package ranges and check installed versions.
- Resolve paths relative to the configuration module so launch directories cannot redirect data access. Centralize logging and a default seed for repeatable experiments.
- Track directory markers only under data and artifacts to keep student information and generated outputs out of Git.
- Defer schema, target and split decisions until real data establish what can be measured. Defer services and database setup to avoid premature infrastructure.

### Phase 1

- Replace Eedi with the supplied synthetic snapshot for a bounded six-year experiment. Preserve the original CSV and data card. Keep the generator under scripts for provenance without executing it.
- Match groups at fixed grade because all 576 keys recur annually while individual students advance. Competency determines subject, so adding subject would be redundant.
- Use only valid scores for group means and require ten on both sides for this audit. This matches the documented simulation floor. Revisit sampling uncertainty before modeling.
- Compare unrounded future means strictly against the experimental 55% cutoff. Never use individual Status as the outcome or fill in missing future observations.
- Reserve 2020 as initial history. Plan training origins 2021 and 2022, validation 2023 and testing 2024, with outcomes one year later. Preserve time order and fit any future transformations only on training examples. Aggregate 2025 coverage has been inspected. Exclude that period from design and tuning.
- Retain executed outputs for this fictional snapshot only. Keep raw files, local category lists, group tables and PNGs ignored by Git. Reassess notebook sharing before any real data use.

## Validation

All structural counts were zero and all five transitions retained every group. See [quality checks](04_data_quality.md) and [coverage](03_data_understanding.md).

## Limitations

One-year holdouts cannot establish generalization across varied academic conditions. Results apply only to the simulation.

## Findings

Proceed to exploratory analysis of historical variation and group uncertainty. Prediction quality remains unknown.
