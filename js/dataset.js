/**
 * Malaysia 16-State x 7-Year (2020-2026) Socioeconomic Panel Dataset & KRI Helpers.
 * Mirrors data/malaysia_states_2020_2026.csv exactly for 100% client-side GitHub Pages execution.
 */

const RAW_CSV = `state,region,year,median_income_rm,mean_income_rm,median_house_rm,monthly_rent_rm,living_cost_rm,cpi_index,unemployment_pct,grad_salary_rm
WP Putrajaya,Central,2020,10056,12980,475000,1650,4680,120.1,1.6,3100
WP Putrajaya,Central,2021,10210,13150,482000,1680,4790,123.0,1.5,3180
WP Putrajaya,Central,2022,10680,13620,495000,1740,4980,127.2,1.4,3280
WP Putrajaya,Central,2023,11020,14010,508000,1800,5140,130.4,1.3,3380
WP Putrajaya,Central,2024,11390,14450,520000,1860,5290,132.8,1.3,3490
WP Putrajaya,Central,2025,11780,14910,534000,1920,5450,135.3,1.2,3600
WP Putrajaya,Central,2026,12180,15390,548000,1980,5610,137.8,1.2,3720
WP Kuala Lumpur,Central,2020,10234,13257,540000,1950,5150,121.4,4.2,3250
WP Kuala Lumpur,Central,2021,10350,13410,552000,2010,5290,124.5,4.1,3340
WP Kuala Lumpur,Central,2022,10720,13890,575000,2120,5540,129.0,3.6,3480
WP Kuala Lumpur,Central,2023,11150,14420,596000,2210,5760,132.5,3.4,3610
WP Kuala Lumpur,Central,2024,11580,14950,618000,2310,5960,135.2,3.2,3740
WP Kuala Lumpur,Central,2025,12010,15480,640000,2410,6170,138.0,3.1,3880
WP Kuala Lumpur,Central,2026,12460,16040,662000,2520,6380,140.9,3.0,4020
Selangor,Central,2020,8210,10827,448000,1580,4520,121.0,4.3,3050
Selangor,Central,2021,8340,10990,458000,1620,4640,124.0,4.2,3120
Selangor,Central,2022,8790,11540,478000,1710,4890,128.4,3.7,3260
Selangor,Central,2023,9180,12020,496000,1790,5090,131.7,3.4,3390
Selangor,Central,2024,9560,12490,515000,1870,5280,134.4,3.2,3520
Selangor,Central,2025,9940,12980,534000,1960,5470,137.1,3.1,3650
Selangor,Central,2026,10340,13490,554000,2050,5660,139.9,3.0,3790
Pulau Pinang,Northern,2020,6169,7774,365000,1320,3880,120.5,3.6,2850
Pulau Pinang,Northern,2021,6290,7910,374000,1360,3990,123.4,3.5,2930
Pulau Pinang,Northern,2022,6680,8390,392000,1440,4200,127.9,3.1,3080
Pulau Pinang,Northern,2023,7010,8790,409000,1510,4370,131.2,2.9,3220
Pulau Pinang,Northern,2024,7340,9180,425000,1580,4530,133.9,2.8,3360
Pulau Pinang,Northern,2025,7680,9590,442000,1650,4690,136.6,2.7,3500
Pulau Pinang,Northern,2026,8030,10010,459000,1730,4850,139.4,2.6,3640
Johor,Southern,2020,6427,8013,342000,1240,3790,120.2,3.7,2750
Johor,Southern,2021,6540,8160,350000,1280,3890,123.1,3.6,2820
Johor,Southern,2022,6920,8620,368000,1360,4090,127.5,3.2,2950
Johor,Southern,2023,7240,9010,385000,1440,4260,130.8,3.0,3080
Johor,Southern,2024,7610,9460,404000,1540,4440,133.6,2.8,3220
Johor,Southern,2025,7990,9920,425000,1640,4620,136.5,2.7,3360
Johor,Southern,2026,8380,10400,446000,1740,4810,139.5,2.6,3510
Melaka,Southern,2020,6054,7741,245000,980,3420,119.8,2.9,2550
Melaka,Southern,2021,6150,7860,251000,1010,3510,122.6,2.8,2610
Melaka,Southern,2022,6460,8240,262000,1060,3680,126.9,2.5,2720
Melaka,Southern,2023,6740,8580,273000,1110,3820,130.1,2.4,2820
Melaka,Southern,2024,7030,8930,284000,1160,3960,132.7,2.3,2930
Melaka,Southern,2025,7320,9290,295000,1210,4100,135.4,2.2,3040
Melaka,Southern,2026,7620,9660,306000,1260,4240,138.1,2.2,3150
Negeri Sembilan,Southern,2020,5055,6707,262000,1020,3360,119.9,3.5,2580
Negeri Sembilan,Southern,2021,5150,6830,269000,1050,3450,122.7,3.4,2640
Negeri Sembilan,Southern,2022,5440,7190,281000,1110,3620,127.0,3.1,2750
Negeri Sembilan,Southern,2023,5690,7510,293000,1160,3760,130.2,2.9,2860
Negeri Sembilan,Southern,2024,5950,7840,305000,1210,3900,132.8,2.8,2970
Negeri Sembilan,Southern,2025,6210,8180,318000,1270,4040,135.5,2.7,3080
Negeri Sembilan,Southern,2026,6480,8530,331000,1330,4180,138.2,2.7,3200
WP Labuan,Borneo,2020,6726,8319,310000,1210,3740,120.4,5.8,2700
WP Labuan,Borneo,2021,6810,8430,316000,1240,3830,123.2,5.6,2760
WP Labuan,Borneo,2022,7090,8760,328000,1290,4000,127.4,5.1,2860
WP Labuan,Borneo,2023,7350,9080,339000,1340,4150,130.5,4.8,2960
WP Labuan,Borneo,2024,7620,9410,350000,1390,4290,133.1,4.6,3060
WP Labuan,Borneo,2025,7890,9740,362000,1440,4430,135.7,4.4,3170
WP Labuan,Borneo,2026,8170,10080,374000,1490,4580,138.4,4.3,3280
Sarawak,Borneo,2020,4544,5959,315000,1080,3280,119.6,4.1,2520
Sarawak,Borneo,2021,4640,6080,323000,1110,3370,122.4,4.0,2590
Sarawak,Borneo,2022,4940,6450,338000,1170,3540,126.7,3.6,2710
Sarawak,Borneo,2023,5190,6770,352000,1220,3680,129.9,3.4,2820
Sarawak,Borneo,2024,5450,7100,367000,1280,3820,132.5,3.2,2940
Sarawak,Borneo,2025,5720,7440,382000,1340,3960,135.2,3.1,3060
Sarawak,Borneo,2026,6000,7790,398000,1400,4110,137.9,3.0,3180
Sabah,Borneo,2020,4235,5745,328000,1120,3340,120.0,8.0,2420
Sabah,Borneo,2021,4310,5840,336000,1150,3430,122.8,7.9,2480
Sabah,Borneo,2022,4580,6180,352000,1210,3610,127.1,7.5,2590
Sabah,Borneo,2023,4800,6470,366000,1260,3750,130.3,7.3,2690
Sabah,Borneo,2024,5030,6760,381000,1320,3890,132.9,7.1,2790
Sabah,Borneo,2025,5260,7060,396000,1380,4040,135.6,6.9,2900
Sabah,Borneo,2026,5500,7370,412000,1440,4190,138.3,6.7,3010
Terengganu,East Coast,2020,5545,6815,248000,860,3180,119.4,4.2,2400
Terengganu,East Coast,2021,5630,6920,254000,890,3260,122.1,4.1,2460
Terengganu,East Coast,2022,5910,7260,265000,940,3420,126.3,3.7,2560
Terengganu,East Coast,2023,6160,7560,276000,980,3550,129.4,3.5,2650
Terengganu,East Coast,2024,6420,7870,287000,1020,3680,132.0,3.4,2750
Terengganu,East Coast,2025,6680,8190,298000,1060,3810,134.6,3.3,2850
Terengganu,East Coast,2026,6950,8520,310000,1110,3950,137.3,3.2,2960
Pahang,East Coast,2020,4440,5667,232000,840,3050,119.5,3.2,2420
Pahang,East Coast,2021,4520,5770,238000,870,3130,122.2,3.1,2480
Pahang,East Coast,2022,4790,6090,249000,920,3290,126.4,2.8,2580
Pahang,East Coast,2023,5020,6370,260000,960,3420,129.5,2.7,2680
Pahang,East Coast,2024,5260,6660,271000,1000,3550,132.1,2.6,2780
Pahang,East Coast,2025,5510,6960,282000,1050,3680,134.7,2.5,2880
Pahang,East Coast,2026,5770,7270,294000,1100,3820,137.4,2.5,2990
Perak,Northern,2020,4273,5645,228000,820,2990,119.3,4.4,2440
Perak,Northern,2021,4350,5750,234000,850,3070,122.0,4.3,2500
Perak,Northern,2022,4610,6070,245000,900,3230,126.2,3.9,2610
Perak,Northern,2023,4840,6360,256000,940,3360,129.3,3.7,2710
Perak,Northern,2024,5070,6650,267000,980,3490,131.9,3.5,2810
Perak,Northern,2025,5310,6950,278000,1030,3620,134.5,3.4,2920
Perak,Northern,2026,5560,7260,290000,1080,3760,137.2,3.3,3030
Kedah,Northern,2020,4325,5522,218000,790,2920,119.2,4.1,2380
Kedah,Northern,2021,4400,5620,224000,820,3000,121.9,4.0,2440
Kedah,Northern,2022,4670,5940,235000,870,3150,126.1,3.6,2550
Kedah,Northern,2023,4910,6230,246000,910,3280,129.2,3.4,2650
Kedah,Northern,2024,5150,6530,257000,950,3410,131.8,3.3,2750
Kedah,Northern,2025,5400,6830,268000,1000,3540,134.4,3.2,2860
Kedah,Northern,2026,5660,7150,280000,1050,3670,137.1,3.1,2970
Perlis,Northern,2020,4594,5476,205000,750,2840,119.0,4.3,2340
Perlis,Northern,2021,4670,5570,210000,780,2920,121.7,4.2,2400
Perlis,Northern,2022,4920,5860,220000,820,3060,125.9,3.8,2500
Perlis,Northern,2023,5140,6120,229000,860,3180,128.9,3.6,2590
Perlis,Northern,2024,5370,6390,239000,900,3300,131.5,3.5,2690
Perlis,Northern,2025,5610,6670,249000,940,3430,134.1,3.4,2790
Perlis,Northern,2026,5860,6960,259000,980,3560,136.8,3.3,2890
Kelantan,East Coast,2020,3563,4874,212000,740,2780,119.1,4.3,2250
Kelantan,East Coast,2021,3630,4960,218000,770,2860,121.8,4.2,2310
Kelantan,East Coast,2022,3860,5250,229000,810,3010,126.0,3.8,2410
Kelantan,East Coast,2023,4060,5510,240000,850,3140,129.1,3.7,2500
Kelantan,East Coast,2024,4260,5770,251000,890,3270,131.7,3.6,2600
Kelantan,East Coast,2025,4470,6040,262000,930,3400,134.3,3.5,2700
Kelantan,East Coast,2026,4690,6320,274000,970,3530,137.0,3.4,2800`;

