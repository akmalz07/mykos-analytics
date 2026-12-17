"""End-to-end Python/SQLite/NumPy analytics pipeline for Malaysian socioeconomic panel data."""

from __future__ import annotations

import csv
import math
from pathlib import Path
import sqlite3
from typing import Dict, List, Optional
import numpy as np

DATA_CSV = Path(__file__).resolve().parent.parent / "data" / "malaysia_states_2020_2026.csv"


def kri_affordability_tier(median_multiple: float) -> str:
    """Khazanah Research Institute (KRI) / Demographia housing affordability tier."""
    if median_multiple <= 3.0:
        return "Affordable"
    if median_multiple <= 4.0:
        return "Moderately Unaffordable"
    if median_multiple <= 5.0:
        return "Seriously Unaffordable"
    return "Severely Unaffordable"


def load_dataset(csv_path: Path = DATA_CSV) -> List[Dict[str, object]]:
    """Load and type-cast the 16-state Malaysia panel dataset with derived metrics."""
    rows: List[Dict[str, object]] = []
    with open(csv_path, "r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for r in reader:
            inc = float(r["median_income_rm"])
            house = float(r["median_house_rm"])
            living = float(r["living_cost_rm"])
            multiple = house / (inc * 12.0)
            rows.append(
                {
                    "state": r["state"],
                    "region": r["region"],
                    "year": int(r["year"]),
                    "median_income_rm": inc,
                    "mean_income_rm": float(r["mean_income_rm"]),
                    "median_house_rm": house,
                    "monthly_rent_rm": float(r["monthly_rent_rm"]),
                    "living_cost_rm": living,
                    "cpi_index": float(r["cpi_index"]),
                    "unemployment_pct": float(r["unemployment_pct"]),
                    "grad_salary_rm": float(r["grad_salary_rm"]),
                    "median_multiple": round(multiple, 2),
                    "kri_tier": kri_affordability_tier(multiple),
                    "monthly_surplus_rm": round(inc - living, 2),
                }
            )
    return rows


def build_sqlite_db(rows: Optional[List[Dict[str, object]]] = None) -> sqlite3.Connection:
    """Load dataset into an in-memory SQLite database for live SQL analytics."""
    data = rows if rows is not None else load_dataset()
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE malaysia_economy (
            state TEXT NOT NULL,
            region TEXT NOT NULL,
            year INTEGER NOT NULL,
            median_income_rm REAL NOT NULL,
            mean_income_rm REAL NOT NULL,
            median_house_rm REAL NOT NULL,
            monthly_rent_rm REAL NOT NULL,
            living_cost_rm REAL NOT NULL,
            cpi_index REAL NOT NULL,
            unemployment_pct REAL NOT NULL,
            grad_salary_rm REAL NOT NULL
        )
        """
    )
    conn.executemany(
        """
        INSERT INTO malaysia_economy VALUES (
            :state, :region, :year, :median_income_rm, :mean_income_rm,
            :median_house_rm, :monthly_rent_rm, :living_cost_rm,
            :cpi_index, :unemployment_pct, :grad_salary_rm
        )
        """,
        data,
    )
    conn.commit()
    return conn


def run_sql_query(sql: str, conn: Optional[sqlite3.Connection] = None) -> Dict[str, object]:
    """Execute a read-only SELECT / WITH SQL query against malaysia_economy."""
    cleaned = sql.strip().rstrip(";")
    first_word = cleaned.split()[0].upper() if cleaned else ""
    if first_word not in ("SELECT", "WITH"):
        raise ValueError("Only read-only SELECT / WITH queries are permitted.")
    own_conn = conn is None
    db = conn if conn is not None else build_sqlite_db()
    try:
        cur = db.execute(cleaned)
        cols = [d[0] for d in cur.description] if cur.description else []
        results = [dict(row) for row in cur.fetchall()]
        return {"columns": cols, "rows": results, "row_count": len(results)}
    finally:
        if own_conn:
            db.close()


def ols_income_vs_housing(year: int = 2026) -> Dict[str, float]:
    """Fit OLS linear regression predicting median house price from median income."""
    rows = [r for r in load_dataset() if r["year"] == year]
    x = np.array([r["median_income_rm"] for r in rows], dtype=np.float64)
    y = np.array([r["median_house_rm"] for r in rows], dtype=np.float64)
    slope, intercept = np.polyfit(x, y, 1)
    y_pred = slope * x + intercept
    ss_res = float(np.sum((y - y_pred) ** 2))
    ss_tot = float(np.sum((y - np.mean(y)) ** 2))
    r2 = 1.0 - (ss_res / ss_tot) if ss_tot > 0 else 0.0
    corr = float(np.corrcoef(x, y)[0, 1])
    return {
        "year": year,
        "slope": round(float(slope), 2),
        "intercept": round(float(intercept), 2),
        "r_squared": round(r2, 4),
        "pearson_r": round(corr, 4),
    }


def affordability_summary(year: int = 2026) -> Dict[str, object]:
    """Return national executive KPIs for the requested year."""
    rows = [r for r in load_dataset() if r["year"] == year]
    if not rows:
        raise ValueError(f"No data for year {year}")
    incomes = [r["median_income_rm"] for r in rows]
    houses = [r["median_house_rm"] for r in rows]
    multiples = [r["median_multiple"] for r in rows]
    surpluses = [r["monthly_surplus_rm"] for r in rows]
    severely = [r["state"] for r in rows if r["median_multiple"] > 5.0]
    most_aff = min(rows, key=lambda r: r["median_multiple"])
    least_aff = max(rows, key=lambda r: r["median_multiple"])
    return {
        "year": year,
        "state_count": len(rows),
        "avg_median_income_rm": round(float(np.mean(incomes)), 2),
        "avg_median_house_rm": round(float(np.mean(houses)), 2),
        "avg_median_multiple": round(float(np.mean(multiples)), 2),
        "avg_monthly_surplus_rm": round(float(np.mean(surpluses)), 2),
        "severely_unaffordable_states": severely,
        "most_affordable": {"state": most_aff["state"], "multiple": most_aff["median_multiple"]},
        "least_affordable": {"state": least_aff["state"], "multiple": least_aff["median_multiple"]},
        "regression": ols_income_vs_housing(year),
    }


def personal_budget_analysis(
    gross_salary_rm: float,
    state: str = "Selangor",
    year: int = 2026,
    downpayment_pct: float = 10.0,
    interest_rate_pct: float = 4.2,
    tenure_years: int = 35,
) -> Dict[str, object]:
    """Compute Malaysian take-home pay (EPF 11% + SOCSO/EIS ~1%), DSR & max affordable home."""
    rows = [r for r in load_dataset() if r["state"] == state and r["year"] == year]
    if not rows:
        raise ValueError(f"State '{state}' not found for year {year}.")
    st = rows[0]

    epf = gross_salary_rm * 0.11
    socso_eis = min(45.0, gross_salary_rm * 0.008)
    # Approximate progressive monthly PCB tax above RM 4,000
    pcb = max(0.0, (gross_salary_rm - 4000.0) * 0.08)
    net_pay = max(0.0, gross_salary_rm - epf - socso_eis - pcb)

    # Monthly mortgage for median house in selected state
    loan = st["median_house_rm"] * (1.0 - downpayment_pct / 100.0)
    r_m = (interest_rate_pct / 100.0) / 12.0
    n_m = tenure_years * 12
    mortgage_rm = loan * (r_m * (1 + r_m) ** n_m) / ((1 + r_m) ** n_m - 1) if r_m > 0 else loan / n_m

    dsr_pct = (mortgage_rm / max(1.0, net_pay)) * 100.0
    # Max affordable home at prudent 35% net DSR
    max_installment = net_pay * 0.35
    max_loan = max_installment * (((1 + r_m) ** n_m - 1) / (r_m * (1 + r_m) ** n_m)) if r_m > 0 else max_installment * n_m
    max_home_rm = max_loan / max(0.1, 1.0 - downpayment_pct / 100.0)

    return {
        "state": state,
        "year": year,
        "gross_salary_rm": round(gross_salary_rm, 2),
        "net_pay_rm": round(net_pay, 2),
        "state_median_house_rm": st["median_house_rm"],
        "estimated_mortgage_rm": round(mortgage_rm, 2),
        "dsr_pct": round(dsr_pct, 1),
        "max_affordable_home_rm": round(max_home_rm, 0),
        "monthly_rent_rm": st["monthly_rent_rm"],
        "post_rent_surplus_rm": round(net_pay - st["monthly_rent_rm"], 2),
    }
