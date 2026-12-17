/**
 * Tab 1: Executive BI Overview — 16-State Ranking Bar Chart, OLS Scatter Plot & Exportable Table.
 */

import { computeOLS, DATASET, fmtRM, kriTier } from "./dataset.js";

const METRIC_META = {
  median_multiple: { title: "Housing Affordability Multiple (×)", fmt: (v) => `${v.toFixed(2)}×` },
  median_income_rm: { title: "Median Monthly Household Income (RM)", fmt: (v) => fmtRM(v) },
  median_house_rm: { title: "Median House Price (RM)", fmt: (v) => `RM ${(v / 1000).toFixed(0)}k` },
  monthly_surplus_rm: { title: "Monthly Household Surplus (RM)", fmt: (v) => fmtRM(v) },
  rent_burden_pct: { title: "Fresh Grad Rent Burden (%)", fmt: (v) => `${v.toFixed(1)}%` },
};

export function initOverviewTab() {
  const yearSel = document.getElementById("ov-year");
  const regionSel = document.getElementById("ov-region");
  const metricSel = document.getElementById("ov-metric");

  const kpiInc = document.getElementById("kpi-avg-inc");
  const kpiIncYoy = document.getElementById("kpi-inc-yoy");
  const kpiHouse = document.getElementById("kpi-avg-house");
  const kpiMult = document.getElementById("kpi-avg-mult");
  const kpiMultCard = document.getElementById("kpi-mult-card");
  const kpiSurplus = document.getElementById("kpi-avg-surplus");
  const kpiR2 = document.getElementById("kpi-r2");
  const kpiPearson = document.getElementById("kpi-pearson");

  const barTitle = document.getElementById("bar-chart-title");
  const olsBadge = document.getElementById("ols-eq-badge");
  const barCanvas = document.getElementById("ov-bar-canvas");
  const scatterCanvas = document.getElementById("ov-scatter-canvas");
  const tbody = document.getElementById("ov-tbody");

  let filteredRows = [];

  function drawBarChart(rows, metricKey) {
    const ctx = barCanvas.getContext("2d");
    const w = barCanvas.width;
    const h = barCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const sorted = [...rows].sort((a, b) => b[metricKey] - a[metricKey]);
    const meta = METRIC_META[metricKey];
    const maxV = Math.max(1, ...sorted.map((r) => r[metricKey])) * 1.15;

    const padL = 122, padR = 72, padT = 14, padB = 14;
    const pw = w - padL - padR;
    const rowH = (h - padT - padB) / Math.max(1, sorted.length);
    const barH = Math.max(10, Math.min(20, rowH * 0.64));

    // Reference 3.0x KRI Affordable line if showing multiple
    if (metricKey === "median_multiple") {
      const x3 = padL + (3.0 / maxV) * pw;
      ctx.strokeStyle = "rgba(52, 211, 153, 0.7)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x3, padT); ctx.lineTo(x3, h - padB); ctx.stroke();
      ctx.setLineDash([]);
    }

    sorted.forEach((row, idx) => {
      const y = padT + idx * rowH + (rowH - barH) / 2;
      const val = row[metricKey];
      const bw = Math.max(4, (val / maxV) * pw);
      const color =
        metricKey === "median_multiple"
          ? kriTier(row.median_multiple).color
          : metricKey === "rent_burden_pct"
          ? val > 50 ? "#fb7185" : val > 40 ? "#f59e0b" : "#34d399"
          : "#38bdf8";

      ctx.fillStyle = "#c8d8f0";
      ctx.font = '600 11px "Inter", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(row.state, padL - 10, y + barH / 2);

      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.roundRect(padL, y, bw, barH, 4);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#eef6ff";
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      ctx.fillText(meta.fmt(val), padL + bw + 7, y + barH / 2);
    });
  }

  function drawScatter(rows, ols) {
    const ctx = scatterCanvas.getContext("2d");
    const w = scatterCanvas.width;
    const h = scatterCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const padL = 62, padR = 24, padT = 20, padB = 40;
    const pw = w - padL - padR, ph = h - padT - padB;
    const xMin = 3000, xMax = 13500;
    const yMin = 180000, yMax = 700000;

    const toX = (x) => padL + ((x - xMin) / (xMax - xMin)) * pw;
    const toY = (y) => padT + ((yMax - y) / (yMax - yMin)) * ph;

    // Grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.13)";
    ctx.fillStyle = "#8fa5c4";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = "right";
    for (let y = 200000; y <= 700000; y += 100000) {
      const py = toY(y);
      ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(w - padR, py); ctx.stroke();
      ctx.fillText(`${y / 1000}k`, padL - 8, py + 3);
    }
    ctx.textAlign = "center";
    for (let x = 4000; x <= 12000; x += 2000) {
      const px = toX(x);
      ctx.beginPath(); ctx.moveTo(px, padT); ctx.lineTo(px, h - padB); ctx.stroke();
      ctx.fillText(`RM${x / 1000}k`, px, h - 14);
    }

    // KRI 3.0x Affordable frontier line: y = 36 * x
    ctx.strokeStyle = "rgba(52, 211, 153, 0.45)";
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(toX(5000), toY(5000 * 36));
    ctx.lineTo(toX(13500), toY(13500 * 36));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#6ee7b7";
    ctx.textAlign = "right";
    ctx.fillText("3.0× KRI Affordable Line", w - padR - 4, toY(13500 * 36) + 14);

    // OLS regression line
    if (rows.length >= 2) {
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(toX(xMin), toY(ols.slope * xMin + ols.intercept));
      ctx.lineTo(toX(xMax), toY(ols.slope * xMax + ols.intercept));
      ctx.stroke();
    }

    // State dots
    for (const r of rows) {
      const px = toX(r.median_income_rm);
      const py = toY(r.median_house_rm);
      const t = kriTier(r.median_multiple);

      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#060b16";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#dce9ff";
      ctx.font = '600 9.5px "Inter", sans-serif';
      ctx.textAlign = "left";
      const shortName = r.state.replace("WP ", "").replace("Negeri Sembilan", "N9").replace("Pulau Pinang", "Penang");
      ctx.fillText(shortName, px + 8, py + 3);
    }
  }

  function render() {
    const year = parseInt(yearSel.value, 10);
    const region = regionSel.value;
    const metric = metricSel.value;

    filteredRows = DATASET.filter((r) => r.year === year && (region === "ALL" || r.region === region));
    const base2020 = DATASET.filter((r) => r.year === 2020 && (region === "ALL" || r.region === region));

    const avg = (arr, k) => arr.reduce((s, r) => s + r[k], 0) / Math.max(1, arr.length);
    const avgInc = avg(filteredRows, "median_income_rm");
    const avgInc20 = avg(base2020, "median_income_rm");
    const avgHouse = avg(filteredRows, "median_house_rm");
    const avgMult = avg(filteredRows, "median_multiple");
    const avgSurp = avg(filteredRows, "monthly_surplus_rm");
    const growthPct = ((avgInc - avgInc20) / Math.max(1, avgInc20)) * 100;

    const ols = computeOLS(filteredRows);

    kpiInc.textContent = fmtRM(avgInc);
    kpiIncYoy.textContent = year === 2020 ? "2020 baseline year" : `+${growthPct.toFixed(1)}% vs 2020`;
    kpiHouse.textContent = fmtRM(avgHouse);
    kpiMult.textContent = `${avgMult.toFixed(2)}×`;
    kpiMultCard.className = "card kpi-card " + (avgMult > 4.0 ? "warn-card" : "ok-card");
    kpiSurplus.textContent = fmtRM(avgSurp);
    kpiR2.textContent = ols.r2.toFixed(3);
    kpiPearson.textContent = `Pearson r = ${ols.r.toFixed(3)}`;
    olsBadge.textContent = `House ≈ ${ols.slope.toFixed(1)}×Inc + ${(ols.intercept / 1000).toFixed(0)}k`;

    barTitle.textContent = `${filteredRows.length}-State ${METRIC_META[metric].title} (${year})`;
    drawBarChart(filteredRows, metric);
    drawScatter(filteredRows, ols);

    // Render table sorted by KRI multiple descending
    tbody.innerHTML = "";
    [...filteredRows]
      .sort((a, b) => b.median_multiple - a.median_multiple)
      .forEach((r) => {
        const tier = kriTier(r.median_multiple);
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td><strong>${r.state}</strong></td>
          <td class="muted">${r.region}</td>
          <td>${fmtRM(r.median_income_rm)}</td>
          <td>${fmtRM(r.living_cost_rm)}</td>
          <td class="emerald-txt">${fmtRM(r.monthly_surplus_rm)}</td>
          <td>${fmtRM(r.median_house_rm)}</td>
          <td><strong>${r.median_multiple.toFixed(2)}×</strong></td>
          <td><span class="badge ${tier.badge}">${tier.label}</span></td>
        `;
        tbody.appendChild(tr);
      });
  }

  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const cols = ["state", "region", "year", "median_income_rm", "living_cost_rm", "monthly_surplus_rm", "median_house_rm", "median_multiple", "kri_tier"];
    const csv = [cols.join(","), ...filteredRows.map((r) => cols.map((c) => r[c]).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mykos_malaysia_${yearSel.value}.csv`;
    a.click();
  });

  [yearSel, regionSel, metricSel].forEach((el) => el.addEventListener("change", render));
  render();
}
