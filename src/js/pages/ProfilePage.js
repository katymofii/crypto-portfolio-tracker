import { getLanguage, setLanguage } from "../core/i18n.js";
import { toast } from "../components/Toast.js";

const PROFILE_KEY = "crypto-track-profile";
const WALLET_ADDRESS = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";

export class ProfilePage {
  constructor(service) {
    this.service = service;
    this.form = document.querySelector(".settings-card__form");
    this.nameInput = document.getElementById("display-name");
    this.currencySelect = document.getElementById("base-currency");
    this.emailInput = document.getElementById("notification-email");
    this.langSelect = document.getElementById("ui-language");
    this.darkToggle = document.getElementById("dark-mode");
    this.cardName = document.querySelector(".user-card__name");
    this.cardEmail = document.querySelector(".user-card__email");
  }

  init() {
    if (!this.form) return;
    this.hydrate();
    this.bindEvents();
  }

  readStored() {
    try {
      return JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  hydrate() {
    const saved = this.readStored();
    if (saved.displayName && this.nameInput) {
      this.nameInput.value = saved.displayName;
      if (this.cardName) this.cardName.textContent = saved.displayName;
    }
    if (saved.baseCurrency && this.currencySelect) {
      this.currencySelect.value = saved.baseCurrency;
    }
    if (saved.email && this.emailInput) {
      this.emailInput.value = saved.email;
      if (this.cardEmail) this.cardEmail.textContent = saved.email;
    }
    if (this.langSelect) {
      this.langSelect.value = getLanguage();
    }
  }

  setFieldError(fieldName, message) {
    const slot = document.querySelector(`[data-error-for='${fieldName}']`);
    if (slot) slot.textContent = message;
  }

  validate() {
    let valid = true;
    this.setFieldError("display-name", "");
    this.setFieldError("notification-email", "");

    const nameVal = this.nameInput ? this.nameInput.value.trim() : "";
    const emailVal = this.emailInput ? this.emailInput.value.trim() : "";

    if (nameVal.length < 2 || nameVal.length > 40 || !/^[A-Za-zА-Яа-яІіЇїЄє0-9\s'-]+$/.test(nameVal)) {
      this.setFieldError("display-name", "Name must be 2–40 valid characters.");
      if (this.nameInput) this.nameInput.setAttribute("aria-invalid", "true");
      valid = false;
    } else if (this.nameInput) {
      this.nameInput.removeAttribute("aria-invalid");
    }

    if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      this.setFieldError("notification-email", "Enter a valid email address.");
      if (this.emailInput) this.emailInput.setAttribute("aria-invalid", "true");
      valid = false;
    } else if (this.emailInput) {
      this.emailInput.removeAttribute("aria-invalid");
    }

    return valid;
  }

  bindEvents() {
    if (this.langSelect) {
      this.langSelect.addEventListener("change", (e) => {
        setLanguage(e.target.value);
        toast.show("Interface language updated.", "info");
      });
    }

    const copyBtn = document.querySelector("[data-action='copy-address']");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(WALLET_ADDRESS);
          toast.show("Wallet address copied to clipboard.", "success");
        } catch {
          toast.show(`Wallet: ${WALLET_ADDRESS}`, "info");
        }
      });
    }

    const clearCacheBtn = document.querySelector("[data-action='clear-cache']");
    if (clearCacheBtn) {
      clearCacheBtn.addEventListener("click", () => {
        if (this.service) this.service.invalidateCache();
        localStorage.removeItem("crypto-track-fallback-db");
        toast.show("API & local cache cleared.", "success");
      });
    }

    const avatarBtn = document.querySelector("[data-action='change-avatar']");
    if (avatarBtn) {
      avatarBtn.addEventListener("click", () => {
        const avatarEl = document.querySelector(".user-card__avatar");
        if (avatarEl) {
          avatarEl.classList.toggle("user-card__avatar--alt");
        }
        toast.show("Avatar frame style updated.", "info");
      });
    }

    const logOutBtn = document.querySelector("[data-action='log-out']");
    if (logOutBtn) {
      logOutBtn.addEventListener("click", () => {
        localStorage.removeItem("crypto-track-wallet");
        const connectBtn = document.querySelector(".header__connect-btn");
        if (connectBtn) connectBtn.textContent = "Connect";
        toast.show("Signed out of wallet session.", "info");
      });
    }

    this.form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!this.validate()) {
        toast.show("Please fix the highlighted fields.", "error");
        return;
      }

      const payload = {
        displayName: this.nameInput.value.trim(),
        baseCurrency: this.currencySelect ? this.currencySelect.value : "USD",
        email: this.emailInput.value.trim(),
        darkMode: this.darkToggle ? this.darkToggle.checked : true
      };

      localStorage.setItem(PROFILE_KEY, JSON.stringify(payload));
      if (this.cardName) this.cardName.textContent = payload.displayName;
      if (this.cardEmail) this.cardEmail.textContent = payload.email;
      toast.show("Profile settings saved.", "success");
    });
  }
}
