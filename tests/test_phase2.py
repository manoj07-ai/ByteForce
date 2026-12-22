from hashlib import sha256

import pandas as pd
import pytest

from src.data.exploration import analyze, summarize
from src.data.preprocessing import DIGEST, ORIGINAL_DIGEST, SOURCE, clean, development, prepare
from src.data.validation import YEAR


def test_checksum_guard(tmp_path):
    bad = tmp_path / "changed.csv"
    bad.write_bytes(b"")
    dest = tmp_path / "output.parquet"
    with pytest.raises(ValueError, match="SHA-256"):
        prepare(bad, dest)
    assert not dest.exists()


def test_observed_denominator():
    frame = pd.DataFrame({"Grade": [4]*3, "Student_ID": list("abc"),
                          "Score_Pct": [54, 55, None]})
    row = summarize(frame, "Grade").loc[4]
    assert row.observed == 2 and row.below55_pct == 50 and row["mean"] == 54.5


def test_holdout_guard():
    with pytest.raises(ValueError, match="restricted"):
        analyze(pd.DataFrame({YEAR: range(2020, 2026)}))


@pytest.mark.skipif(not SOURCE.exists(), reason="Local synthetic snapshot required")
def test_pipeline(tmp_path):
    before = sha256(SOURCE.read_bytes()).hexdigest()
    assert before in {DIGEST, ORIGINAL_DIGEST}
    original = pd.read_csv(SOURCE)
    path = prepare(SOURCE, tmp_path / "verified.parquet")
    assert sha256(SOURCE.read_bytes()).hexdigest() == before
    stored = pd.read_parquet(path)
    if before == DIGEST:
        assert original.shape == (41472, 22)
        pd.testing.assert_frame_equal(stored.convert_dtypes(), original.convert_dtypes())
    for name in ["Attendance_Pct", "Score_Pct"]:
        pd.testing.assert_series_equal(stored[name], original[name])
    assert stored.Attendance_Missing.equals(original.Attendance_Pct.isna())
    assert stored.Cluster.equals(original.Cluster.astype("string"))
    assert stored.State.eq("Andhra Pradesh").all()
    assert stored.AP_District.nunique() == 3
    assert stored.Demo_Place.nunique() == 12
    assert stored.groupby("Cluster").Demo_Place.nunique().eq(1).all()
    assert stored.groupby("District").AP_District.nunique().eq(1).all()
    assert stored.Latitude.between(15, 17).all()
    assert stored.Longitude.between(79, 82).all()
    assert stored.Location_Use.eq("Synthetic demo").all()
    dev = development(path)
    assert dev[YEAR].max() == 2024
    t = analyze(dev)
    assert t["overall"].observed.item() == 34390
    assert len(t["gender_pairs"]) == 1440
    assert t["matched_annual"].groups.eq(576).all()
    assert t["attendance"].complete.item() == 4277
    assert t["ptr"].units.item() == 120
    original.loc[0, "Status"] = "High Risk"
    original.loc[0, "Cluster"] = "Unknown"
    with pytest.raises(ValueError, match="School_ID -> Cluster") as error:
        clean(original)
    assert "status mismatch" in str(error.value)
