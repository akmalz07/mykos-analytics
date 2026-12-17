"""CLI Executive Report & SQL Runner for MyKos Analytics (`python -m analytics_lab.cli`)."""

from __future__ import annotations

from pathlib import Path
from .pipeline import affordability_summary, build_sqlite_db, personal_budget_analysis, run_sql_query


def run_demo() -> None:
    print("=" * 72)
    print("  MYKOS ANALYTICS — Malaysia Cost of Living, Salary & Housing Studio")
    print("=" * 72)

    summ = affordability_summary(2026)
    reg = summ["regression"]
    print(f"\n[1] 2026 National Executive Summary ({summ['state_count']} States & Federal Territories)")
    print(f"    Avg Median Income   : RM {summ['avg_median_income_rm']:,.0f} / mo")
    print(f"    Avg Median House    : RM {summ['avg_median_house_rm']:,.0f}")
    print(f"    Avg Median Multiple : {summ['avg_median_multiple']}x (KRI Affordable <= 3.0x)")
    print(f"    Most Affordable     : {summ['most_affordable']['state']} ({summ['most_affordable']['multiple']}x)")
    print(f"    Least Affordable    : {summ['least_affordable']['state']} ({summ['least_affordable']['multiple']}x)")
    print(f"    OLS Income->House   : r = {reg['pearson_r']}, R^2 = {reg['r_squared']}")

    # Run SQL query Q1 & Q2 from sql/analysis_queries.sql
    conn = build_sqlite_db()
    q_top = run_sql_query(
        """
        SELECT state, median_income_rm, median_house_rm,
               ROUND(median_house_rm * 1.0 / (median_income_rm * 12.0), 2) AS multiple
        FROM malaysia_economy WHERE year = 2026 ORDER BY multiple DESC LIMIT 5
        """,
        conn,
    )
    print("\n[2] SQL Top-5 Least Affordable Housing Markets (2026)")
    for r in q_top["rows"]:
        print(
            f"    {r['state']:16s} | Income RM {r['median_income_rm']:6.0f} | "
            f"House RM {r['median_house_rm']:7.0f} | {r['multiple']}x"
        )

    bud = personal_budget_analysis(gross_salary_rm=4200, state="Selangor", year=2026)
    print("\n[3] Fresh Analyst Budget Scenario (RM 4,200 gross in Selangor, 2026)")
    print(f"    Est. Net Pay        : RM {bud['net_pay_rm']:,.0f} / mo")
    print(f"    Selangor Median Home: RM {bud['state_median_house_rm']:,.0f} (Mortgage RM {bud['estimated_mortgage_rm']:,.0f}/mo, DSR {bud['dsr_pct']}%)")
    print(f"    Max Prudent Home    : RM {bud['max_affordable_home_rm']:,.0f} (at 35% DSR)")
    print("\nLaunch the interactive BI Dashboard with: python app.py\n")


if __name__ == "__main__":
    run_demo()
