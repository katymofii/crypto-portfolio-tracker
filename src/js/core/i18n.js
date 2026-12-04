const LANG_KEY = "crypto-track-lang";

const DICT = {
  en: {
    "brand.name": "Crypto Track",
    "nav.dashboard": "Dashboard",
    "nav.assets": "Assets",
    "nav.details": "Asset Details",
    "nav.profile": "Profile",
    "header.connect": "Connect",
    "footer.copyright": "© 2026 Crypto Track. All rights reserved.",
    "dashboard.title": "Portfolio Overview",
    "dashboard.totalBalance": "Total Balance",
    "dashboard.addTransaction": "+ Add Transaction",
    "dashboard.send": "Send",
    "dashboard.topAssets": "Top Assets",
    "dashboard.recentTransactions": "Recent Transactions",
    "assets.title": "All Coins",
    "filter.all": "All",
    "filter.gainers": "Gainers",
    "filter.losers": "Losers",
    "filter.watchlist": "Watchlist",
    "table.type": "Type",
    "table.asset": "Asset",
    "table.coin": "Coin",
    "table.price": "Price",
    "table.change24h": "24h Change",
    "table.volume24h": "24h Volume",
    "table.holdings": "Holdings",
    "table.amount": "Amount",
    "table.change": "Change",
    "table.status": "Status",
    "table.time": "Time",
    "table.action": "Action",
    "action.details": "Details",
    "action.trade": "Trade",
    "details.backToAssets": "← Back to Assets",
    "details.priceChart": "Price Chart",
    "details.marketStats": "Market Statistics",
    "trade.buy": "Buy",
    "trade.sell": "Sell",
    "trade.payWith": "Pay with (USD)",
    "trade.youReceive": "You receive",
    "stats.marketCap": "Market Cap",
    "stats.volume24h": "24h Trading Volume",
    "stats.ath": "All-Time High",
    "stats.supply": "Circulating Supply",
    "profile.title": "Account Settings",
    "profile.verified": "Verified Account",
    "profile.changeAvatar": "Change Avatar",
    "profile.logOut": "Log Out",
    "profile.preferences": "Preferences & Security",
    "profile.displayName": "Display Name",
    "profile.baseCurrency": "Base Currency",
    "profile.email": "Notification Email",
    "profile.language": "Interface Language",
    "profile.darkMode": "Dark Mode",
    "profile.saveChanges": "Save Changes"
  },
  uk: {
    "brand.name": "Crypto Track",
    "nav.dashboard": "Дашборд",
    "nav.assets": "Активи",
    "nav.details": "Деталі активу",
    "nav.profile": "Профіль",
    "header.connect": "Підключити",
    "footer.copyright": "© 2026 Crypto Track. Усі права захищено.",
    "dashboard.title": "Огляд портфеля",
    "dashboard.totalBalance": "Загальний баланс",
    "dashboard.addTransaction": "+ Додати транзакцію",
    "dashboard.send": "Надіслати",
    "dashboard.topAssets": "Топ активи",
    "dashboard.recentTransactions": "Останні транзакції",
    "assets.title": "Усі монети",
    "filter.all": "Усі",
    "filter.gainers": "Лідери росту",
    "filter.losers": "Падіння",
    "filter.watchlist": "Обране",
    "table.type": "Тип",
    "table.asset": "Актив",
    "table.coin": "Монета",
    "table.price": "Ціна",
    "table.change24h": "Зміна 24г",
    "table.volume24h": "Обсяг 24г",
    "table.holdings": "Баланс",
    "table.amount": "Кількість",
    "table.change": "Зміна",
    "table.status": "Статус",
    "table.time": "Час",
    "table.action": "Дія",
    "action.details": "Деталі",
    "action.trade": "Торгувати",
    "details.backToAssets": "← До активів",
    "details.priceChart": "Графік ціни",
    "details.marketStats": "Ринкова статистика",
    "trade.buy": "Купити",
    "trade.sell": "Продати",
    "trade.payWith": "Оплата (USD)",
    "trade.youReceive": "Отримаєте",
    "stats.marketCap": "Капіталізація",
    "stats.volume24h": "Обсяг за 24г",
    "stats.ath": "Історичний максимум",
    "stats.supply": "В обігу",
    "profile.title": "Налаштування акаунта",
    "profile.verified": "Підтверджений акаунт",
    "profile.changeAvatar": "Змінити аватар",
    "profile.logOut": "Вийти",
    "profile.preferences": "Налаштування та безпека",
    "profile.displayName": "Ім'я користувача",
    "profile.baseCurrency": "Базова валюта",
    "profile.email": "Email для сповіщень",
    "profile.language": "Мова інтерфейсу",
    "profile.darkMode": "Темна тема",
    "profile.saveChanges": "Зберегти зміни"
  }
};

export function getLanguage() {
  const saved = localStorage.getItem(LANG_KEY);
  return DICT[saved] ? saved : "en";
}

export function setLanguage(lang) {
  const valid = DICT[lang] ? lang : "en";
  localStorage.setItem(LANG_KEY, valid);
  applyTranslations(valid);
}

export function applyTranslations(lang = getLanguage()) {
  const table = DICT[lang] || DICT.en;
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    const key = node.getAttribute("data-i18n");
    if (table[key]) {
      node.textContent = table[key];
    }
  });
}
