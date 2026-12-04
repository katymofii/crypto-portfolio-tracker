import dayjs from "dayjs";
import { ListView } from "../components/ListView.js";
import { actionModal } from "../components/ActionModal.js";
import { toast } from "../components/Toast.js";
import { downloadCsv } from "../core/exportCsv.js";
import { formatCurrency, formatPercent } from "../core/format.js";

export class DashboardPage {
  constructor(service, lifecycle) {
    this.service = service;
    this.lifecycle = lifecycle;
    this.cardsEl = document.querySelector(".portfolio__cards");
    this.txBodyEl = document.querySelector(".transactions__table tbody");
    this.amountEl = document.querySelector(".portfolio__amount");
    this.changeEl = document.querySelector(".portfolio__change");
    this.usdtEl = document.querySelector("[data-role='dashboard-usdt']");
    this.cardsView = new ListView(this.cardsEl);
    this.txView = new ListView(this.txBodyEl);
    this.coins = [];
    this.transactions = [];
    this.showAllTx = false;
  }

  async init() {
    if (!this.cardsEl || !this.txBodyEl) return;
    this.bindActions();
    window.addEventListener("tx-lifecycle-update", () => this.loadData(true));
    await this.loadData();
  }

  bindActions() {
    const depositBtn = document.querySelector("[data-action='deposit']");
    const transferBtn = document.querySelector("[data-action='transfer']");
    const exportBtn = document.querySelector("[data-action='export-tx-csv']");
    const viewAllBtn = document.querySelector("[data-action='toggle-all-tx']");

    if (depositBtn) {
      depositBtn.addEventListener("click", () => this.openDepositModal());
    }
    if (transferBtn) {
      transferBtn.addEventListener("click", () => this.openTransferModal());
    }
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        if (!this.transactions.length) {
          toast.show("No transactions to export.", "info");
          return;
        }
        downloadCsv(
          "crypto-track-transactions",
          ["ID", "Type", "Asset", "Amount", "Change %", "Status", "Timestamp"],
          this.transactions.map((tx) => [
            tx.id,
            tx.type,
            tx.asset,
            tx.amount,
            tx.change,
            tx.status,
            tx.timestamp
          ])
        );
        toast.show("Transactions exported to CSV.", "success");
      });
    }
    if (viewAllBtn) {
      viewAllBtn.addEventListener("click", () => {
        this.showAllTx = !this.showAllTx;
        viewAllBtn.textContent = this.showAllTx ? "Show Less" : "View All";
        this.renderTransactions();
      });
    }
  }

  openDepositModal() {
    const usdt = this.coins.find((c) => c.symbol === "USDT");
    const form = document.createElement("form");
    form.className = "modal-form";
    form.noValidate = true;

    const info = document.createElement("p");
    info.className = "modal-form__hint";
    info.textContent = `Current USDT Balance: ${usdt ? usdt.holdings.toFixed(2) : "0.00"} USDT`;

    const field = document.createElement("div");
    field.className = "form-field";

    const label = document.createElement("label");
    label.className = "form-field__label";
    label.htmlFor = "deposit-amount";
    label.textContent = "Deposit Amount (USDT)";

    const input = document.createElement("input");
    input.className = "input";
    input.id = "deposit-amount";
    input.type = "text";
    input.inputMode = "decimal";
    input.required = true;
    input.value = "500";
    input.placeholder = "10 - 100000";

    const errEl = document.createElement("p");
    errEl.className = "form-field__error";
    errEl.setAttribute("role", "alert");

    field.append(label, input, errEl);

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "button button--primary";
    submit.textContent = "Deposit USDT";

    form.append(info, field, submit);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const raw = input.value.trim();
      const amount = Number(raw);
      if (!raw || !/^\d+(\.\d{1,2})?$/.test(raw) || amount < 10 || amount > 100000) {
        errEl.textContent = "Enter a valid amount between 10 and 100,000 USDT.";
        input.setAttribute("aria-invalid", "true");
        return;
      }

      submit.disabled = true;
      try {
        const { estimatedSec } = await this.lifecycle.submit({
          txPayload: {
            coinId: usdt ? usdt.id : 3,
            type: "Deposit",
            asset: "Tether (USDT)",
            symbol: "USDT",
            icon: "usdt",
            amount: `${amount.toFixed(2)} USDT`,
            totalUsd: amount,
            change: 0.01,
            timestamp: dayjs().toISOString()
          },
          settlement: { kind: "deposit", coinId: usdt ? usdt.id : 3, totalUsd: amount },
          summary: `Deposit ${amount.toFixed(2)} USDT`
        });
        actionModal.close();
        toast.show(`Deposit submitted (pending ~${estimatedSec}s).`, "info");
      } catch {
        errEl.textContent = "Could not submit deposit.";
        submit.disabled = false;
      }
    });

    actionModal.open({ title: "Deposit / Top Up USDT", bodyEl: form });
  }

  openTransferModal() {
    const owned = this.coins.filter((c) => c.holdings > 0);
    const form = document.createElement("form");
    form.className = "modal-form";
    form.noValidate = true;

    const coinField = document.createElement("div");
    coinField.className = "form-field";
    const coinLabel = document.createElement("label");
    coinLabel.className = "form-field__label";
    coinLabel.htmlFor = "transfer-coin";
    coinLabel.textContent = "Asset";
    const coinSelect = document.createElement("select");
    coinSelect.className = "form-field__select input";
    coinSelect.id = "transfer-coin";
    owned.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = String(c.id);
      opt.textContent = `${c.name} (${c.holdings} ${c.symbol})`;
      coinSelect.appendChild(opt);
    });
    coinField.append(coinLabel, coinSelect);

    const addrField = document.createElement("div");
    addrField.className = "form-field";
    const addrLabel = document.createElement("label");
    addrLabel.className = "form-field__label";
    addrLabel.htmlFor = "transfer-address";
    addrLabel.textContent = "Recipient Wallet Address";
    const addrInput = document.createElement("input");
    addrInput.className = "input";
    addrInput.id = "transfer-address";
    addrInput.type = "text";
    addrInput.required = true;
    addrInput.placeholder = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
    const addrErr = document.createElement("p");
    addrErr.className = "form-field__error";
    addrErr.setAttribute("role", "alert");
    addrField.append(addrLabel, addrInput, addrErr);

    const amtField = document.createElement("div");
    amtField.className = "form-field";
    const amtHeader = document.createElement("div");
    amtHeader.className = "trade-field-header";
    const amtLabel = document.createElement("label");
    amtLabel.className = "form-field__label";
    amtLabel.htmlFor = "transfer-amount";
    amtLabel.textContent = "Amount";
    const maxBtn = document.createElement("button");
    maxBtn.type = "button";
    maxBtn.className = "max-btn";
    maxBtn.textContent = "Max";
    amtHeader.append(amtLabel, maxBtn);

    const amtInput = document.createElement("input");
    amtInput.className = "input";
    amtInput.id = "transfer-amount";
    amtInput.type = "text";
    amtInput.inputMode = "decimal";
    amtInput.required = true;
    amtInput.placeholder = "0.00";
    const amtErr = document.createElement("p");
    amtErr.className = "form-field__error";
    amtErr.setAttribute("role", "alert");
    amtField.append(amtHeader, amtInput, amtErr);

    maxBtn.addEventListener("click", () => {
      const selected = owned.find((c) => Number(c.id) === Number(coinSelect.value));
      if (selected) amtInput.value = String(selected.holdings);
    });

    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "button button--primary";
    submit.textContent = "Confirm Transfer";

    form.append(coinField, addrField, amtField, submit);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      addrErr.textContent = "";
      amtErr.textContent = "";
      const selected = owned.find((c) => Number(c.id) === Number(coinSelect.value));
      const addr = addrInput.value.trim();
      const qty = Number(amtInput.value.trim());

      if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
        addrErr.textContent = "Enter a valid 42-character 0x wallet address.";
        addrInput.setAttribute("aria-invalid", "true");
        return;
      }
      addrInput.removeAttribute("aria-invalid");

      if (!selected || !Number.isFinite(qty) || qty <= 0) {
        amtErr.textContent = "Enter a valid positive token amount.";
        amtInput.setAttribute("aria-invalid", "true");
        return;
      }
      if (qty > selected.holdings) {
        amtErr.textContent = `Insufficient ${selected.symbol} balance (${selected.holdings} available).`;
        amtInput.setAttribute("aria-invalid", "true");
        return;
      }
      amtInput.removeAttribute("aria-invalid");

      submit.disabled = true;
      try {
        const { estimatedSec } = await this.lifecycle.submit({
          txPayload: {
            coinId: selected.id,
            type: "Transfer",
            asset: `${selected.name} (${selected.symbol})`,
            symbol: selected.symbol,
            icon: selected.icon,
            amount: `${qty.toFixed(qty < 1 ? 4 : 2)} ${selected.symbol}`,
            totalUsd: Number((qty * selected.price).toFixed(2)),
            change: selected.change24h,
            timestamp: dayjs().toISOString()
          },
          settlement: { kind: "transfer", coinId: selected.id, coinQty: qty },
          summary: `Transfer ${qty} ${selected.symbol}`
        });
        actionModal.close();
        toast.show(`Transfer broadcast (pending ~${estimatedSec}s).`, "info");
      } catch {
        amtErr.textContent = "Could not submit transfer.";
        submit.disabled = false;
      }
    });

    actionModal.open({ title: "Transfer / Withdraw Asset", bodyEl: form });
  }

  async loadData(forceRefresh = false) {
    if (!this.coins.length) {
      this.cardsView.renderLoading("Loading portfolio assets...");
      this.txView.renderLoading("Loading recent transactions...", true, 7);
    }

    try {
      const [coins, transactions] = await Promise.all([
        this.service.getCoins(forceRefresh),
        this.service.getTransactions(forceRefresh)
      ]);

      this.coins = coins;
      this.transactions = transactions;
      this.updateSummary(coins);

      const topCoins = [...coins]
        .filter((c) => c.symbol !== "USDT")
        .sort((a, b) => b.holdings * b.price - a.holdings * a.price || a.rank - b.rank)
        .slice(0, 4);

      this.cardsView.renderCoinCards(topCoins);
      this.renderTransactions();
    } catch {
      const retry = () => this.loadData(true);
      this.cardsView.renderError("Could not load portfolio assets.", retry);
      this.txView.renderError("Could not load transactions.", retry, true, 7);
    }
  }

  renderTransactions() {
    const slice = this.showAllTx ? this.transactions : this.transactions.slice(0, 6);
    this.txView.renderTransactions(slice);
  }

  updateSummary(coins) {
    let totalBalance = 0;
    let totalDelta = 0;

    coins.forEach((coin) => {
      const val = coin.holdings * coin.price;
      totalBalance += val;
      totalDelta += val * (coin.change24h / 100);
    });

    const pct = totalBalance > 0 ? (totalDelta / totalBalance) * 100 : 0;

    if (this.amountEl) {
      this.amountEl.textContent = formatCurrency(totalBalance);
    }

    if (this.changeEl) {
      const sign = totalDelta >= 0 ? "+" : "";
      this.changeEl.textContent = `${sign}${formatCurrency(totalDelta)} (${formatPercent(pct)})`;
      this.changeEl.classList.toggle("portfolio__change--positive", totalDelta >= 0);
      this.changeEl.classList.toggle("portfolio__change--negative", totalDelta < 0);
    }

    const usdt = coins.find((c) => c.symbol === "USDT");
    if (this.usdtEl && usdt) {
      this.usdtEl.textContent = `Available: ${usdt.holdings.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })} USDT`;
    }
  }
}
