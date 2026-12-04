import { request } from "../api/http.js";
import { endpoints } from "../api/endpoints.js";

const CACHE_STORAGE_KEY = "crypto-track-api-cache";
const DEFAULT_TTL = 60000;

export class ItemService {
  constructor(ttl = DEFAULT_TTL) {
    this.ttl = ttl;
    this.memoryCache = new Map();
    this.restoreCache();
  }

  restoreCache() {
    try {
      const raw = localStorage.getItem(CACHE_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const now = Date.now();
      Object.entries(parsed).forEach(([key, entry]) => {
        if (entry && now - entry.ts < this.ttl) {
          this.memoryCache.set(key, entry);
        }
      });
    } catch {
      localStorage.removeItem(CACHE_STORAGE_KEY);
    }
  }

  persistCache() {
    try {
      const obj = Object.fromEntries(this.memoryCache.entries());
      localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj));
    } catch {
      localStorage.removeItem(CACHE_STORAGE_KEY);
    }
  }

  getCached(key) {
    const entry = this.memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.ts >= this.ttl) {
      this.memoryCache.delete(key);
      return null;
    }
    return entry.data;
  }

  setCached(key, data) {
    this.memoryCache.set(key, { ts: Date.now(), data });
    this.persistCache();
  }

  invalidateCache(prefix = "") {
    if (!prefix) {
      this.memoryCache.clear();
    } else {
      for (const key of this.memoryCache.keys()) {
        if (key.startsWith(prefix)) {
          this.memoryCache.delete(key);
        }
      }
    }
    this.persistCache();
  }

  async getCoins(forceRefresh = false) {
    const key = endpoints.coins;
    if (!forceRefresh) {
      const cached = this.getCached(key);
      if (cached) return cached;
    }
    const res = await request("get", endpoints.coins);
    this.setCached(key, res.data);
    return res.data;
  }

  async getCoinById(id, forceRefresh = false) {
    const key = `${endpoints.coins}/${id}`;
    if (!forceRefresh) {
      const cached = this.getCached(key);
      if (cached) return cached;
    }
    const res = await request("get", key);
    this.setCached(key, res.data);
    return res.data;
  }

  async getUsdtCoin(forceRefresh = false) {
    const coins = await this.getCoins(forceRefresh);
    return coins.find((c) => c.symbol === "USDT") || null;
  }

  async getTransactions(forceRefresh = false) {
    const key = endpoints.transactions;
    if (!forceRefresh) {
      const cached = this.getCached(key);
      if (cached) return cached;
    }
    const res = await request("get", endpoints.transactions);
    const sorted = [...res.data].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    this.setCached(key, sorted);
    return sorted;
  }

  async toggleWatchlist(coinId, nextValue) {
    const res = await request("patch", `${endpoints.coins}/${coinId}`, {
      inWatchlist: nextValue
    });
    this.invalidateCache(endpoints.coins);
    return res.data;
  }

  async updateCoinHoldings(coinId, holdings) {
    const res = await request("patch", `${endpoints.coins}/${coinId}`, {
      holdings: Number(Math.max(0, holdings).toFixed(6))
    });
    this.invalidateCache(endpoints.coins);
    return res.data;
  }

  async createTransaction(tx) {
    const res = await request("post", endpoints.transactions, tx);
    this.invalidateCache(endpoints.transactions);
    return res.data;
  }

  async updateTransaction(txId, patch) {
    const res = await request("patch", `${endpoints.transactions}/${txId}`, patch);
    this.invalidateCache(endpoints.transactions);
    return res.data;
  }
}
