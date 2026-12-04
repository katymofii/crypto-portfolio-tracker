import {
  formatCompact,
  formatCurrency,
  formatPercent,
  formatTimestamp
} from "../core/format.js";

export function createCoinGraphic(iconName, name, symbol, size, className = "") {
  const safeIcon = (iconName || symbol || "btc").toLowerCase();
  const picture = document.createElement("picture");
  if (className) picture.className = className;

  const source = document.createElement("source");
  source.srcset = `./images/${safeIcon}.webp`;
  source.type = "image/webp";

  const img = document.createElement("img");
  img.src = `./images/${safeIcon}.png`;
  img.alt = `${name || symbol} logo`;
  img.width = size;
  img.height = size;
  img.setAttribute("itemprop", "image");

  picture.append(source, img);
  return picture;
}

export class ListView {
  constructor(container) {
    this.container = container;
  }

  renderLoading(message = "Loading market data...", isTable = false, colSpan = 7) {
    if (!this.container) return;
    this.container.innerHTML = "";
    const box = document.createElement("div");
    box.className = "state-box";
    box.setAttribute("role", "status");
    box.setAttribute("aria-live", "polite");

    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = message;
    box.append(spinner, text);

    if (isTable) {
      const tr = document.createElement("tr");
      tr.className = "table__row";
      const td = document.createElement("td");
      td.className = "table__cell state-cell";
      td.colSpan = colSpan;
      td.appendChild(box);
      tr.appendChild(td);
      this.container.appendChild(tr);
      return;
    }

    this.container.appendChild(box);
  }

  renderError(message, onRetry, isTable = false, colSpan = 7) {
    if (!this.container) return;
    this.container.innerHTML = "";

    const box = document.createElement("div");
    box.className = "state-box state-box--error";
    box.setAttribute("role", "alert");

    const text = document.createElement("p");
    text.textContent = message || "Failed to load data.";
    box.appendChild(text);

    if (onRetry) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "button button--secondary";
      btn.textContent = "Retry";
      btn.addEventListener("click", onRetry);
      box.appendChild(btn);
    }

    if (isTable) {
      const tr = document.createElement("tr");
      tr.className = "table__row";
      const td = document.createElement("td");
      td.className = "table__cell state-cell";
      td.colSpan = colSpan;
      td.appendChild(box);
      tr.appendChild(td);
      this.container.appendChild(tr);
      return;
    }

