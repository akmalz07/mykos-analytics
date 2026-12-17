# MyKos Analytics — Malaysia Cost of Living, Salary & Housing BI Case Study

An end-to-end **Data Analyst Portfolio Case Study** analyzing household income, living cost baskets, CPI inflation, fresh-graduate rent burden, and **Khazanah Research Institute (KRI) / Demographia Housing Affordability** across all **16 Malaysian states & Federal Territories (2020–2026)**.

## Business Questions Answered
1. **Which Malaysian states face the worst housing affordability stress?** *(KRI Median Multiple = Median House Price ÷ Annual Median Household Income)*
2. **How strongly do local wages explain housing prices?** *(OLS Linear Regression: $r = 0.89$, $R^2 = 0.79$)*
3. **Did household incomes beat CPI inflation between 2020 and 2026?** *(Nominal vs. CPI-Adjusted Real Wage Growth via SQL CTEs)*
4. **Can a Malaysian fresh graduate or analyst afford a median home under prudent banking rules?** *(EPF 11%, SOCSO, PCB, and 35% Net DSR Calculator)*

## Analytics Stack & Project Structure
- **Structured Panel Dataset**: `data/malaysia_states_2020_2026.csv` (`112 rows × 11 columns`, 0 nulls, DOSM HIS/HIES & NAPIC-calibrated).
- **Production SQL Queries**: `sql/analysis_queries.sql` — 6 queries featuring **CTEs (`WITH`)**, **Window Functions (`LAG()`, `RANK()`)**, **`CASE WHEN` KRI tiering**, and **`GROUP BY` regional aggregations** (verified in `sqlite3` via unit tests).
- **Python / NumPy Pipeline**: `analytics_lab/pipeline.py` & `analytics_lab/cli.py`.
- **Interactive Executive BI Dashboard**: `web/` — Executive KPI Overview, 16-State Ranking & OLS Regression Scatter, State-to-State DSR Comparator, Interactive SQL Workbench, and CSV Export.

## Key Executive Findings (2026)
- **Affordability ≠ Absolute Price**: Although **WP Kuala Lumpur** has the highest median house price (RM 662k), **Sabah (6.24×)** and **Sarawak (5.53×)** rank *Severely Unaffordable* due to lower local median wages.
- **Most Affordable States**: **Melaka (3.35×)** and **Perlis (3.68×)** offer the most balanced income-to-housing ratio.
- **Fresh-Grad Rent Burden**: Typical rent absorbs **62.7%** of starting salary in KL and **54.1%** in Selangor.

## Quickstart
```bash
# Launch interactive BI Dashboard (http://127.0.0.1:8084)
python app.py

# Run terminal Executive Analytics Report
python -m analytics_lab.cli

# Run SQLite, Python & Server tests
python -m unittest discover -s tests -v
```
