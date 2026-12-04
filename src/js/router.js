export class HashRouter {
  constructor() {
    this.routes = [];
    this.handleChange = this.handleChange.bind(this);
  }

  on(pattern, handler) {
    this.routes.push({ pattern, handler });
    return this;
  }

  parseHash(rawHash = window.location.hash) {
    const cleaned = rawHash.replace(/^#/, "") || "/";
    const [pathPart, queryPart = ""] = cleaned.split("?");
    const path = pathPart.startsWith("/") ? pathPart : `/${pathPart}`;
    const params = Object.fromEntries(new URLSearchParams(queryPart).entries());
    return { path, params };
  }

  matchRoute(pattern, path) {
    const patternParts = pattern.split("/").filter(Boolean);
    const pathParts = path.split("/").filter(Boolean);
    if (patternParts.length !== pathParts.length) return null;
    const routeParams = {};
    for (let i = 0; i < patternParts.length; i += 1) {
      const seg = patternParts[i];
      if (seg.startsWith(":")) {
        routeParams[seg.slice(1)] = decodeURIComponent(pathParts[i]);
      } else if (seg !== pathParts[i]) {
        return null;
      }
    }
    return routeParams;
  }

  buildHash(path, params = {}) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "" && val !== "all" && !(key === "page" && Number(val) === 1)) {
        search.set(key, String(val));
      }
    });
    const qs = search.toString();
    return qs ? `#${path}?${qs}` : `#${path}`;
  }

  navigate(path, params = {}, replace = false) {
    const nextHash = this.buildHash(path, params);
    if (window.location.hash === nextHash) return;
    if (replace) {
      window.history.replaceState(null, "", nextHash);
    } else {
      window.location.hash = nextHash;
    }
  }

  handleChange() {
    const { path, params } = this.parseHash();
    for (const route of this.routes) {
      const routeParams = this.matchRoute(route.pattern, path);
      if (routeParams) {
        route.handler({ path, params, routeParams });
        return;
      }
    }
    const fallback = this.routes.find((r) => r.pattern === "*");
    if (fallback) {
      fallback.handler({ path, params, routeParams: {} });
    }
  }

  start() {
    window.addEventListener("hashchange", this.handleChange);
    this.handleChange();
  }
}
