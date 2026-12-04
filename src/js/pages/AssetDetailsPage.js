import dayjs from "dayjs";
import { formatCompact, formatCurrency, formatPercent } from "../core/format.js";
import { PriceChart } from "../components/PriceChart.js";
import { ListView } from "../components/ListView.js";
import { toast } from "../components/Toast.js";
import { HashRouter } from "../router.js";

export class AssetDetailsPage {
  constructor(service, lifecycle) {
    this.service = service;
    this.lifecycle = lifecycle;
    this.rootEl = document.querySelector(".asset-details");
    this.chartFigure = document.querySelector(".chart-card__figure");
    this.txBodyEl = document.querySelector("[data-role='asset-tx-body']");
    this.chart = new PriceChart(this.chartFigure);
    this.txView = new ListView(this.txBodyEl);
    this.router = new HashRouter();
    this.coin = null;
    this.usdt = null;
    this.side = "Buy";
    this.timeframe = "24h";
  }

  init() {
    if (!this.rootEl) return;
    this.bindTabs();
    this.bindTimeframes();
    this.bindForm();
    this.bindWatchlist();

    window.addEventListener("tx-lifecycle-update", () => {
      if (this.coin) {
        this.loadCoin(this.coin.id, true);
      }
    });

    const loadById = (id) => this.loadCoin(Number(id) || 1);

    this.router
      .on("/item/:id", ({ routeParams }) => loadById(routeParams.id))
      .on("*", () => {
        const queryId = new URLSearchParams(window.location.search).get("id");
        loadById(queryId || 1);
      })
      .start();
  }

  async loadCoin(id, forceRefresh = false) {
    try {
      const [coin, usdt, allTx] = await Promise.all([
        this.service.getCoinById(id, forceRefresh),
        this.service.getUsdtCoin(forceRefresh),
        this.service.getTransactions(forceRefresh)
      ]);
      this.coin = coin;
      this.usdt = usdt;
      this.renderCoin();
      await this.chart.render(this.coin, this.timeframe);
      if (this.txBodyEl) {
        const related = allTx.filter((tx) => Number(tx.coinId) === Number(this.coin.id));
        this.txView.renderTransactions(related.slice(0, 6));
      }
    } catch {
      toast.show("Failed to load asset details.", "error");
    }
  }

  renderCoin() {
    if (!this.coin) return;
    const { coin } = this;

    document.title = `Crypto Track — ${coin.name} Details`;

    const nameEl = document.querySelector(".asset-details__name");
    const tickerEl = document.querySelector(".asset-details__ticker");
    const priceEl = document.querySelector(".asset-details__price");
    const badgeEl = document.querySelector(".asset-details__badge");
    const iconPicture = document.querySelector(".asset-details__icon");

    if (nameEl) nameEl.textContent = coin.name;
    if (tickerEl) tickerEl.textContent = coin.symbol;
    if (priceEl) {
      priceEl.textContent = formatCurrency(coin.price);
      priceEl.setAttribute("content", String(coin.price));
    }

    if (badgeEl) {
      const positive = coin.change24h >= 0;
      badgeEl.textContent = formatPercent(coin.change24h);
      badgeEl.classList.toggle("asset-details__badge--positive", positive);
      badgeEl.classList.toggle("asset-details__badge--negative", !positive);
    }

    if (iconPicture) {
      const source = iconPicture.querySelector("source");
      const img = iconPicture.querySelector("img");
      const iconName = coin.icon || coin.symbol.toLowerCase();
      if (source) source.srcset = `./images/${iconName}.webp`;
      if (img) {
        img.src = `./images/${iconName}.png`;
        img.alt = `${coin.name} logo`;
      }
    }

    const statValues = document.querySelectorAll(".market-stats__value");
    if (statValues.length >= 4) {
      statValues[0].textContent = formatCompact(coin.marketCap);
      statValues[1].textContent = formatCompact(coin.volume24h);
      statValues[2].textContent = formatCurrency(coin.ath);
      statValues[3].textContent = coin.supply;
    }

    const watchBtn = document.querySelector("[data-role='details-watchlist']");
    if (watchBtn) {
      const active = Boolean(coin.inWatchlist);
      watchBtn.classList.toggle("watchlist-btn--active", active);
      watchBtn.setAttribute("aria-pressed", String(active));
      watchBtn.textContent = active ? "★ Watchlisted" : "☆ Watchlist";
    }

    this.updateBalancesDisplay();
    this.updateTradeLabels();
    this.recalculateReceive();
  }

