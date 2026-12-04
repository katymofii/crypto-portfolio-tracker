import dayjs from "dayjs";

const CURRENCY_CONFIG = {
  USD: { symbol: "$", rate: 1 },
  EUR: { symbol: "€", rate: 0.92 },
  UAH: { symbol: "₴", rate: 41.5 }
};

export function getCurrencyPreference() {
  try {
    const saved = JSON.parse(localStorage.getItem("crypto-track-profile") || "{}");
    return CURRENCY_CONFIG[saved.baseCurrency] ? saved.baseCurrency : "USD";
  } catch {
    return "USD";
  }
}

export function formatCurrency(value, currencyCode = getCurrencyPreference()) {
  const cfg = CURRENCY_CONFIG[currencyCode] || CURRENCY_CONFIG.USD;
  const converted = Number(value) * cfg.rate;
  const decimals = Math.abs(converted) < 10 ? 2 : 2;
  const formatted = Math.abs(converted).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  const sign = converted < 0 ? "-" : "";
  return `${sign}${cfg.symbol}${formatted}`;
}

export function formatCompact(value, currencyCode = getCurrencyPreference()) {
  const cfg = CURRENCY_CONFIG[currencyCode] || CURRENCY_CONFIG.USD;
  const converted = Number(value) * cfg.rate;
  if (converted >= 1e12) return `${cfg.symbol}${(converted / 1e12).toFixed(2)} T`;
  if (converted >= 1e9) return `${cfg.symbol}${(converted / 1e9).toFixed(2)} B`;
  if (converted >= 1e6) return `${cfg.symbol}${(converted / 1e6).toFixed(2)} M`;
  return formatCurrency(value, currencyCode);
}

export function formatPercent(value) {
  const num = Number(value);
  const sign = num > 0 ? "+" : "";
  return `${sign}${num.toFixed(2)}%`;
}

export function formatTimestamp(isoString) {
  const parsed = dayjs(isoString);
  return parsed.isValid() ? parsed.format("DD.MM.YYYY / HH:mm:ss") : isoString;
}
