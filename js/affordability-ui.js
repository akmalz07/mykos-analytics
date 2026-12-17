/**
 * Tab 2: State-to-State Comparator, Malaysian EPF/PCB/DSR Affordability Calculator
 * & 7-Year Nominal vs CPI-Adjusted Real Income Trend Chart.
 */

import { ALL_STATES, DATASET, fmtRM, kriTier } from "./dataset.js";

function calcPersonalBudget(gross, stateRow, dpPct, ratePct, tenureYrs) {
  const epf = gross * 0.11;
  const socso = Math.min(45, gross * 0.008);
  const pcb = Math.max(0, (gross - 4000) * 0.08);
  const net = Math.max(0, gross - epf - socso - pcb);

  const loan = stateRow.median_house_rm * (1 - dpPct / 100);
  const rm = ratePct / 100 / 12;
  const nm = tenureYrs * 12;
  const mortgage = rm > 0 ? (loan * (rm * Math.pow(1 + rm, nm))) / (Math.pow(1 + rm, nm) - 1) : loan / nm;
  const dsr = (mortgage / Math.max(1, net)) * 100;

  const maxInst = net * 0.35;
  const maxLoan = rm > 0 ? maxInst * ((Math.pow(1 + rm, nm) - 1) / (rm * Math.pow(1 + rm, nm))) : maxInst * nm;
  const maxHome = maxLoan / Math.max(0.1, 1 - dpPct / 100);
  return { net, mortgage, dsr, maxHome, postRent: net - stateRow.monthly_rent_rm };
}

