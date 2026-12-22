"""Shared defaults. Importing this module never creates or modifies data."""

import logging
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
RAW = DATA / "raw"
INTERIM = DATA / "interim"
PROCESSED = DATA / "processed"
PREDICTIONS = DATA / "predictions"
ARTIFACTS = ROOT / "artifacts"
MODELS = ARTIFACTS / "models"
FIGURES = ARTIFACTS / "figures"
METRICS = ARTIFACTS / "metrics"
DIRECTORIES = (
    RAW, INTERIM, PROCESSED, PREDICTIONS, MODELS, FIGURES, METRICS,
    *(ROOT / name for name in (
        "configs", "notebooks", "backend", "dashboard", "tests", "docs", "scripts",
        "src/data", "src/features", "src/models", "src/evaluation",
        "src/explainability", "src/recommendations",
    )),
)

SEED = int(os.getenv("BYTEFORCE_SEED", "42"))
LOG_LEVEL = os.getenv("BYTEFORCE_LOG_LEVEL", "INFO").upper()


def configure_logging() -> None:
    logging.basicConfig(
        level=LOG_LEVEL, format="%(asctime)s %(levelname)s %(name)s %(message)s"
    )