    this.container.appendChild(box);
  }

  renderEmpty(message, isTable = false, colSpan = 7) {
    if (!this.container) return;
    this.container.innerHTML = "";
    const box = document.createElement("div");
    box.className = "state-box";
    box.textContent = message;

    if (isTable) {
      const tr = document.createElement("tr");
      tr.className = "table__row";
      const td = document.createElement("td");
      td.className = "table__cell state-cell";
      td.colSpan = colSpan;
      td.appendChild(box);
      tr.appendChild(td);
      this.container.appendChild(tr);
      return;
    }

    this.container.appendChild(box);
  }

  renderCoinCards(coins) {
    if (!this.container) return;
    this.container.innerHTML = "";
    const frag = document.createDocumentFragment();

    coins.forEach((coin) => {
      const targetHref = `./assets.html#/list?q=${encodeURIComponent(coin.symbol)}`;
      const card = document.createElement("article");
      card.className = "coin-card coin-card--clickable";
      card.setAttribute("itemscope", "");
      card.setAttribute("itemtype", "https://schema.org/Product");
      card.addEventListener("click", (e) => {
        if (!e.target.closest("a")) {
          window.location.href = targetHref;
        }
      });

      const header = document.createElement("header");
      header.className = "coin-card__header";

      const graphic = createCoinGraphic(coin.icon, coin.name, coin.symbol, 34, "coin-card__icon");

      const titleGroup = document.createElement("div");
      titleGroup.className = "coin-card__title-group";

      const h3 = document.createElement("h3");
      h3.className = "coin-card__name";
      h3.setAttribute("itemprop", "name");

      const link = document.createElement("a");
      link.className = "coin-card__link";
      link.href = targetHref;
      link.textContent = coin.name;
      h3.appendChild(link);

      const ticker = document.createElement("span");
      ticker.className = "coin-card__ticker";
      ticker.setAttribute("itemprop", "sku");
      ticker.textContent = coin.symbol;
      titleGroup.append(h3, ticker);

      const badge = document.createElement("span");
      const trend = coin.change24h >= 0 ? "up" : "down";
      badge.className = `coin-card__badge coin-card__badge--${trend}`;
      badge.textContent = formatPercent(coin.change24h);

      header.append(graphic, titleGroup, badge);

      const body = document.createElement("div");
      body.className = "coin-card__body";
      body.setAttribute("itemprop", "offers");
      body.setAttribute("itemscope", "");
      body.setAttribute("itemtype", "https://schema.org/Offer");

      const meta = document.createElement("meta");
      meta.setAttribute("itemprop", "priceCurrency");
      meta.content = "USD";

      const holdingValue = coin.holdings * coin.price;
      const valueEl = document.createElement("p");
      valueEl.className = "coin-card__value";
      valueEl.setAttribute("itemprop", "price");
      valueEl.setAttribute("content", holdingValue.toFixed(2));
      valueEl.textContent = formatCurrency(holdingValue);

      const amountEl = document.createElement("p");
      amountEl.className = "coin-card__amount";
      amountEl.textContent = `${coin.holdings} ${coin.symbol}`;

      body.append(meta, valueEl, amountEl);
      card.append(header, body);
      frag.appendChild(card);
    });

    this.container.appendChild(frag);
  }

  renderTransactions(transactions) {
    if (!this.container) return;
    if (!transactions.length) {
      this.renderEmpty("No transactions yet.", true, 7);
      return;
    }

    this.container.innerHTML = "";
    const frag = document.createDocumentFragment();

    transactions.forEach((tx) => {
      const tr = document.createElement("tr");
      tr.className = "table__row";

      const typeTd = document.createElement("td");
      typeTd.className = "table__cell";
      typeTd.textContent = tx.type;

      const assetTd = document.createElement("td");
      assetTd.className = "table__cell";
      const assetWrap = document.createElement("div");
      assetWrap.className = "table__coin-link";
      const iconKey = tx.icon || (tx.symbol ? tx.symbol.toLowerCase() : "btc");
      const graphic = createCoinGraphic(iconKey, tx.asset, tx.symbol, 24);
      const assetName = document.createElement("span");
      assetName.textContent = tx.asset;
      assetWrap.append(graphic, assetName);
      assetTd.appendChild(assetWrap);

      const amountTd = document.createElement("td");
      amountTd.className = "table__cell";
      amountTd.textContent = tx.amount;

      const changeTd = document.createElement("td");
      const changeVal = Number(tx.change) || 0;
      changeTd.className = `table__cell ${changeVal >= 0 ? "table__cell--positive" : "table__cell--negative"}`;
      changeTd.textContent = formatPercent(changeVal);

      const statusTd = document.createElement("td");
      statusTd.className = "table__cell";
      const normalized = String(tx.status || "completed").toLowerCase();
      const statusBadge = document.createElement("span");
      if (normalized === "pending") {
        statusBadge.className = "status-badge status-badge--pending";
        const miniSpin = document.createElement("span");
        miniSpin.className = "spinner spinner--xs";
        miniSpin.setAttribute("aria-hidden", "true");
        const label = document.createElement("span");
        label.textContent = "Pending";
        statusBadge.append(miniSpin, label);
      } else {
        statusBadge.className = "status-badge status-badge--completed";
        statusBadge.textContent = "Completed";
      }
      statusTd.appendChild(statusBadge);

      const timeTd = document.createElement("td");
      timeTd.className = "table__cell";
      const timeEl = document.createElement("time");
      timeEl.dateTime = tx.timestamp;
      timeEl.textContent = formatTimestamp(tx.timestamp);
      timeTd.appendChild(timeEl);

      const actionTd = document.createElement("td");
      actionTd.className = "table__cell";
      const detailsLink = document.createElement("a");
      detailsLink.className = "button button--small";
      detailsLink.href = `./asset-details.html#/item/${tx.coinId || 1}`;
      detailsLink.setAttribute("aria-label", `View ${tx.asset} transaction details`);
      detailsLink.textContent = "Details";
      actionTd.appendChild(detailsLink);

      tr.append(typeTd, assetTd, amountTd, changeTd, statusTd, timeTd, actionTd);
      frag.appendChild(tr);
    });

    this.container.appendChild(frag);
  }

  renderAssetRows(coins, { onToggleWatchlist } = {}) {
    if (!this.container) return;
    if (!coins.length) {
      this.renderEmpty("No coins match your search or filter.", true, 7);
      return;
    }

    this.container.innerHTML = "";
    const frag = document.createDocumentFragment();

    coins.forEach((coin) => {
      const tr = document.createElement("tr");
      tr.className = "table__row";

      const rankTd = document.createElement("td");
      rankTd.className = "table__cell";
      const rankWrap = document.createElement("div");
      rankWrap.className = "rank-cell";

      const watchBtn = document.createElement("button");
      watchBtn.type = "button";
      watchBtn.className = `watchlist-btn${coin.inWatchlist ? " watchlist-btn--active" : ""}`;
      watchBtn.setAttribute("aria-pressed", String(Boolean(coin.inWatchlist)));
      watchBtn.setAttribute("aria-label", `Toggle ${coin.name} watchlist`);
      watchBtn.textContent = coin.inWatchlist ? "★" : "☆";
      watchBtn.addEventListener("click", () => {
        if (onToggleWatchlist) onToggleWatchlist(coin, watchBtn);
      });

      const rankNum = document.createElement("span");
      rankNum.textContent = String(coin.rank);
      rankWrap.append(watchBtn, rankNum);
      rankTd.appendChild(rankWrap);

      const coinTd = document.createElement("td");
      coinTd.className = "table__cell";
      const coinLink = document.createElement("a");
      coinLink.className = "table__coin-link";
      coinLink.href = `./asset-details.html#/item/${coin.id}`;
      const graphic = createCoinGraphic(coin.icon, coin.name, coin.symbol, 28);
      const label = document.createElement("span");
      label.textContent = `${coin.name} (${coin.symbol})`;
      coinLink.append(graphic, label);
      coinTd.appendChild(coinLink);

      const priceTd = document.createElement("td");
      priceTd.className = "table__cell";
      priceTd.textContent = formatCurrency(coin.price);

      const changeTd = document.createElement("td");
      changeTd.className = `table__cell ${coin.change24h >= 0 ? "table__cell--positive" : "table__cell--negative"}`;
      changeTd.textContent = formatPercent(coin.change24h);

      const volumeTd = document.createElement("td");
      volumeTd.className = "table__cell";
      volumeTd.textContent = formatCompact(coin.volume24h);

      const holdingsTd = document.createElement("td");
      holdingsTd.className = "table__cell";
      const holdingValue = coin.holdings * coin.price;
      holdingsTd.textContent = `${formatCurrency(holdingValue)} (${coin.holdings} ${coin.symbol})`;

      const actionTd = document.createElement("td");
      actionTd.className = "table__cell";
      const tradeLink = document.createElement("a");
      tradeLink.className = "button button--primary";
      tradeLink.href = `./asset-details.html#/item/${coin.id}`;
      tradeLink.setAttribute("aria-label", `Trade ${coin.name}`);
      tradeLink.textContent = "Trade";
      actionTd.appendChild(tradeLink);

      tr.append(rankTd, coinTd, priceTd, changeTd, volumeTd, holdingsTd, actionTd);
      frag.appendChild(tr);
    });

    this.container.appendChild(frag);
  }
}
