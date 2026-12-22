"""ByteForce dashboard. Run with python -m streamlit run dashboard/app.py."""
from pathlib import Path
import sys

import pandas as pd
import streamlit as st
from matplotlib.figure import Figure
from matplotlib.ticker import PercentFormatter

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from configs.settings import METRICS, PREDICTIONS, ROOT

st.set_page_config(page_title="ByteForce | Learning review", layout="wide")
KEY = ["Cluster", "Grade", "Gender", "Competency"]
TEAL, INK, RUST = "#08776d", "#163943", "#bd542d"
FILES = [PREDICTIONS / "shap_2025.csv", METRICS / "group_coverage.csv",
         PREDICTIONS / "teacher_review_2025.csv", ROOT / "configs/andhra_pradesh.tsv"]
CLUES = {"Current_Avg_Score": "2024 average", "Previous_Avg_Score": "2023 average",
         "Score_Std": "Spread of scores", "Below_55_Percentage": "Share below 55%",
         "Valid_Scores": "Number of scores", "Average_Attendance": "Attendance",
         "Average_PTR": "Pupils per teacher"}


@st.cache_data
def load_data(versions):
    groups, history, plans = [pd.read_csv(path) for path in FILES[:3]]
    places = pd.read_csv(FILES[3], sep="\t")
    years = history.pivot(index=KEY, columns="Academic_Year", values="mean")
    frame = groups.merge(years.reset_index(), on=KEY, validate="1:1")
    frame = frame.merge(places[["Cluster", "AP_District", "Demo_Place"]],
                        on="Cluster", validate="m:1")
    fields = ["First_check", "Activity", "Next_lesson"]
    frame = frame.merge(plans[KEY + fields], on=KEY, how="left", validate="1:1")
    if (len(frame) != 576 or frame.Warning.sum() != 95 or len(plans) != 95 or
            not frame.Warning.equals(frame.Activity.notna()) or
            frame[list(range(2020, 2026))].isna().any().any()):
        raise ValueError("Group history, warnings and teacher suggestions do not match.")
    frame["Group"] = (frame.Cluster + " · Grade " + frame.Grade.astype(str)
                      + " · " + frame.Gender + " · " + frame.Competency)
    return frame.sort_values("Risk", ascending=False).set_index("Group")


def chart(height=3.6):
    fig = Figure(figsize=(6, height), layout="constrained")
    ax = fig.subplots()
    ax.spines[:].set_visible(False)
    ax.tick_params(length=0, pad=6, labelsize=9, colors=INK)
    ax.set_axisbelow(True)
    return fig, ax


def trend(frame):
    years = list(range(2020, 2026))
    values = frame[years].mean()
    fig, ax = chart()
    ax.grid(axis="y", color="#e2edeb")
    ax.axhline(55, color=RUST, linestyle="--", linewidth=1.3)
    ax.plot(years, values, color=TEAL, marker="o", linewidth=2.5)
    for year, value in values.items():
        ax.annotate(f"{value:.1f}", (year, value), xytext=(0, 10),
                    textcoords="offset points", ha="center", color=INK)
    ax.set_xticks(years)
    ax.set_ylim(min(values.min(), 55) - 5, max(values.max(), 55) + 8)
    ax.yaxis.set_major_formatter(PercentFormatter(100, decimals=0))
    st.pyplot(fig)
    st.caption("Each group counts once. The dashed line marks 55%. Each year covers a new class.")


def bars(values, signed=False):
    fig, ax = chart()
    bars = ax.barh(values.index, values, color=[RUST if (v > 0 if signed else v < 55)
                                               else TEAL for v in values])
    ax.bar_label(bars, fmt="%+.2f" if signed else "%.1f%%", padding=4, fontsize=9)
    if signed:
        limit = max(1, values.abs().max() * 1.5)
        ax.set_xlim(-limit, limit)
        ax.axvline(0, color=INK, linewidth=0.7)
    else:
        ax.set_xlim(0, 100)
        ax.axvline(55, color=RUST, linestyle="--", linewidth=1)
    ax.set_xticks([])
    st.pyplot(fig)


def review(group, row):
    drafts = st.session_state.drafts
    saved = drafts.get(group, (row.Activity, "Pending"))
    st.write("**Check first**", row.First_check)
    activity = st.text_area("Practice idea · edit as needed", saved[0], height=125,
                            key="activity-" + group)
    status = saved[1] if activity == saved[0] else "Pending"
    st.write("**Next lesson**", row.Next_lesson)
    buttons = st.columns(3)
    if buttons[0].button("Approve", type="primary", disabled=not activity.strip()):
        status = "Approved"
    if buttons[1].button("Skip"):
        status = "Skipped"
    if buttons[2].button("Mark pending"):
        status = "Pending"
    drafts[group] = (activity, status)
    st.write("Current decision:", status)


def export(frame):
    out = frame[KEY + ["First_check", "Activity", "Next_lesson"]].copy()
    out["Decision"] = "Pending"
    for name, (text, decision) in st.session_state.drafts.items():
        if name in out.index:
            if text.lstrip().startswith(("=", "+", "-", "@")):
                text = "'" + text
            out.loc[name, ["Activity", "Decision"]] = [text, decision]
    return out


missing = [p.name for p in FILES if not p.exists()]
if missing:
    st.error("Missing report files: " + ", ".join(missing) + ". See the README to rebuild them.")
    st.stop()
