import numpy as np
import pytest

from configs.settings import PROCESSED
from src.models.logistic import FEATURES, compare, fit, predict, read_split, top_k


def test_stable_ties():
    assert top_k([0.2, 0.6, 0.6], 1).tolist() == [False, True, False]


def test_test_split_is_unavailable():
    with pytest.raises(KeyError):
        read_split("test")


@pytest.mark.skipif(not (PROCESSED / "train_features.csv").exists(), reason="Run Phase 3")
def test_predictions_and_warning_counts(tmp_path):
    train = read_split("train")
    valid = read_split("validation")
    model = fit(train)
    np.testing.assert_allclose(model["center"], train[FEATURES].mean())
    p = predict(model, valid)
    assert np.all((p > 0) & (p < 1))
    path = tmp_path / "model.npz"
    np.savez(path, **model)
    with np.load(path) as saved:
        np.testing.assert_allclose(p, predict(saved, valid))
    np.testing.assert_array_equal(p, predict(model, valid.assign(Target=1-valid.Target)))
    results, stats = compare(model, valid)
    assert stats.warnings.tolist() == [95, 95, 43]
    assert stats.caught.tolist() == [60, 64, 36]
    assert (stats.caught + stats.missed).eq(135).all()
    assert (stats.caught + stats.false_alarms).equals(stats.warnings)
    assert results.Risk.nlargest(95).index.sort_values().equals(results.index[results.Logistic_equal])