export function kriTier(mult) {
  if (mult <= 3.0) return { label: "Affordable", color: "#34d399", badge: "emerald" };
  if (mult <= 4.0) return { label: "Moderately Unaffordable", color: "#38bdf8", badge: "cyan" };
  if (mult <= 5.0) return { label: "Seriously Unaffordable", color: "#f59e0b", badge: "gold" };
  return { label: "Severely Unaffordable", color: "#fb7185", badge: "rose" };
}

export const DATASET = (() => {
  const lines = RAW_CSV.trim().split("\n");
  const headers = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const vals = line.split(",");
    const row = {};
    headers.forEach((h, i) => {
      row[h] = i <= 1 ? vals[i] : Number(vals[i]);
    });
    const mult = row.median_house_rm / (row.median_income_rm * 12);
    row.median_multiple = Number(mult.toFixed(2));
    row.kri_tier = kriTier(mult).label;
    row.monthly_surplus_rm = Math.round(row.median_income_rm - row.living_cost_rm);
    row.rent_burden_pct = Number(((row.monthly_rent_rm / row.grad_salary_rm) * 100).toFixed(1));
    return row;
  });
})();

export const ALL_STATES = [...new Set(DATASET.map((r) => r.state))].sort();

export function computeOLS(rows) {
  const n = rows.length;
  if (n < 2) return { slope: 0, intercept: 0, r2: 0, r: 0 };
  let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
  for (const row of rows) {
    const x = row.median_income_rm;
    const y = row.median_house_rm;
    sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
  }
  const mx = sx / n, my = sy / n;
  const num = sxy - n * mx * my;
  const denX = sxx - n * mx * mx;
  const denY = syy - n * my * my;
  const slope = denX > 0 ? num / denX : 0;
  const intercept = my - slope * mx;
  const r = denX > 0 && denY > 0 ? num / Math.sqrt(denX * denY) : 0;
  return { slope, intercept, r, r2: r * r };
}

export function fmtRM(n) {
  return "RM " + Math.round(n).toLocaleString();
}
