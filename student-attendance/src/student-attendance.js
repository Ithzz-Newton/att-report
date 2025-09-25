// ===== CSS var helper =====
const css = getComputedStyle(document.documentElement);
const cssVar = (name) => css.getPropertyValue(name).trim();

// ===== Helper =====
const fmt2 = (n) => n.toString().padStart(2, "0");
function formatDateTime(d = new Date()){
  const yyyy = d.getFullYear();
  const mm = fmt2(d.getMonth()+1);
  const dd = fmt2(d.getDate());
  const hh = fmt2(d.getHours());
  const mi = fmt2(d.getMinutes());
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
}

// ===== Status Labels & Colors from your CSS =====
const STATUS_LABELS = ["On-Time","Leave","Late","Very Late","Absent","Special Case"];
const COLORS = [
  cssVar("--on-time"),
  cssVar("--leave"),
  cssVar("--late"),
  cssVar("--very-late"),
  cssVar("--absent"),
  cssVar("--special-case"),
];

// ===== Score weights =====
const STATUS_SCORES = {
  "On-Time": 100,
  "Leave": 100,
  "Late": 90,
  "Very Late": 50,
  "Absent": 0,
  "Special Case": 100
};

// ===== Mock week data (percent split) =====
function makeWeekData(week){
  let nums = Array.from({length: STATUS_LABELS.length}, () => Math.floor(Math.random()*20)+1);
  let total = nums.reduce((a,b)=>a+b,0);
  nums = nums.map(n => Math.round(n/total*100));
  const diff = 100 - nums.reduce((a,b)=>a+b,0);
  nums[0] += diff; // make sum = 100
  return { labels: STATUS_LABELS, values: nums };
}

// ===== Score calculator =====
function calcScore(labels, values){
  const total = values.reduce((a,b)=>a+b,0);
  if (!total) return 0;
  let sum = 0;
  labels.forEach((label, i) => {
    const pct = values[i] ?? 0;
    const w = STATUS_SCORES[label] ?? 0;
    sum += (pct/100) * w;
  });
  return Math.round(sum);
}

// ===== Center text plugin =====
const CenterTextPlugin = {
  id: "centerTextPlugin",
  beforeDraw(chart) {
    const { ctx, chartArea } = chart;
    if (!chartArea) return;

    const ds = chart.config.data?.datasets?.[0];
    const centerValue = ds?.centerText ?? "";
    const textMain = (centerValue || centerValue === 0) ? `${centerValue}` : "";

    const cx = chartArea.left + chartArea.width / 2;
    const cy = chartArea.top + chartArea.height / 2;

    ctx.save();
    ctx.font = "600 36px Kanit, sans-serif";
    ctx.fillStyle = cssVar("--absent") || "#82212c"; // use your brand/maroon
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (textMain) ctx.fillText(textMain, cx, cy);

    ctx.font = "400 12px Kanit, sans-serif";
    ctx.fillStyle = "#5b171f";
    ctx.fillText("Score", cx, cy + 24);
    ctx.restore();
  }
};

Chart.register(CenterTextPlugin);

// ===== Init UI =====
document.getElementById("dtText").textContent = formatDateTime(new Date());

const ctx = document.getElementById("doughnutChart").getContext("2d");
let currentWeek = 1;
let weekData = makeWeekData(currentWeek);
let score = calcScore(weekData.labels, weekData.values);
const weekNumEl = document.getElementById("weekNum");

function updateStatusBadge(score){
  const badge = document.getElementById("statusBadge");
  if(score >= 90){
    badge.className = "badge success";
    badge.textContent = "Good";
  }else if(score >= 70){
    badge.className = "badge warn";
    badge.textContent = "Monitor";
  }else{
    badge.className = "badge danger";
    badge.textContent = "Risk";
  }
}

function updateTrackText(week){
  const tracks = ["Y12 • Track A","Y12 • Track B","Y12 • Track C"];
  document.getElementById("trackText").textContent = tracks[(week-1)%tracks.length];
}

let chart = new Chart(ctx, {
  type: "doughnut",
  data: {
    labels: weekData.labels,
    datasets: [{
      data: weekData.values,
      backgroundColor: COLORS,
      borderColor: cssVar("--black-20") || "#00000020",
      borderWidth: 1,
      hoverOffset: 6,
      centerText: score
    }]
  },
  options: {
    responsive: true,
    // Your canvas has explicit width/height; keep aspect ratio.
    maintainAspectRatio: true,
    cutout: "65%",
    plugins: {
      legend: {
        display: false,          // <<< HIDE legend under the chart
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const v = ctx.parsed;
            const total = ctx.dataset.data.reduce((a,b)=>a+b,0);
            const pct = total ? (v/total*100).toFixed(1) : 0;
            return ` ${ctx.label}: ${v} (${pct}%)`;
          }
        }
      }
    },
    animation: { animateRotate: true, animateScale: true }
  }
});

// ===== Load a given week =====
function loadWeek(week){
  weekData = makeWeekData(week);
  const newScore = calcScore(weekData.labels, weekData.values);

  chart.data.labels = weekData.labels;
  chart.data.datasets[0].data = weekData.values;
  chart.data.datasets[0].centerText = newScore;
  chart.update();

  weekNumEl.textContent = fmt2(week);
  document.getElementById("dtText").textContent = formatDateTime(new Date());
  updateTrackText(week);
  updateStatusBadge(newScore);
}

// ===== Prev/Next =====
document.getElementById("btnPrev").addEventListener("click", (e) => {
  e.stopPropagation();
  currentWeek = (currentWeek - 2 + 12) % 12 + 1;
  loadWeek(currentWeek);
});
document.getElementById("btnNext").addEventListener("click", (e) => {
  e.stopPropagation();
  currentWeek = (currentWeek % 12) + 1;
  loadWeek(currentWeek);
});

// ===== First render =====
loadWeek(currentWeek);