  updateBalancesDisplay() {
    const usdtEl = document.querySelector("[data-role='usdt-balance']");
    const coinEl = document.querySelector("[data-role='coin-balance']");
    if (usdtEl) {
      const bal = this.usdt ? this.usdt.holdings : 0;
      usdtEl.textContent = `${bal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT`;
    }
    if (coinEl && this.coin) {
      coinEl.textContent = `${this.coin.holdings} ${this.coin.symbol}`;
    }
  }

  updateTradeLabels() {
    if (!this.coin) return;
    const submitBtn = document.querySelector(".trade-widget__submit");
    const payLabel = document.querySelector("label[for='pay-amount']");
    const receiveLabel = document.querySelector("label[for='receive-amount']");
    if (submitBtn) {
      submitBtn.textContent = `${this.side} ${this.coin.name}`;
    }
    if (payLabel) {
      payLabel.textContent = this.side === "Buy" ? "Order Total (USDT)" : "Sell Value (USDT)";
    }
    if (receiveLabel) {
      receiveLabel.textContent =
        this.side === "Buy"
          ? `You receive (${this.coin.symbol})`
          : `You sell (${this.coin.symbol})`;
    }
  }

  recalculateReceive() {
    if (!this.coin) return;
    const payInput = document.getElementById("pay-amount");
    const receiveInput = document.getElementById("receive-amount");
    if (!payInput || !receiveInput) return;

    const numeric = Number(String(payInput.value).replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      receiveInput.value = `0 ${this.coin.symbol}`;
      return;
    }

    const qty = numeric / this.coin.price;
    receiveInput.value = `${qty.toFixed(qty < 1 ? 6 : 4)} ${this.coin.symbol}`;
  }

