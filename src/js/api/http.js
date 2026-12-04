import axios from "axios";

const FALLBACK_KEY = "crypto-track-fallback-db";
const isLocalHost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");

export const api = axios.create({
  baseURL: "http://localhost:3000",
  timeout: 4000
});

let fallbackActive = !isLocalHost;

async function loadFallbackDb() {
  const cached = localStorage.getItem(FALLBACK_KEY);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch {
      localStorage.removeItem(FALLBACK_KEY);
    }
  }
  const res = await axios.get("./db.json");
  localStorage.setItem(FALLBACK_KEY, JSON.stringify(res.data));
  return res.data;
}

function saveFallbackDb(db) {
  localStorage.setItem(FALLBACK_KEY, JSON.stringify(db));
}

function parsePath(url) {
  const clean = url.split("?")[0].replace(/^\/+/, "");
  const parts = clean.split("/");
  return { collection: parts[0], id: parts[1] ? Number(parts[1]) : null };
}

async function fallbackRequest(method, url, payload) {
  const db = await loadFallbackDb();
  const { collection, id } = parsePath(url);
  const list = db[collection] || [];

  if (method === "get") {
    if (id !== null) {
      const found = list.find((item) => Number(item.id) === id);
      if (!found) {
        throw new Error("Item not found");
      }
      return { data: found };
    }
    return { data: list };
  }

  if (method === "post") {
    const maxId = list.reduce((acc, item) => Math.max(acc, Number(item.id) || 0), 0);
    const created = { id: maxId + 1, ...payload };
    db[collection] = [...list, created];
    saveFallbackDb(db);
    return { data: created };
  }

  if (method === "patch" && id !== null) {
    const idx = list.findIndex((item) => Number(item.id) === id);
    if (idx === -1) {
      throw new Error("Item not found");
    }
    const updated = { ...list[idx], ...payload };
    db[collection][idx] = updated;
    saveFallbackDb(db);
    return { data: updated };
  }

  if (method === "delete" && id !== null) {
    db[collection] = list.filter((item) => Number(item.id) !== id);
    saveFallbackDb(db);
    return { data: {} };
  }

  throw new Error("Unsupported fallback operation");
}

export async function request(method, url, data = null, config = {}) {
  if (fallbackActive) {
    return fallbackRequest(method, url, data);
  }
  try {
    return await api.request({ method, url, data, ...config });
  } catch (err) {
    const isNetworkError = !err.response;
    if (isNetworkError && method === "get") {
      fallbackActive = true;
      return fallbackRequest(method, url, data);
    }
    throw err;
  }
}