data = load_data(tuple(p.stat().st_mtime_ns for p in FILES))
st.session_state.setdefault("drafts", {})
st.markdown("""<style>

.block-container{padding:3.8rem 3% 3rem;max-width:1410px;container-type:inline-size}
[data-testid="stMainBlockContainer"]{padding:3.8rem 3% 3rem;max-width:1410px;container-type:inline-size}
[data-testid="stMetricLabel"] p{white-space:normal!important;overflow:visible!important}
@container (max-width:780px){
 [data-testid="stHorizontalBlock"]{flex-wrap:wrap!important}
 [data-testid="stHorizontalBlock"] > [data-testid="stColumn"]{flex:1 1 100%!important;width:100%!important;min-width:0!important}
 [data-testid="stHorizontalBlock"]:has([data-testid="stMetric"]) > [data-testid="stColumn"]{flex:1 1 43%!important;width:43%!important}
 h1{font-size:1.85rem!important}
}

[data-testid="stMetric"]{background:#113944;color:white;border-radius:14px;padding:16px 20px}
[data-testid="stMetric"] *{color:white}
[data-testid="stSidebar"]{border-right:1px solid #98b6af55}
</style>""", unsafe_allow_html=True)
with st.sidebar:
    st.title("ByteForce")
    st.caption("ANDHRA PRADESH  /  DEMO")
    st.subheader("Filter groups")
    view = data
    for field, title in [("AP_District", "District"), ("Demo_Place", "Town"),
                         ("Cluster", "Cluster"), ("Grade", "Grade"),
                         ("Gender", "Gender"), ("Competency", "Skill")]:
        choice = st.selectbox(title, ["All"] + sorted(view[field].unique().tolist()), key=field)
        if choice != "All":
            view = view[view[field] == choice]
    st.button("Clear filters", on_click=lambda: [st.session_state.pop(k, None)
              for k in ["AP_District", "Demo_Place", "Cluster", "Grade", "Gender", "Competency"]])
    st.caption("The towns are real. The groups and scores are made up. These results do not describe local schools.")

st.title("Student learning review")
st.caption("2025  /  Synthetic school results  ·  Warnings used information available through 2024.")
page = st.radio("View", ["Overview", "Explore a group", "Teacher review"],
                horizontal=True, label_visibility="collapsed")
alerts = view[view.Warning]
low = view[2025] < 55
hits = int((view.Warning & low).sum())
for col, title, value in zip(st.columns(4), ["Groups", "Warnings", "Below 55% in 2025", "Missed groups"],
                             [len(view), len(alerts), int(low.sum()), int(low.sum()) - hits]):
    col.metric(title, value)

if page == "Overview":
    st.write(f"**{hits} of {len(alerts)} warnings were correct.** "
             f"{len(alerts)-hits} flagged groups scored 55% or higher. " if len(alerts)
             else "No warnings in this selection. Check the results for groups we missed.")
    left, right = st.columns(2)
    with left.container(border=True):
        st.subheader("How did scores change?")
        trend(view)
    with right.container(border=True):
        st.subheader("Which skills need attention?")
        bars(view.groupby("Competency")[2025].mean().sort_values(ascending=False))
        st.caption("Average group scores in 2025. Orange means below the demo cutoff of 55%.")
    st.subheader("Compare groups")
    table = view[["Demo_Place"] + KEY + ["Risk", "Warning", 2025]].copy()
    table["Risk"] = (100 * table.Risk).round(1)
    table[2025] = table[2025].round(1)
    st.dataframe(table.rename(columns={"Demo_Place":"Town", "Competency":"Skill", "Risk":"Risk (%)",
                                       2025:"2025 score (%)"}), hide_index=True, width="stretch")
    st.caption("Risk means the estimated chance that a group would average below 55%. "
               "Filtering does not change the original list of 95 warnings.")
else:
    teacher = page == "Teacher review"
    subset = alerts if teacher else view
    if subset.empty:
        st.info("No teacher suggestions match these filters. Clear filters to see all 95 warnings.")
        st.stop()
    group = st.selectbox("Choose a group · highest risk first", subset.index.tolist(), key="selected")
    row = subset.loc[group]
    st.write(f"**{row.Demo_Place} · {row.AP_District}**  |  Estimated risk {row.Risk:.1%}  |  "
             f"{'Warning' if row.Warning else 'No warning'}  |  Actual 2025 score {row[2025]:.1f}%")
    left, right = st.columns(2)
    with left.container(border=True):
        st.subheader("Why this estimate?")
        effects = pd.Series({label: row[name + "_pp"] for name, label in CLUES.items()})
        bars(effects.sort_values(key=abs), signed=True)
        st.caption(f"Starting estimate {row.Reference_pct:.2f}%. Orange raises it, green lowers it. "
                   "Changes are in percentage points. SHAP explains the model, not the cause of low marks.")
    with right.container(border=True):
        if teacher:
            st.subheader("Review a practice idea")
            review(group, row)
        else:
            st.subheader("This group over time")
            trend(subset.loc[[group]])
            st.write(f"2024 average from {int(row.Valid_Scores)} scores: {row.Current_Avg_Score:.1f}%. "
                     f"Attendance: {row.Average_Attendance:.1f}%.")
    if teacher:
        output = export(alerts)
        st.write(f"**{(output.Decision == 'Pending').sum()} of {len(output)} selected warnings still need review.**")
        st.download_button("Download selected reviews", output.to_csv(index=False).encode("utf-8-sig"),
                           "teacher_reviews.csv", "text/csv")
        st.caption("Decisions last for this session. Download before refreshing. Nothing is sent to students. "
                   "These practice ideas have not been tested.")

