import { toast } from "../components/Toast.js";

const PENDING_KEY = "crypto-track-pending-txs";

export class TransactionLifecycle {
  constructor(service) {
    this.service = service;
    this.timers = new Map();
  }

  readQueue() {
    try {
      const raw = localStorage.getItem(PENDING_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  writeQueue(list) {
    localStorage.setItem(PENDING_KEY, JSON.stringify(list));
  }

  notifyUpdate() {
    window.dispatchEvent(new CustomEvent("tx-lifecycle-update"));
  }

  async submit({ txPayload, settlement, summary }) {
    const delayMs = Math.floor(Math.random() * 28000) + 2000;
    const estimatedSec = Math.round(delayMs / 1000);
    const created = await this.service.createTransaction({
      ...txPayload,
      status: "pending",
      estimatedSec
    });

    const job = {
      txId: created.id,
      settleAt: Date.now() + delayMs,
      settlement,
      summary
    };

    const queue = this.readQueue();
    queue.push(job);
    this.writeQueue(queue);
    this.schedule(job);
    this.notifyUpdate();
    return { transaction: created, estimatedSec };
  }

  resumePending() {
    const queue = this.readQueue();
    queue.forEach((job) => this.schedule(job));
  }

  schedule(job) {
    if (this.timers.has(job.txId)) return;
    const remaining = Math.max(250, job.settleAt - Date.now());
    const timerId = window.setTimeout(() => {
      this.timers.delete(job.txId);
      this.finalize(job);
    }, remaining);
    this.timers.set(job.txId, timerId);
  }

  async finalize(job) {
    const remaining = this.readQueue().filter((item) => item.txId !== job.txId);
    this.writeQueue(remaining);

    try {
      const coins = await this.service.getCoins(true);
      const usdt = coins.find((c) => c.symbol === "USDT");
      const target = coins.find((c) => Number(c.id) === Number(job.settlement.coinId));

      if (job.settlement.kind === "buy" && usdt && target) {
        await Promise.all([
          this.service.updateCoinHoldings(usdt.id, usdt.holdings - job.settlement.totalUsd),
          this.service.updateCoinHoldings(target.id, target.holdings + job.settlement.coinQty)
        ]);
      } else if (job.settlement.kind === "sell" && usdt && target) {
        await Promise.all([
          this.service.updateCoinHoldings(target.id, target.holdings - job.settlement.coinQty),
          this.service.updateCoinHoldings(usdt.id, usdt.holdings + job.settlement.totalUsd)
        ]);
      } else if (job.settlement.kind === "deposit" && usdt) {
        await this.service.updateCoinHoldings(usdt.id, usdt.holdings + job.settlement.totalUsd);
      } else if (job.settlement.kind === "transfer" && target) {
        await this.service.updateCoinHoldings(target.id, target.holdings - job.settlement.coinQty);
      }

      await this.service.updateTransaction(job.txId, { status: "completed" });
      toast.show(`${job.summary} — Confirmed`, "success");
      this.notifyUpdate();
    } catch {
      toast.show(`Settlement failed for ${job.summary}.`, "error");
      this.notifyUpdate();
    }
  }
}
