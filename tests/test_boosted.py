import numpy as np
import pytest
from xgboost import XGBClassifier

from configs.settings import PROCESSED
from src.models.boosted import train_tree_model, evaluate
from src.models.logistic import FEATURES, fit, read_split


@pytest.mark.skipif(not (PROCESSED / "train_features.csv").exists(), reason="Run Phase 3")
def test_equal_warnings_and_saved_model(tmp_path):
    train, valid = read_split("train"), read_split("validation")
    model = train_tree_model(train)
    logistic = fit(train)
    rows, metrics = evaluate(model, logistic, valid)
    assert metrics.warnings.eq(95).all()
    assert (metrics.caught + metrics.missed).eq(135).all()
    assert (metrics.caught + metrics.false_alarms).eq(95).all()
    assert rows.XGB_Risk.between(0, 1).all()
    changed, _ = evaluate(model, logistic, valid.assign(Target=1-valid.Target))
    assert changed.XGBoost.equals(rows.XGBoost)
    model.save_model(tmp_path / "model.ubj")
    restored = XGBClassifier()
    restored.load_model(tmp_path / "model.ubj")
    np.testing.assert_allclose(restored.predict_proba(valid[FEATURES])[:, 1], rows.XGB_Risk)
