"""Generate a fictional assessment dataset for an ML prototype. No real learners."""
from pathlib import Path
import argparse
import numpy as np
import pandas as pd

SEED = 42
YEARS = range(2020, 2026)
COMPETENCIES = {
    "Mathematics": ["Basic Fractions", "Decimals & Percentages", "Geometry Basics", "Word Problems"],
    "Language": ["Reading Comprehension", "Vocabulary", "Grammar & Syntax", "Written Expression"],
}

def generate(seed=SEED):
    rng = np.random.default_rng(seed)
    rows = []
    student_counter = 0
    cluster_counter = 0
    school_counter = 0
    for district_num in range(1, 4):
        division = "Division 1" if district_num < 3 else "Division 2"
        district = f"District {district_num}"
        for block_num in range(1, 3):
            block = f"{district}-Block {block_num}"
            for _ in range(2):
                cluster_counter += 1
                cluster = f"Cluster {cluster_counter:02d}"
                schools = [f"SCH-{school_counter + i:03d}" for i in (1, 2)]
                school_counter += 2
                school_effect = {s: rng.normal(0, 2.5) for s in schools}
                # Correlated, changing cluster-level conditions.
                cluster_base = rng.normal(0, 6)
                sub_effect = {s: rng.normal(0, 3) for s in COMPETENCIES}
                comp_effect = {c: rng.normal(0, 3) for cs in COMPETENCIES.values() for c in cs}
                gender_effect = {g: rng.normal(0, 1.8) for g in ["Female", "Male"]}
                conditions = {}
                condition = rng.normal(0, 2)
                for year in YEARS:
                    condition = .65 * condition + rng.normal(0, 2.5)
                    conditions[year] = condition
                ptr = {(s,y): int(np.clip(round(rng.normal(31,5)),15,50)) for s in schools for y in YEARS}
                # Entry cohorts include those already in grades 5/6 in first year.
                for entry_year in range(2018, 2026):
                    for gender in ["Female", "Male"]:
                        for idx in range(12):
                            student_counter += 1
                            sid = f"STU-{student_counter:06d}"
                            school = schools[idx % 2]
                            ability = rng.normal(0, 8)
                            subject_ability = {s: rng.normal(0,5) for s in COMPETENCIES}
                            specific = {c: rng.normal(0,4) for cs in COMPETENCIES.values() for c in cs}
                            attendance_base = rng.normal(86,6)
                            performance_shock = rng.normal(0,3)
                            for year in YEARS:
                                grade = 4 + year - entry_year
                                if not 4 <= grade <= 6:
                                    continue
                                attendance = round(float(np.clip(attendance_base+rng.normal(0,4),55,100)),1)
                                performance_shock = .6*performance_shock+rng.normal(0,3)
                                for subject, cs in COMPETENCIES.items():
                                    for c in cs:
                                        # All scores are synthetic; persistent factors plus new noise.
                                        mu = (58 + cluster_base + conditions[year] + sub_effect[subject]
                                              + comp_effect[c] + gender_effect[gender] + school_effect[school]
                                              + ability + subject_ability[subject] + specific[c]
                                              + performance_shock + .30*(attendance-85)
                                              - .8*(grade-4) - .20*(ptr[(school,year)]-31))
                                        score = round(float(np.clip(mu+rng.normal(0,7),0,100)),1)
                                        status = "High Risk" if score<40 else "Below Avg" if score<55 else "Pass"
                                        rows.append((year,sid,division,district,block,cluster,school,grade,gender,subject,c,score,attendance,ptr[(school,year)],status))
    df = pd.DataFrame(rows, columns=["Academic_Year","Student_ID","Division","District","Block","Cluster","School_ID","Grade","Gender","Subject","Competency","Score_Pct","Attendance_Pct","PTR","Status"])
    # Missing scores simulate absent assessment results. Keep missing status aligned.
    missing_score = rng.choice(df.index, size=round(len(df)*.005), replace=False)
    df.loc[missing_score, ["Score_Pct","Status"]] = np.nan
    # Missing attendance applies to entire student-year, not just one competency.
    sy = df[["Student_ID","Academic_Year"]].drop_duplicates().reset_index(drop=True)
    missing_att = sy.iloc[rng.choice(sy.index, size=round(len(sy)*.01), replace=False)]
    df = df.merge(missing_att.assign(_missing=True), on=["Student_ID","Academic_Year"], how="left")
    df.loc[df["_missing"].eq(True),"Attendance_Pct"] = np.nan
    df = df.drop(columns="_missing")
    return df.sort_values(["Academic_Year","Cluster","School_ID","Student_ID","Subject","Competency"]).reset_index(drop=True)

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=Path(__file__).with_name("synthetic_student_learning_outcomes.csv"))
    parser.add_argument("--seed",type=int,default=SEED)
    args=parser.parse_args()
    df=generate(args.seed)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    df.to_csv(args.output,index=False)
    print(f"Generated {len(df):,} synthetic records at {args.output}")
