/**
 * Tab 3: Interactive SQL Analytics Workbench (client-side SQL execution + 6 production queries).
 */

import { DATASET } from "./dataset.js";

const SQL_PRESETS = {
  q1: {
    sql: `SELECT state, region, median_income_rm, median_house_rm,
       ROUND(median_house_rm / (median_income_rm * 12), 2) AS median_multiple,
       kri_tier
FROM malaysia_economy
WHERE year = 2026
ORDER BY median_multiple DESC;`,
    run: () =>
      DATASET.filter((r) => r.year === 2026)
        .sort((a, b) => b.median_multiple - a.median_multiple)
        .map((r) => ({
          state: r.state,
          region: r.region,
          median_income_rm: r.median_income_rm,
          median_house_rm: r.median_house_rm,
          median_multiple: r.median_multiple,
          kri_tier: r.kri_tier,
        })),
  },
  q2: {
    sql: `SELECT region, COUNT(*) AS states,
       ROUND(AVG(median_income_rm), 0) AS avg_income,
       ROUND(AVG(living_cost_rm), 0) AS avg_living_cost,
       ROUND(AVG(monthly_surplus_rm), 0) AS avg_surplus,
       ROUND(AVG(median_multiple), 2) AS avg_multiple
FROM malaysia_economy
WHERE year = 2026
GROUP BY region
ORDER BY avg_surplus DESC;`,
    run: () => {
      const groups = {};
      for (const r of DATASET.filter((x) => x.year === 2026)) {
        (groups[r.region] ||= []).push(r);
      }
      return Object.entries(groups)
        .map(([region, arr]) => {
          const avg = (k) => arr.reduce((s, x) => s + x[k], 0) / arr.length;
          return {
            region,
            states: arr.length,
            avg_income: Math.round(avg("median_income_rm")),
            avg_living_cost: Math.round(avg("living_cost_rm")),
            avg_surplus: Math.round(avg("monthly_surplus_rm")),
            avg_multiple: Number(avg("median_multiple").toFixed(2)),
          };
        })
        .sort((a, b) => b.avg_surplus - a.avg_surplus);
    },
  },
  q3: {
    sql: `WITH endpoints AS (
  SELECT state, inc_2020, inc_2026, cpi_2020, cpi_2026
  FROM malaysia_economy GROUP BY state
)
SELECT state, inc_2020, inc_2026,
       nominal_growth_pct, cpi_inflation_pct, real_wage_growth_pct
FROM endpoints
ORDER BY real_wage_growth_pct DESC;`,
    run: () => {
      const byState = {};
      for (const r of DATASET) {
        byState[r.state] ||= {};
        if (r.year === 2020) byState[r.state].y20 = r;
        if (r.year === 2026) byState[r.state].y26 = r;
      }
      return Object.entries(byState)
        .map(([state, { y20, y26 }]) => {
          const nom = ((y26.median_income_rm - y20.median_income_rm) / y20.median_income_rm) * 100;
          const inf = ((y26.cpi_index - y20.cpi_index) / y20.cpi_index) * 100;
          const real = ((y26.median_income_rm / y26.cpi_index) / (y20.median_income_rm / y20.cpi_index) - 1) * 100;
          return {
            state,
            inc_2020: y20.median_income_rm,
            inc_2026: y26.median_income_rm,
            nominal_growth_pct: `${nom.toFixed(1)}%`,
            cpi_inflation_pct: `${inf.toFixed(1)}%`,
            real_wage_growth_pct: Number(real.toFixed(2)),
          };
        })
        .sort((a, b) => b.real_wage_growth_pct - a.real_wage_growth_pct);
    },
  },
  q4: {
    sql: `SELECT year, median_income_rm,
       LAG(median_income_rm) OVER (ORDER BY year) AS prev_income,
       yoy_income_pct, median_house_rm
FROM malaysia_economy
WHERE state = 'Selangor'
ORDER BY year ASC;`,
    run: () => {
      const arr = DATASET.filter((r) => r.state === "Selangor").sort((a, b) => a.year - b.year);
      return arr.map((r, i) => {
        const prev = i > 0 ? arr[i - 1].median_income_rm : null;
        const yoy = prev ? `${(((r.median_income_rm - prev) / prev) * 100).toFixed(2)}%` : "—";
        return {
          year: r.year,
          median_income_rm: r.median_income_rm,
          prev_income: prev ?? "NULL",
          yoy_income_pct: yoy,
          median_house_rm: r.median_house_rm,
        };
      });
    },
  },
  q5: {
    sql: `SELECT state, region, grad_salary_rm, monthly_rent_rm,
       ROUND(monthly_rent_rm * 100.0 / grad_salary_rm, 1) AS rent_burden_pct,
       (grad_salary_rm - monthly_rent_rm) AS post_rent_rm
FROM malaysia_economy
WHERE year = 2026
ORDER BY rent_burden_pct DESC;`,
    run: () =>
      DATASET.filter((r) => r.year === 2026)
        .sort((a, b) => b.rent_burden_pct - a.rent_burden_pct)
        .map((r) => ({
          state: r.state,
          region: r.region,
          grad_salary_rm: r.grad_salary_rm,
          monthly_rent_rm: r.monthly_rent_rm,
          rent_burden_pct: `${r.rent_burden_pct}%`,
          post_rent_rm: r.grad_salary_rm - r.monthly_rent_rm,
        })),
  },
  q6: {
    sql: `SELECT region, state, monthly_surplus_rm,
       RANK() OVER (PARTITION BY region ORDER BY monthly_surplus_rm DESC) AS region_rank
FROM malaysia_economy
WHERE year = 2026
ORDER BY region, region_rank;`,
    run: () => {
      const groups = {};
      for (const r of DATASET.filter((x) => x.year === 2026)) {
        (groups[r.region] ||= []).push(r);
      }
      const out = [];
      for (const region of Object.keys(groups).sort()) {
        const sorted = groups[region].sort((a, b) => b.monthly_surplus_rm - a.monthly_surplus_rm);
        sorted.forEach((r, idx) => {
          out.push({
            region,
            state: r.state,
            monthly_surplus_rm: r.monthly_surplus_rm,
            region_rank: idx + 1,
          });
        });
      }
      return out;
    },
  },
};

