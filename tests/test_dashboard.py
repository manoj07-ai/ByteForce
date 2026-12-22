import pytest
from streamlit.testing.v1 import AppTest
from configs.settings import ROOT, PREDICTIONS


@pytest.mark.skipif(not (PREDICTIONS / "teacher_review_2025.csv").exists(), reason="Run Notebook 9")
def test_dashboard():
    app = AppTest.from_file(str(ROOT / "dashboard/app.py"), default_timeout=90).run()
    assert not app.exception
    assert [m.value for m in app.metric] == ["576", "95", "152", "82"]
    app.radio[0].set_value("Teacher review").run()
    assert not app.exception
    group = app.selectbox(key="selected").value
    next_group = app.selectbox(key="selected").options[1]
    next(b for b in app.button if b.label == "Approve").click().run()
    assert app.session_state["drafts"][group][1] == "Approved"
    app.text_area[0].set_value("Try another shape").run()
    assert app.session_state["drafts"][group][1] == "Pending"
    app.selectbox(key="selected").select(next_group).run()
    app.selectbox(key="selected").select(group).run()
    assert app.text_area[0].value == "Try another shape"
    app.selectbox(key="AP_District").select("Guntur").run()
    assert app.metric[0].value == "192"
    assert not app.exception
    app.radio[0].set_value("Explore a group").run()
    assert not app.exception
    app.selectbox(key="Cluster").select("Cluster 01").run()
    assert app.metric[0].value == "48"
    next(b for b in app.button if b.label == "Clear filters").click().run()
    assert app.metric[0].value == "576"
    assert not app.exception
