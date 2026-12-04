export class Paginator {
  constructor(container, { pageSize = 6, onPageChange } = {}) {
    this.container = container;
    this.pageSize = pageSize;
    this.onPageChange = onPageChange;
    this.currentPage = 1;
    this.totalItems = 0;
  }

  setState({ currentPage, totalItems }) {
    this.totalItems = totalItems;
    const totalPages = this.getTotalPages();
    this.currentPage = Math.min(Math.max(1, Number(currentPage) || 1), totalPages);
  }

  getTotalPages() {
    return Math.max(1, Math.ceil(this.totalItems / this.pageSize));
  }

  getSlice(items) {
    const start = (this.currentPage - 1) * this.pageSize;
    return items.slice(start, start + this.pageSize);
  }

  render() {
    if (!this.container) return;
    const totalPages = this.getTotalPages();
    this.container.innerHTML = "";

    if (this.totalItems === 0 || totalPages <= 1) {
      return;
    }

    const list = document.createElement("ul");
    list.className = "pagination__list";

    const createBtn = (label, targetPage, { active = false, disabled = false, ariaLabel = null } = {}) => {
      const li = document.createElement("li");
      li.className = "pagination__item";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pagination__link${active ? " pagination__link--active" : ""}`;
      btn.textContent = label;
      btn.disabled = disabled;
      if (ariaLabel) btn.setAttribute("aria-label", ariaLabel);
      if (active) btn.setAttribute("aria-current", "page");
      btn.addEventListener("click", () => {
        if (!disabled && targetPage !== this.currentPage && this.onPageChange) {
          this.onPageChange(targetPage);
        }
      });
      li.appendChild(btn);
      return li;
    };

    list.appendChild(
      createBtn("< Previous", this.currentPage - 1, {
        disabled: this.currentPage <= 1,
        ariaLabel: "Previous page"
      })
    );

    for (let page = 1; page <= totalPages; page += 1) {
      list.appendChild(
        createBtn(String(page), page, {
          active: page === this.currentPage,
          ariaLabel: `Page ${page}`
        })
      );
    }

    list.appendChild(
      createBtn("Next >", this.currentPage + 1, {
        disabled: this.currentPage >= totalPages,
        ariaLabel: "Next page"
      })
    );

    this.container.appendChild(list);
  }
}
