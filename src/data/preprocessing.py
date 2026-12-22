"""Validate the immutable synthetic snapshot and expose development years only."""

from hashlib import sha256
from io import BytesIO

import pandas as pd

from configs.settings import PROCESSED, RAW, ROOT
from src.data.validation import ID, YEAR, validate

SOURCE = RAW / "synthetic_student_learning_outcomes.csv"
OUTPUT = PROCESSED / "synthetic_student_learning_outcomes.parquet"
DIGEST = "b4826115574807cd2abe50c1df28966a011cf073c6277f583fd0a6f5091db611"
ORIGINAL_DIGEST = "1fec10adfd8f9c1a2d4fcdc8d7f4d5f0e71a2fb0f10e80e16a7f99acb7b58025"
YEARS = list(range(2020, 2025))


def clean(frame):
    df = frame.copy()
    for name in [ID, "School_ID", "Division", "District", "Block", "Cluster",
                 "Gender", "Subject", "Competency", "Status"]:
        df[name] = df[name].astype("string").str.strip().replace("", pd.NA)
    for name in [YEAR, "Grade", "PTR"]:
        df[name] = pd.to_numeric(df[name], errors="raise").astype("Int64")
    for name in ["Score_Pct", "Attendance_Pct"]:
        df[name] = pd.to_numeric(df[name], errors="raise").astype("float64")
    issues = validate(df)
    if issues.any():
        raise ValueError(issues[issues > 0].to_dict())
    df["Attendance_Missing"] = df.Attendance_Pct.isna()
    return df


LOCATIONS = ROOT / "configs" / "andhra_pradesh.tsv"


def add_locations(df):
    """Attach demo town markers without changing the synthetic school hierarchy."""
    places = pd.read_csv(LOCATIONS, sep="\t", dtype={"Cluster": "string", "District": "string"})
    if places.Cluster.duplicated().any() or places.isna().any().any():
        raise ValueError("Every cluster needs one complete location")
    lookup = places.set_index(["District", "Cluster"])
    # The updated CSV already includes these fields. Verify them before reuse.
    existing = df.columns.intersection(lookup.columns)
    result = df.drop(columns=existing).join(lookup,
                     on=["District", "Cluster"], validate="many_to_one")
    if result.Demo_Place.isna().any():
        raise ValueError("Missing demo location")
    if not df[existing].equals(result[existing]):
        raise ValueError("CSV locations disagree with the demo lookup")
    return result


def prepare(source=SOURCE, output=OUTPUT):
    raw = source.read_bytes()
    if sha256(raw).hexdigest() not in {DIGEST, ORIGINAL_DIGEST}:
        raise ValueError("SHA-256 mismatch with both known snapshots")
    df = add_locations(clean(pd.read_csv(BytesIO(raw))))
    output.parent.mkdir(parents=True, exist_ok=True)
    tmp = output.with_suffix(".tmp.parquet")
    try:
        df.to_parquet(tmp, engine="pyarrow", index=False)
        pd.testing.assert_frame_equal(df, pd.read_parquet(tmp))
        tmp.replace(output)
    finally:
        tmp.unlink(missing_ok=True)
    return output


def development(path=OUTPUT):
    df = pd.read_parquet(path, filters=[(YEAR, "in", YEARS)])
    if set(df[YEAR]) != set(YEARS):
        raise ValueError("Expected only the five development years")
    return df


if __name__ == "__main__":
    print(prepare())
