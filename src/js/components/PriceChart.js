import axios from "axios";
import dayjs from "dayjs";
import { formatCurrency, formatPercent } from "../core/format.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const TIMEFRAME_API = {
  "24h": { interval: "h1", spanMs: 24 * 3600 * 1000, dateFmt: "HH:mm, DD MMM" },
  "7d": { interval: "h6", spanMs: 7 * 24 * 3600 * 1000, dateFmt: "DD MMM, HH:mm" },
  "1m": { interval: "d1", spanMs: 30 * 24 * 3600 * 1000, dateFmt: "DD MMM YYYY" },
  "1y": { interval: "d1", spanMs: 365 * 24 * 3600 * 1000, dateFmt: "DD MMM YYYY" },
  "all": { interval: "d1", spanMs: 1095 * 24 * 3600 * 1000, dateFmt: "MMM YYYY" }
};

function createSvgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

export class PriceChart {
  constructor(container) {
    this.container = container;
    this.seriesCache = new Map();
  }

  async loadSeries(coin, timeframe = "24h") {
    const tf = TIMEFRAME_API[timeframe] ? timeframe : "24h";
    const cacheKey = `${coin.id}:${tf}`;
    if (this.seriesCache.has(cacheKey)) {
      return this.seriesCache.get(cacheKey);
    }

    const cfg = TIMEFRAME_API[tf];
    const end = Date.now();
    const start = end - cfg.spanMs;

    if (coin.coincapId) {
      try {
        const res = await axios.get(`https://api.coincap.io/v2/assets/${coin.coincapId}/history`, {
          params: { interval: cfg.interval, start, end },
          timeout: 2200
        });
        const raw = res.data && Array.isArray(res.data.data) ? res.data.data : [];
        if (raw.length >= 6) {
          const step = Math.max(1, Math.floor(raw.length / 48));
          const points = raw
            .filter((_, idx) => idx % step === 0 || idx === raw.length - 1)
            .map((pt) => ({ t: Number(pt.time), p: Number(pt.priceUsd) }))
            .filter((pt) => Number.isFinite(pt.p));
          if (points.length >= 6) {
            this.seriesCache.set(cacheKey, points);
            return points;
          }
        }
      } catch {
      }
    }

    const fallback = (coin.history && coin.history[tf]) || [];
    this.seriesCache.set(cacheKey, fallback);
    return fallback;
  }

