"""Unit tests verifying Malaysia panel CSV integrity, all 6 SQL queries in SQLite, & KPIs."""

from pathlib import Path
import unittest

from analytics_lab.pipeline import (
    affordability_summary,
    build_sqlite_db,
    kri_affordability_tier,
    load_dataset,
    ols_income_vs_housing,
    personal_budget_analysis,
    run_sql_query,
)

SQL_FILE = Path(__file__).resolve().parent.parent / "sql" / "analysis_queries.sql"


class TestMyKosAnalytics(unittest.TestCase):
    def test_dataset_completeness_and_zero_nulls(self) -> None:
        rows = load_dataset()
        # 16 states & WPs x 7 years (2020-2026) = 112 rows
        self.assertEqual(len(rows), 112)
        states = {r["state"] for r in rows}
        years = {r["year"] for r in rows}
        self.assertEqual(len(states), 16)
        self.assertEqual(years, {2020, 2021, 2022, 2023, 2024, 2025, 2026})
        for r in rows:
            self.assertGreater(r["median_income_rm"], 0)
            self.assertGreater(r["median_house_rm"], 0)

    def test_all_sql_queries_execute_cleanly_in_sqlite(self) -> None:
        raw_sql = SQL_FILE.read_text(encoding="utf-8")
        # Split statements separated by semicolons and strip comments
        statements = []
        for chunk in raw_sql.split(";"):
            lines = [ln for ln in chunk.splitlines() if not ln.strip().startswith("--")]
            stmt = "\n".join(lines).strip()
            if stmt:
                statements.append(stmt)
        self.assertEqual(len(statements), 6)

        conn = build_sqlite_db()
        try:
            for idx, stmt in enumerate(statements, 1):
                res = run_sql_query(stmt, conn)
                self.assertGreater(res["row_count"], 0, f"SQL query Q{idx} returned 0 rows")
        finally:
            conn.close()

    def test_sql_blocks_destructive_statements(self) -> None:
        with self.assertRaises(ValueError):
            run_sql_query("DROP TABLE malaysia_economy")

    def test_kri_tiers_and_regression(self) -> None:
        self.assertEqual(kri_affordability_tier(2.9), "Affordable")
        self.assertEqual(kri_affordability_tier(3.6), "Moderately Unaffordable")
        self.assertEqual(kri_affordability_tier(4.5), "Seriously Unaffordable")
        self.assertEqual(kri_affordability_tier(5.8), "Severely Unaffordable")

        reg = ols_income_vs_housing(2026)
        self.assertGreater(reg["pearson_r"], 0.75)
        self.assertGreater(reg["r_squared"], 0.55)

        summ = affordability_summary(2026)
        self.assertEqual(summ["state_count"], 16)
        self.assertIn("Sabah", summ["severely_unaffordable_states"])

    def test_personal_budget_calculation(self) -> None:
        bud = personal_budget_analysis(gross_salary_rm=5000, state="Selangor", year=2026)
        self.assertLess(bud["net_pay_rm"], 5000)
        self.assertGreater(bud["max_affordable_home_rm"], 200000)


if __name__ == "__main__":
    unittest.main(verbosity=2)
