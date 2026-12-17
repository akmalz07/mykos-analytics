-- MyKos Analytics: Production SQL Case-Study Queries (SQLite / PostgreSQL compatible)
-- Table: malaysia_economy (16 states & Federal Territories x 7 years, 2020-2026)

-- Q1: Housing Affordability Ranking (2026) using KRI / Demographia Median Multiple
SELECT
    state,
    region,
    median_income_rm,
    median_house_rm,
    ROUND(median_house_rm * 1.0 / (median_income_rm * 12.0), 2) AS median_multiple,
    CASE
        WHEN median_house_rm * 1.0 / (median_income_rm * 12.0) <= 3.0 THEN 'Affordable'
        WHEN median_house_rm * 1.0 / (median_income_rm * 12.0) <= 4.0 THEN 'Moderately Unaffordable'
        WHEN median_house_rm * 1.0 / (median_income_rm * 12.0) <= 5.0 THEN 'Seriously Unaffordable'
        ELSE 'Severely Unaffordable'
    END AS kri_tier
FROM malaysia_economy
WHERE year = 2026
ORDER BY median_multiple DESC;

-- Q2: Regional Summary & Monthly Household Surplus (2026)
SELECT
    region,
    COUNT(*) AS num_states,
    ROUND(AVG(median_income_rm), 0) AS avg_median_income,
    ROUND(AVG(living_cost_rm), 0) AS avg_living_cost,
    ROUND(AVG(median_income_rm - living_cost_rm), 0) AS avg_monthly_surplus,
    ROUND(AVG(median_house_rm * 1.0 / (median_income_rm * 12.0)), 2) AS avg_multiple
FROM malaysia_economy
WHERE year = 2026
GROUP BY region
ORDER BY avg_monthly_surplus DESC;

-- Q3: Real Wage Growth vs Inflation (2020 to 2026) using CTE + Window Logic
WITH endpoints AS (
    SELECT
        state,
        MAX(CASE WHEN year = 2020 THEN median_income_rm END) AS inc_2020,
        MAX(CASE WHEN year = 2026 THEN median_income_rm END) AS inc_2026,
        MAX(CASE WHEN year = 2020 THEN cpi_index END) AS cpi_2020,
        MAX(CASE WHEN year = 2026 THEN cpi_index END) AS cpi_2026
    FROM malaysia_economy
    GROUP BY state
)
SELECT
    state,
    inc_2020,
    inc_2026,
    ROUND((inc_2026 - inc_2020) * 100.0 / inc_2020, 2) AS nominal_growth_pct,
    ROUND((cpi_2026 - cpi_2020) * 100.0 / cpi_2020, 2) AS cpi_inflation_pct,
    ROUND(((inc_2026 / cpi_2026) / (inc_2020 / cpi_2020) - 1.0) * 100.0, 2) AS real_wage_growth_pct
FROM endpoints
ORDER BY real_wage_growth_pct DESC;

-- Q4: Year-over-Year Income Growth for Selangor using LAG() Window Function
SELECT
    year,
    median_income_rm,
    LAG(median_income_rm) OVER (ORDER BY year) AS prev_year_income,
    ROUND(
        (median_income_rm - LAG(median_income_rm) OVER (ORDER BY year)) * 100.0
        / LAG(median_income_rm) OVER (ORDER BY year),
        2
    ) AS yoy_income_pct,
    median_house_rm
FROM malaysia_economy
WHERE state = 'Selangor'
ORDER BY year;

-- Q5: Graduate Purchasing Power (Rent-to-Starting-Salary Ratio, 2026)
SELECT
    state,
    region,
    grad_salary_rm,
    monthly_rent_rm,
    ROUND(monthly_rent_rm * 100.0 / grad_salary_rm, 1) AS rent_burden_pct,
    (grad_salary_rm - monthly_rent_rm) AS post_rent_rm
FROM malaysia_economy
WHERE year = 2026
ORDER BY rent_burden_pct DESC;

-- Q6: Top States by Monthly Disposable Surplus Ranked Within Each Region (RANK Window)
SELECT
    region,
    state,
    (median_income_rm - living_cost_rm) AS monthly_surplus_rm,
    RANK() OVER (PARTITION BY region ORDER BY (median_income_rm - living_cost_rm) DESC) AS region_rank
FROM malaysia_economy
WHERE year = 2026
ORDER BY region, region_rank;