  async render(coin, timeframe = "24h", onStats = null) {
    if (!this.container || !coin) return;
    const tf = TIMEFRAME_API[timeframe] ? timeframe : "24h";
    const points = await this.loadSeries(coin, tf);
    if (points.length < 2) return;

    const first = points[0].p;
    const last = points[points.length - 1].p;
    const netChange = first > 0 ? ((last - first) / first) * 100 : 0;
    const isPositive = netChange >= 0;
    const strokeColor = isPositive ? "#10b981" : "#ef4444";

    if (onStats) {
      onStats({ netChange, isPositive, timeframe: tf });
    }

    const width = 800;
    const height = 300;
    const pad = { top: 24, right: 18, bottom: 28, left: 68 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const prices = points.map((pt) => pt.p);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const span = maxP - minP || Math.max(maxP * 0.02, 0.01);

    const coords = points.map((pt, idx) => {
      const x = pad.left + (idx / (points.length - 1)) * plotW;
      const y = pad.top + (1 - (pt.p - minP) / span) * plotH;
      return { x, y, ...pt };
    });

    this.container.innerHTML = "";

    const wrap = document.createElement("div");
    wrap.className = "price-chart";

    const metaBar = document.createElement("div");
    metaBar.className = "price-chart__meta";
    const tfLabel = document.createElement("span");
    tfLabel.className = "price-chart__period";
    tfLabel.textContent = `${tf.toUpperCase()} Change`;
    const deltaEl = document.createElement("span");
    deltaEl.className = `price-chart__delta ${isPositive ? "price-chart__delta--up" : "price-chart__delta--down"}`;
    deltaEl.textContent = formatPercent(netChange);
    metaBar.append(tfLabel, deltaEl);

    const svg = createSvgEl("svg", {
      class: "price-chart__svg",
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": `${coin.name} ${tf.toUpperCase()} price chart`
    });

    const gradId = `chart-grad-${coin.id}-${tf}`;
    const defs = createSvgEl("defs");
    const grad = createSvgEl("linearGradient", { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.append(
      createSvgEl("stop", { offset: "0%", "stop-color": strokeColor, "stop-opacity": "0.24" }),
      createSvgEl("stop", { offset: "100%", "stop-color": strokeColor, "stop-opacity": "0" })
    );
    defs.appendChild(grad);
    svg.appendChild(defs);

    const gridSteps = 4;
    for (let i = 0; i <= gridSteps; i += 1) {
      const y = pad.top + (i / gridSteps) * plotH;
      const val = maxP - (i / gridSteps) * span;
      svg.appendChild(
        createSvgEl("line", {
          x1: pad.left,
          y1: y.toFixed(1),
          x2: width - pad.right,
          y2: y.toFixed(1),
          class: "price-chart__gridline"
        })
      );
      const label = createSvgEl("text", {
        x: pad.left - 8,
        y: (y + 4).toFixed(1),
        "text-anchor": "end",
        class: "price-chart__axis"
      });
      label.textContent = formatCurrency(val);
      svg.appendChild(label);
    }

    const lineD = coords.map((c, idx) => `${idx === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const areaD = `${lineD} L${coords[coords.length - 1].x.toFixed(1)},${(pad.top + plotH).toFixed(1)} L${coords[0].x.toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`;

    svg.appendChild(createSvgEl("path", { d: areaD, fill: `url(#${gradId})` }));
    svg.appendChild(
      createSvgEl("path", {
        d: lineD,
        fill: "none",
        stroke: strokeColor,
        "stroke-width": "2.2",
        "stroke-linejoin": "round",
        "stroke-linecap": "round"
      })
    );

    const crosshair = createSvgEl("line", {
      x1: 0,
      y1: pad.top,
      x2: 0,
      y2: pad.top + plotH,
      class: "price-chart__crosshair",
      visibility: "hidden"
    });
    const dot = createSvgEl("circle", {
      cx: 0,
      cy: 0,
      r: 4.5,
      fill: strokeColor,
      stroke: "#0b111d",
      "stroke-width": "2",
      visibility: "hidden"
    });
    svg.append(crosshair, dot);

    const tooltip = document.createElement("div");
    tooltip.className = "price-chart__tooltip";
    tooltip.hidden = true;

    const dateFmt = TIMEFRAME_API[tf].dateFmt;

    const showPoint = (clientX) => {
      const rect = svg.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * width;
      const ratio = Math.min(1, Math.max(0, (relX - pad.left) / plotW));
      const idx = Math.round(ratio * (coords.length - 1));
      const pt = coords[idx];
      if (!pt) return;

      crosshair.setAttribute("x1", pt.x.toFixed(1));
      crosshair.setAttribute("x2", pt.x.toFixed(1));
      crosshair.setAttribute("visibility", "visible");

      dot.setAttribute("cx", pt.x.toFixed(1));
      dot.setAttribute("cy", pt.y.toFixed(1));
      dot.setAttribute("visibility", "visible");

      tooltip.hidden = false;
      tooltip.textContent = `${formatCurrency(pt.p)} · ${dayjs(pt.t).format(dateFmt)}`;
      const leftPct = (pt.x / width) * 100;
      tooltip.style.left = `${Math.min(78, Math.max(12, leftPct))}%`;
    };

    const hidePoint = () => {
      crosshair.setAttribute("visibility", "hidden");
      dot.setAttribute("visibility", "hidden");
      tooltip.hidden = true;
    };

    svg.addEventListener("mousemove", (e) => showPoint(e.clientX));
    svg.addEventListener("mouseleave", hidePoint);
    svg.addEventListener("touchmove", (e) => {
      if (e.touches[0]) showPoint(e.touches[0].clientX);
    }, { passive: true });
    svg.addEventListener("touchend", hidePoint);

    wrap.append(metaBar, svg, tooltip);
    this.container.appendChild(wrap);
  }
}