// Lightweight custom SELECT/WHERE/ORDER BY/LIMIT interpreter for ad-hoc recruiter queries
function executeCustomSQL(sql) {
  const clean = sql.trim().replace(/;$/, "");
  // Match preset exact SQL first
  for (const p of Object.values(SQL_PRESETS)) {
    if (p.sql.replace(/\s+/g, " ").trim() === clean.replace(/\s+/g, " ").trim()) {
      return p.run();
    }
  }
  const m = clean.match(/^SELECT\s+(.+?)\s+FROM\s+malaysia_economy(?:\s+WHERE\s+(.+?))?(?:\s+ORDER\s+BY\s+([^\s]+)(?:\s+(ASC|DESC))?)?(?:\s+LIMIT\s+(\d+))?$/i);
  if (!m) {
    throw new Error("Supported browser SQL: SELECT <cols|*> FROM malaysia_economy [WHERE col op val] [ORDER BY col ASC|DESC] [LIMIT n], or click any preset above.");
  }
  const [, colsRaw, whereRaw, orderCol, orderDir, limitRaw] = m;
  let rows = [...DATASET];

  if (whereRaw) {
    const conds = whereRaw.split(/\s+AND\s+/i);
    for (const cond of conds) {
      const cm = cond.trim().match(/^(\w+)\s*(=|!=|>=|<=|>|<)\s*'?([^']+)'?$/);
      if (!cm) throw new Error(`Could not parse WHERE condition: ${cond}`);
      const [, col, op, valStr] = cm;
      const numVal = Number(valStr);
      const val = Number.isNaN(numVal) ? valStr : numVal;
      rows = rows.filter((r) => {
        const rv = r[col];
        if (op === "=") return rv == val;
        if (op === "!=") return rv != val;
        if (op === ">") return rv > val;
        if (op === "<") return rv < val;
        if (op === ">=") return rv >= val;
        if (op === "<=") return rv <= val;
        return true;
      });
    }
  }

  if (orderCol) {
    const desc = (orderDir || "ASC").toUpperCase() === "DESC";
    rows.sort((a, b) => {
      if (a[orderCol] < b[orderCol]) return desc ? 1 : -1;
      if (a[orderCol] > b[orderCol]) return desc ? -1 : 1;
      return 0;
    });
  }

  if (limitRaw) rows = rows.slice(0, parseInt(limitRaw, 10));

  if (colsRaw.trim() === "*") return rows;
  const cols = colsRaw.split(",").map((c) => c.trim());
  return rows.map((r) => {
    const obj = {};
    for (const c of cols) obj[c] = r[c];
    return obj;
  });
}

export function initSQLTab() {
  const editor = document.getElementById("sql-editor");
  const metaEl = document.getElementById("sql-meta");
  const tableEl = document.getElementById("sql-result-table");

  function renderTable(rows, elapsedMs) {
    if (!rows || rows.length === 0) {
      metaEl.textContent = `Returned 0 rows (${elapsedMs.toFixed(1)} ms)`;
      tableEl.innerHTML = `<tbody><tr><td class="muted">No matching records.</td></tr></tbody>`;
      return;
    }
    const cols = Object.keys(rows[0]);
    metaEl.textContent = `✓ Query succeeded — returned ${rows.length} rows × ${cols.length} columns in ${elapsedMs.toFixed(2)} ms`;
    const head = `<thead><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead>`;
    const body = `<tbody>${rows
      .map((r) => `<tr>${cols.map((c) => `<td>${r[c]}</td>`).join("")}</tr>`)
      .join("")}</tbody>`;
    tableEl.innerHTML = head + body;
  }

  function runEditor() {
    const t0 = performance.now();
    try {
      const rows = executeCustomSQL(editor.value);
      renderTable(rows, performance.now() - t0);
    } catch (err) {
      metaEl.textContent = `SQL Error: ${err.message}`;
      tableEl.innerHTML = "";
    }
  }

  document.querySelectorAll("#sql-preset-bar .sql-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#sql-preset-bar .sql-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const preset = SQL_PRESETS[btn.dataset.q];
      editor.value = preset.sql;
      const t0 = performance.now();
      renderTable(preset.run(), performance.now() - t0);
    });
  });

  document.getElementById("btn-run-sql").addEventListener("click", runEditor);

  // Load Q1 by default
  editor.value = SQL_PRESETS.q1.sql;
  renderTable(SQL_PRESETS.q1.run(), 0.3);
}