export function initAffordabilityTab() {
  const selA = document.getElementById("cmp-state-a");
  const selB = document.getElementById("cmp-state-b");
  const salSlider = document.getElementById("dsr-sal");
  const dpSlider = document.getElementById("dsr-dp");
  const rateSlider = document.getElementById("dsr-rate");
  const yrSlider = document.getElementById("dsr-yr");

  const salVal = document.getElementById("dsr-sal-val");
  const dpVal = document.getElementById("dsr-dp-val");
  const rateVal = document.getElementById("dsr-rate-val");
  const yrVal = document.getElementById("dsr-yr-val");

  const cardA = document.getElementById("cmp-card-a");
  const cardB = document.getElementById("cmp-card-b");
  const trendBadge = document.getElementById("cmp-trend-badge");
  const trendCanvas = document.getElementById("cmp-trend-canvas");

  for (const st of ALL_STATES) {
    selA.add(new Option(st, st, false, st === "Selangor"));
    selB.add(new Option(st, st, false, st === "Kedah"));
  }

  function renderCard(container, stateName, colorCls, gross, dp, rate, yrs) {
    const row = DATASET.find((r) => r.state === stateName && r.year === 2026);
    const b = calcPersonalBudget(gross, row, dp, rate, yrs);
    const tier = kriTier(row.median_multiple);
    const dsrOk = b.dsr <= 35;

    container.innerHTML = `
      <h3>
        <span class="${colorCls}">${row.state} (${row.region})</span>
        <span class="badge ${tier.badge}">${row.median_multiple.toFixed(2)}× · ${tier.label}</span>
      </h3>
      <div class="small muted">2026 Est. Take-Home Pay: <strong class="mono">${fmtRM(b.net)}/mo</strong> (after EPF 11%, SOCSO &amp; est. PCB)</div>
      <div class="cmp-grid">
        <div class="cmp-stat">
          <span>Median House Price</span>
          <strong class="gold-txt">${fmtRM(row.median_house_rm)}</strong>
        </div>
        <div class="cmp-stat">
          <span>Est. Monthly Mortgage</span>
          <strong class="${dsrOk ? "emerald-txt" : "rose-txt"}">${fmtRM(b.mortgage)}/mo</strong>
        </div>
        <div class="cmp-stat">
          <span>Housing DSR (Rule ≤35%)</span>
          <strong class="${dsrOk ? "emerald-txt" : "rose-txt"}">${b.dsr.toFixed(1)}% ${dsrOk ? "✓ Prudent" : "⚠ Stretched"}</strong>
        </div>
        <div class="cmp-stat">
          <span>Max Prudent Home (35% DSR)</span>
          <strong class="cyan-txt">${fmtRM(b.maxHome)}</strong>
        </div>
        <div class="cmp-stat">
          <span>Typical Monthly Rent</span>
          <strong>${fmtRM(row.monthly_rent_rm)}/mo</strong>
        </div>
        <div class="cmp-stat">
          <span>Post-Rent Disposable</span>
          <strong class="${b.postRent > 1200 ? "emerald-txt" : "rose-txt"}">${fmtRM(b.postRent)}/mo</strong>
        </div>
      </div>
    `;
  }

  function drawTrend(stateA, stateB) {
    const ctx = trendCanvas.getContext("2d");
    const w = trendCanvas.width;
    const h = trendCanvas.height;
    ctx.clearRect(0, 0, w, h);

    const serA = DATASET.filter((r) => r.state === stateA).sort((a, b) => a.year - b.year);
    const serB = DATASET.filter((r) => r.state === stateB).sort((a, b) => a.year - b.year);
    const baseCpiA = serA[0].cpi_index;
    const baseCpiB = serB[0].cpi_index;

    const allVals = [
      ...serA.map((r) => r.median_income_rm),
      ...serB.map((r) => r.median_income_rm),
      ...serA.map((r) => (r.median_income_rm * baseCpiA) / r.cpi_index),
      ...serB.map((r) => (r.median_income_rm * baseCpiB) / r.cpi_index),
    ];
    const minY = Math.min(...allVals) * 0.9;
    const maxY = Math.max(...allVals) * 1.08;

    const padL = 68, padR = 26, padT = 20, padB = 34;
    const pw = w - padL - padR, ph = h - padT - padB;
    const toX = (yr) => padL + ((yr - 2020) / 6) * pw;
    const toY = (v) => padT + ((maxY - v) / (maxY - minY)) * ph;

    // Grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.13)";
    ctx.fillStyle = "#8fa5c4";
    ctx.font = '500 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = "right";
    for (let g = 0; g <= 4; g++) {
      const v = minY + (g / 4) * (maxY - minY);
      const y = toY(v);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.fillText(`RM${Math.round(v).toLocaleString()}`, padL - 8, y + 3);
    }
    ctx.textAlign = "center";
    for (let yr = 2020; yr <= 2026; yr++) {
      ctx.fillText(String(yr), toX(yr), h - 10);
    }

    const plotLine = (series, getVal, color, dashed) => {
      ctx.beginPath();
      series.forEach((r, idx) => {
        const x = toX(r.year);
        const y = toY(getVal(r));
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = dashed ? 1.8 : 2.8;
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      for (const r of series) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(toX(r.year), toY(getVal(r)), dashed ? 3 : 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    plotLine(serA, (r) => r.median_income_rm, "#38bdf8", false);
    plotLine(serA, (r) => (r.median_income_rm * baseCpiA) / r.cpi_index, "#7dd3fc", true);
    plotLine(serB, (r) => r.median_income_rm, "#34d399", false);
    plotLine(serB, (r) => (r.median_income_rm * baseCpiB) / r.cpi_index, "#6ee7b7", true);

    // Legend top-left
    ctx.font = '600 11px "Inter", sans-serif';
    ctx.textAlign = "left";
    ctx.fillStyle = "#38bdf8";
    ctx.fillText(`● ${stateA} (Solid: Nominal, Dashed: Real 2020 RM)`, padL + 10, padT + 14);
    ctx.fillStyle = "#34d399";
    ctx.fillText(`● ${stateB} (Solid: Nominal, Dashed: Real 2020 RM)`, padL + 10, padT + 30);
  }

  function render() {
    const gross = parseFloat(salSlider.value);
    const dp = parseFloat(dpSlider.value);
    const rate = parseFloat(rateSlider.value);
    const yrs = parseInt(yrSlider.value, 10);

    salVal.textContent = fmtRM(gross);
    dpVal.textContent = `${dp}%`;
    rateVal.textContent = `${rate.toFixed(1)}%`;
    yrVal.textContent = `${yrs} yrs`;

    renderCard(cardA, selA.value, "cyan-txt", gross, dp, rate, yrs);
    renderCard(cardB, selB.value, "emerald-txt", gross, dp, rate, yrs);
    trendBadge.textContent = `${selA.value} vs ${selB.value} (2020–2026)`;
    drawTrend(selA.value, selB.value);
  }

  [selA, selB, salSlider, dpSlider, rateSlider, yrSlider].forEach((el) => {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });

  render();
}
