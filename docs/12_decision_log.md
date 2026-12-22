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

## Validation

Revisit assumptions after inspection and before modeling.

## Limitations

Pending dataset inspection.

## Findings

Pending dataset inspection.
