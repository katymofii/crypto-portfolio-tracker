import { ListView } from "../components/ListView.js";
import { Paginator } from "../components/Paginator.js";
import { toast } from "../components/Toast.js";
import { downloadCsv } from "../core/exportCsv.js";
import { HashRouter } from "../router.js";

const FILTER_MAP = ["all", "gainers", "losers", "watchlist"];

export class AssetsPage {
  constructor(service) {
    this.service = service;
    this.tbodyEl = document.querySelector(".market__table tbody");
    this.searchInput = document.getElementById("coin-search");
    this.searchForm = document.querySelector(".search-form");
    this.filterButtons = [...document.querySelectorAll(".filter-tab")];
    this.sortSelect = document.getElementById("coin-sort");
    this.paginationNav = document.querySelector(".pagination");

    this.listView = new ListView(this.tbodyEl);
    this.paginator = new Paginator(this.paginationNav, {
      pageSize: 6,
      onPageChange: (nextPage) => {
        this.state.page = nextPage;
        this.syncUrl();
        this.renderView();
      }
    });

    this.router = new HashRouter();
    this.coins = [];
    this.debounceTimer = null;
    this.state = {
      q: "",
      filter: "all",
      sort: "rank_asc",
      page: 1
    };
  }

  async init() {
    if (!this.tbodyEl) return;
    this.bindControls();
    this.setupRouter();
    window.addEventListener("tx-lifecycle-update", () => this.loadCoins(true));
    await this.loadCoins();
    this.router.start();
  }

  setupRouter() {
    const handleList = ({ params }) => {
      this.state.q = params.q || "";
      this.state.filter = FILTER_MAP.includes(params.filter) ? params.filter : "all";
      this.state.sort = params.sort || "rank_asc";
      this.state.page = Math.max(1, Number(params.page) || 1);
      this.syncControlsFromState();
      if (this.coins.length) {
        this.renderView();
      }
    };

    this.router
      .on("/list", handleList)
      .on("/", handleList)
      .on("/item/:id", ({ routeParams }) => {
        window.location.href = `./asset-details.html#/item/${routeParams.id}`;
      })
      .on("*", handleList);
  }

  syncUrl() {
    this.router.navigate(
      "/list",
      {
        q: this.state.q.trim(),
        filter: this.state.filter,
        sort: this.state.sort === "rank_asc" ? "" : this.state.sort,
        page: this.state.page
      },
      true
    );
  }

  syncControlsFromState() {
    if (this.searchInput && this.searchInput.value !== this.state.q) {
      this.searchInput.value = this.state.q;
    }
    if (this.sortSelect) {
      this.sortSelect.value = this.state.sort;
    }
    this.filterButtons.forEach((btn) => {
      const val = btn.dataset.filter || "all";
      const active = val === this.state.filter;
      btn.classList.toggle("filter-tab--active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  bindControls() {
    if (this.searchForm) {
      this.searchForm.addEventListener("submit", (e) => e.preventDefault());
    }

    if (this.searchInput) {
      this.searchInput.addEventListener("input", (e) => {
        window.clearTimeout(this.debounceTimer);
        this.debounceTimer = window.setTimeout(() => {
          this.state.q = e.target.value;
          this.state.page = 1;
          this.syncUrl();
          this.renderView();
        }, 180);
      });
    }

    this.filterButtons.forEach((btn, idx) => {
      if (!btn.dataset.filter) {
        btn.dataset.filter = FILTER_MAP[idx] || "all";
      }
      btn.addEventListener("click", () => {
        this.state.filter = btn.dataset.filter;
        this.state.page = 1;
        this.syncControlsFromState();
        this.syncUrl();
        this.renderView();
      });
    });

    if (this.sortSelect) {
      this.sortSelect.addEventListener("change", (e) => {
        this.state.sort = e.target.value;
        this.state.page = 1;
        this.syncUrl();
        this.renderView();
      });
    }

    const exportBtn = document.querySelector("[data-action='export-holdings-csv']");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        downloadCsv(
          "crypto-track-assets",
          ["Rank", "Name", "Symbol", "Price USD", "24h Change %", "Holdings", "Value USD"],
          this.coins.map((c) => [
            c.rank,
            c.name,
            c.symbol,
            c.price,
            c.change24h,
            c.holdings,
            (c.holdings * c.price).toFixed(2)
          ])
        );
        toast.show("Assets exported to CSV.", "success");
      });
    }
  }

  async loadCoins(forceRefresh = false) {
    if (!this.coins.length) {
      this.listView.renderLoading("Loading cryptocurrency market...", true, 7);
    }
    try {
      this.coins = await this.service.getCoins(forceRefresh);
      this.renderView();
    } catch {
      this.listView.renderError("Failed to fetch market coins.", () => this.loadCoins(true), true, 7);
    }
  }

  getFilteredAndSorted() {
    const query = this.state.q.trim().toLowerCase();
    const result = this.coins.filter((coin) => {
      if (this.state.filter === "gainers" && coin.change24h <= 0) return false;
      if (this.state.filter === "losers" && coin.change24h >= 0) return false;
      if (this.state.filter === "watchlist" && !coin.inWatchlist) return false;
      if (!query) return true;
      return (
        coin.name.toLowerCase().includes(query) ||
        coin.symbol.toLowerCase().includes(query) ||
        coin.category.toLowerCase().includes(query)
      );
    });

    const sorters = {
      rank_asc: (a, b) => a.rank - b.rank,
      price_desc: (a, b) => b.price - a.price,
      price_asc: (a, b) => a.price - b.price,
      change_desc: (a, b) => b.change24h - a.change24h,
      change_asc: (a, b) => a.change24h - b.change24h,
      mcap_desc: (a, b) => b.marketCap - a.marketCap
    };

    const sortFn = sorters[this.state.sort] || sorters.rank_asc;
    return [...result].sort(sortFn);
  }

  async handleOptimisticWatchlist(coin, btnEl) {
    const prevValue = Boolean(coin.inWatchlist);
    const nextValue = !prevValue;

    coin.inWatchlist = nextValue;
    btnEl.classList.toggle("watchlist-btn--active", nextValue);
    btnEl.setAttribute("aria-pressed", String(nextValue));
    btnEl.textContent = nextValue ? "★" : "☆";

    if (this.state.filter === "watchlist") {
      this.renderView();
    }

    try {
      await this.service.toggleWatchlist(coin.id, nextValue);
      toast.show(
        nextValue ? `${coin.name} added to Watchlist` : `${coin.name} removed from Watchlist`,
        "success"
      );
    } catch {
      coin.inWatchlist = prevValue;
      btnEl.classList.toggle("watchlist-btn--active", prevValue);
      btnEl.setAttribute("aria-pressed", String(prevValue));
      btnEl.textContent = prevValue ? "★" : "☆";
      if (this.state.filter === "watchlist") {
        this.renderView();
      }
      toast.show(`Could not update ${coin.name} watchlist. Changes reverted.`, "error");
    }
  }

  renderView() {
    const filtered = this.getFilteredAndSorted();
    this.paginator.setState({
      currentPage: this.state.page,
      totalItems: filtered.length
    });
    this.state.page = this.paginator.currentPage;
    const pageItems = this.paginator.getSlice(filtered);

    this.listView.renderAssetRows(pageItems, {
      onToggleWatchlist: (coin, btn) => this.handleOptimisticWatchlist(coin, btn)
    });
    this.paginator.render();
  }
}
