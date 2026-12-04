export class Toast {
  constructor() {
    this.container = null;
  }

  ensureContainer() {
    if (this.container && document.body.contains(this.container)) {
      return this.container;
    }
    const node = document.createElement("div");
    node.className = "toast-stack";
    node.setAttribute("role", "status");
    node.setAttribute("aria-live", "polite");
    document.body.appendChild(node);
    this.container = node;
    return node;
  }

  show(message, tone = "info", duration = 3200) {
    const stack = this.ensureContainer();
    const item = document.createElement("div");
    item.className = `toast toast--${tone}`;
    item.textContent = message;
    stack.appendChild(item);

    window.setTimeout(() => {
      item.classList.add("toast--leaving");
      window.setTimeout(() => item.remove(), 220);
    }, duration);
  }
}

export const toast = new Toast();