  bindTabs() {
    const tabs = [...document.querySelectorAll(".trade-widget__tab")];
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        this.side = tab.textContent.trim().toLowerCase().includes("sell") ? "Sell" : "Buy";
        tabs.forEach((t) => {
          const isCurrent = t === tab;
          t.classList.toggle("trade-widget__tab--active", isCurrent);
          t.setAttribute("aria-selected", String(isCurrent));
        });
        const errorEl = document.querySelector("[data-role='trade-error']");
        if (errorEl) errorEl.textContent = "";
        this.updateTradeLabels();
      });
    });
  }

  bindTimeframes() {
    const buttons = [...document.querySelectorAll(".timeframe-btn")];
    buttons.forEach((btn) => {
      btn.addEventListener("click", async () => {
        const tf = (btn.dataset.tf || btn.textContent.trim()).toLowerCase();
        this.timeframe = tf;
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("timeframe-btn--active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        if (this.coin) {
          await this.chart.render(this.coin, this.timeframe);
        }
      });
    });
  }

  bindWatchlist() {
    const watchBtn = document.querySelector("[data-role='details-watchlist']");
    if (!watchBtn) return;

    watchBtn.addEventListener("click", async () => {
      if (!this.coin) return;
      const prev = Boolean(this.coin.inWatchlist);
      const next = !prev;

      this.coin.inWatchlist = next;
      watchBtn.classList.toggle("watchlist-btn--active", next);
      watchBtn.setAttribute("aria-pressed", String(next));
      watchBtn.textContent = next ? "★ Watchlisted" : "☆ Watchlist";

      try {
        await this.service.toggleWatchlist(this.coin.id, next);
        toast.show(
          next ? `${this.coin.name} added to Watchlist` : `${this.coin.name} removed from Watchlist`,
          "success"
        );
      } catch {
        this.coin.inWatchlist = prev;
        watchBtn.classList.toggle("watchlist-btn--active", prev);
        watchBtn.setAttribute("aria-pressed", String(prev));
        watchBtn.textContent = prev ? "★ Watchlisted" : "☆ Watchlist";
        toast.show("Failed to update watchlist. Reverted.", "error");
      }
    });
  }

  bindForm() {
    const form = document.querySelector(".trade-widget__form");
    const payInput = document.getElementById("pay-amount");
    const maxBtn = document.querySelector("[data-action='fill-max']");
    const errorEl = document.querySelector("[data-role='trade-error']");
    if (!form || !payInput) return;

    if (maxBtn) {
      maxBtn.addEventListener("click", () => {
        if (!this.coin) return;
        const maxUsd =
          this.side === "Buy"
            ? this.usdt ? this.usdt.holdings : 0
            : this.coin.holdings * this.coin.price;
        payInput.value = maxUsd.toFixed(2);
        if (errorEl) errorEl.textContent = "";
        payInput.removeAttribute("aria-invalid");
        this.recalculateReceive();
      });
    }

    payInput.addEventListener("input", () => {
      if (errorEl) errorEl.textContent = "";
      payInput.removeAttribute("aria-invalid");
      this.recalculateReceive();
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!this.coin) return;

      const raw = payInput.value.trim();
      const amountUsd = Number(raw);
      const usdtBal = this.usdt ? this.usdt.holdings : 0;
      let errorMsg = "";

      if (this.coin.symbol === "USDT") {
        errorMsg = "Use Deposit USDT on the Dashboard to top up Tether.";
      } else if (!raw || !/^\d+(\.\d{1,2})?$/.test(raw)) {
        errorMsg = "Enter a valid numeric USDT amount (up to 2 decimals).";
      } else if (amountUsd < 10) {
        errorMsg = "Minimum order amount is 10 USDT.";
      } else if (this.side === "Buy" && amountUsd > usdtBal) {
        errorMsg = `Insufficient USDT balance (${usdtBal.toFixed(2)} USDT available).`;
      } else if (this.side === "Sell" && amountUsd / this.coin.price > this.coin.holdings) {
        errorMsg = `Insufficient ${this.coin.symbol} balance (${this.coin.holdings} ${this.coin.symbol} available).`;
      }

      if (errorMsg) {
        if (errorEl) errorEl.textContent = errorMsg;
        payInput.setAttribute("aria-invalid", "true");
        payInput.focus();
        return;
      }

      const coinQty = amountUsd / this.coin.price;
      const submitBtn = form.querySelector(".trade-widget__submit");
      if (submitBtn) submitBtn.disabled = true;

      try {
        const { estimatedSec } = await this.lifecycle.submit({
          txPayload: {
            coinId: this.coin.id,
            type: this.side,
            asset: `${this.coin.name} (${this.coin.symbol})`,
            symbol: this.coin.symbol,
            icon: this.coin.icon,
            amount: `${coinQty.toFixed(coinQty < 1 ? 4 : 2)} ${this.coin.symbol}`,
            totalUsd: amountUsd,
            change: this.coin.change24h,
            timestamp: dayjs().toISOString()
          },
          settlement: {
            kind: this.side.toLowerCase(),
            coinId: this.coin.id,
            totalUsd: amountUsd,
            coinQty
          },
          summary: `${this.side} ${coinQty.toFixed(4)} ${this.coin.symbol}`
        });
        toast.show(`Order submitted (pending ~${estimatedSec}s).`, "info");
      } catch {
        toast.show("Transaction failed. Please try again.", "error");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
}
