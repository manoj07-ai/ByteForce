"""Compare three approaches on the same validation groups and warning budget."""
from xgboost import XGBClassifier

from configs.settings import MODELS, METRICS, PREDICTIONS, SEED
from src.models.logistic import FEATURES, read_split, fit, compare, top_k


def train_tree_model(train):
    model = XGBClassifier(n_estimators=100, max_depth=3, learning_rate=0.05,
                          min_child_weight=5, tree_method="hist", n_jobs=1,
                          objective="binary:logistic", random_state=SEED)
    return model.fit(train[FEATURES], train.Target)


def evaluate(model, logistic, validation):
    rows, metrics = compare(logistic, validation)
    rows["XGB_Risk"] = model.predict_proba(validation[FEATURES])[:, 1]
    budget = int(rows.Baseline.sum())
    rows["XGBoost"] = top_k(rows.XGB_Risk, budget)
    actual = rows.Target.eq(1)
    alerts = rows.XGBoost
    caught = int((alerts & actual).sum())
    metrics.loc["XGBoost"] = dict(
        warnings=budget, caught=caught, missed=(~alerts & actual).sum(),
        false_alarms=(alerts & ~actual).sum(), correct_no_alert=(~alerts & ~actual).sum(),
        precision=caught / budget, recall=caught / actual.sum(), accuracy=(alerts == actual).mean())
    scores = metrics.loc[["Baseline", "Logistic_equal", "XGBoost"]].copy()
    scores.index = ["Baseline", "Logistic regression", "XGBoost"]
    return rows.rename(columns={"Risk": "Logistic_Risk"}), scores


def run():
    train = read_split("train")
    model = train_tree_model(train)
    logistic = fit(train)
    rows, scores = evaluate(model, logistic, read_split("validation"))
    model.save_model(MODELS / "xgboost.ubj")
    rows.to_csv(PREDICTIONS / "validation_three_models.csv", index=False)
    scores.to_csv(METRICS / "three_model_comparison.csv", index_label="method")
    return rows, scores


if __name__ == "__main__":
    print(run()[1].round(4).to_string())
