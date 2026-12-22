import numpy as np
import pandas as pd
import pytest

from configs.settings import MODELS, PROCESSED
from src.models.logistic import FEATURES, predict


@pytest.mark.skipif(not (MODELS / "logistic.npz").exists() or
                    not (PROCESSED / "test_features.csv").exists(), reason="Run logistic first")
def test_shap_reconstructs_risk_and_obeys_reference():
    from src.explainability.group_shap import POINTS, explain

    rows = pd.read_csv(PROCESSED / "test_features.csv")
    with np.load(MODELS / "logistic.npz") as model:
        reference = pd.DataFrame([model["center"]], columns=FEATURES)
        sample = pd.concat([reference, rows[FEATURES]], ignore_index=True)
        effects = explain(model, sample)
        np.testing.assert_allclose(effects.iloc[0][POINTS], 0, atol=1e-10)
        np.testing.assert_allclose(effects.sum(axis=1), 100 * predict(model, sample), atol=1e-9)
        np.testing.assert_allclose(effects.Reference_pct, 100 * predict(model, reference)[0])
        repeated = explain(model, sample.iloc[:3].assign(Target=[1, 0, 1]))
        pd.testing.assert_frame_equal(repeated, effects.iloc[:3])
