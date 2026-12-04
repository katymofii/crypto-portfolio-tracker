export class ActionModal {
  constructor() {
    this.backdrop = null;
    this.handleEsc = this.handleEsc.bind(this);
  }

  handleEsc(e) {
    if (e.key === "Escape") {
      this.close();
    }
  }

  open({ title, bodyEl }) {
    this.close();

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", title);

    const dialog = document.createElement("div");
    dialog.className = "modal";

    const header = document.createElement("div");
    header.className = "modal__header";

    const heading = document.createElement("h2");
    heading.className = "modal__title";
    heading.textContent = title;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "modal__close";
    closeBtn.setAttribute("aria-label", "Close dialog");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => this.close());

    header.append(heading, closeBtn);

    const content = document.createElement("div");
    content.className = "modal__body";
    content.appendChild(bodyEl);

    dialog.append(header, content);
    backdrop.appendChild(dialog);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) this.close();
    });

    document.body.appendChild(backdrop);
    window.addEventListener("keydown", this.handleEsc);
    this.backdrop = backdrop;
  }

  close() {
    if (this.backdrop) {
      this.backdrop.remove();
      this.backdrop = null;
    }
    window.removeEventListener("keydown", this.handleEsc);
  }
}

export const actionModal = new ActionModal();
