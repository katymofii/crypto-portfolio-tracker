import "../styles/main.scss";
import { ItemService } from "./services/ItemService.js";
import { TransactionLifecycle } from "./services/TransactionLifecycle.js";
import { DashboardPage } from "./pages/DashboardPage.js";
import { AssetsPage } from "./pages/AssetsPage.js";
import { AssetDetailsPage } from "./pages/AssetDetailsPage.js";
import { ProfilePage } from "./pages/ProfilePage.js";
import { applyTranslations } from "./core/i18n.js";
import { toast } from "./components/Toast.js";

const THEME_KEY = "crypto-track-theme";

function initTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);

  const darkModeToggle = document.getElementById("dark-mode");
  if (darkModeToggle) {
    darkModeToggle.checked = savedTheme === "dark";
    darkModeToggle.addEventListener("change", () => {
      const nextTheme = darkModeToggle.checked ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", nextTheme);
      localStorage.setItem(THEME_KEY, nextTheme);
    });
  }
}

function initHeaderConnect() {
  const btn = document.querySelector(".header__connect-btn");
  if (!btn) return;
  let connected = localStorage.getItem("crypto-track-wallet") === "connected";
  const updateLabel = () => {
    btn.textContent = connected ? "0x71C...9A4" : "Connect";
  };
  updateLabel();
  btn.addEventListener("click", () => {
    connected = !connected;
    localStorage.setItem("crypto-track-wallet", connected ? "connected" : "");
    updateLabel();
    toast.show(connected ? "Wallet connected (0x71C...9A4)" : "Wallet disconnected", "info");
  });
}

function bootstrap() {
  initTheme();
  applyTranslations();
  initHeaderConnect();

  const service = new ItemService();
  const lifecycle = new TransactionLifecycle(service);
  lifecycle.resumePending();

  if (document.querySelector(".portfolio")) {
    new DashboardPage(service, lifecycle).init();
  } else if (document.querySelector(".market")) {
    new AssetsPage(service).init();
  } else if (document.querySelector(".asset-details")) {
    new AssetDetailsPage(service, lifecycle).init();
  } else if (document.querySelector(".profile")) {
    new ProfilePage(service).init();
  }
}

bootstrap();
