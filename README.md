# Web Labs Starter (Vite + json-server)

A forkable starter for a 4-lab web course (HTML, SCSS, JS + API).
- **No UI frameworks**; SCSS with mixins & functions.
- **ES Modules**, simple class-based structure.
- **json-server** bundled for mock API.
- **ESLint** preconfigured.

[API documentation](./api/API_MAP.md)

## Quick start
```bash
npm install
npm run dev:vite
```
- App: http://localhost:5173
- API: http://localhost:5174

## Scripts Vite
- `npm run dev:vite` – starts Vite + json-server concurrently
- `npm run build:vite` – builds for production
- `npm run preview:vite` – preview build locally
- `npm run lint` – run ESLint

## Scripts Webpack
- `npm run dev:webpack` – starts Webpack + json-server concurrently
- `npm run build:webpack` – builds for production
- `npm run preview:webpack` – preview build locally
- `npm run lint` – run ESLint

## Folder structure
```
public/
src/
  assets/
  styles/        # SCSS 7–1 architecture
    abstracts/   # _variables.scss, _functions.scss, _mixins.scss
    base/        # _reset.scss, _typography.scss
    components/  # _button.scss, _card.scss ...
    layout/      # _grid.scss, _header.scss, _footer.scss
    pages/       # _home.scss, _list.scss, ...
    themes/
    vendors/
    main.scss
  js/
    api/
      http.js        # axios instance
      endpoints.js   # REST endpoints
    core/
      store.js       # minimal state/pubsub
      utils.js
    components/
      # class-based components (ListView, Paginator, etc.)
    pages/
      # controllers per route/page
    main.js
  index.html
vite.config.js
.eslintrc.cjs
DEVLOG.md
Prompts.md
```

---

## LAB 1 – Figma (Web + Mobile), 4 pages (BEGINNER-FRIENDLY)
**Goal:** build simple desktop & mobile mockups and reusable elements.

### Required (6 pts)
1) Colors: pick 3–5 main colors (background, text, accent).  
2) Fonts: define 2 text styles (Headings, Body).  
3) Components: Button (default + hover), Input (default).  
4) Grids: 12-col (desktop ≥1280px), 4-col (mobile 360–390px).  
5) Pages: Design **4 pages** in both desktop & mobile.

### Optional (to 8 pts)
6) Use Auto layout on sections (cards, lists, forms).  
7) Create a small library: buttons, inputs, cards.

### Bonus (to 10–12 pts)
8) Prototype one flow (e.g., Search → Details → Form).  
9) Basic accessibility: check color contrast, add focus state.

**Submit:** Figma view link + short description of pages and chosen colors/fonts.

---

## LAB 2 – HTML & Semantics (skeleton)
- 4 pages with semantic tags (header/nav/main/section/article/aside/footer).
- Accessible images (alt), forms with labels.  
- (+) Extra: server-side templating (EJS/Pug) for repeated parts.

## LAB 3 – SCSS, Responsive Design & 7-1 Architecture
- **7-1 SCSS Architecture (`src/styles/`):**
  - `abstracts/`: design tokens (`_variables.scss`), `rem()`, `tint()`, `shade()` helpers (`_functions.scss`), `flex()`, `grid()`, `typography()`, `respond-to()`, `surface-card()`, `transition()`, and custom 12-column grid (`container`, `row`, `col`) mixins (`_mixins.scss`).
  - `base/`: CSS reset (`_reset.scss`), typography (`_typography.scss`), keyframes (`appear`, `fade`, `slide`) and reduced-motion rules (`_animations.scss`), spacing/visibility utility classes and `@media print` styles (`_utilities.scss`).
  - `components/`: BEM modules for buttons, badges, coin cards, responsive tables, forms/toggles, price charts, and pagination.
  - `layout/`: custom grid classes (`_grid.scss`), sticky responsive header (`_header.scss`), and footer (`_footer.scss`).
  - `pages/`: page-specific layouts for Dashboard (`_home.scss`), Assets (`_assets.scss`), Asset Details (`_details.scss`), and Profile (`_profile.scss`).
  - `themes/`: CSS custom properties for dark (default) and light themes (`_dark.scss`, `_light.scss`).
  - `vendors/`: vendor entry point (`_index.scss`).
- **Responsive Design:** Mobile-first breakpoints (`360px`–`390px`, `768px`, `>=1280px`), responsive `<picture>` / WebP images with explicit dimensions, and `tabular-nums` alignment for financial figures.

## LAB 4 – JS Interactivity & API (`json-server`)
- **Running Locally:**
  - Start mock API only: `npm run api` (`json-server --watch api/db.json --port 3000`).
  - Start Vite + `json-server` together: `npm run dev:vite` (App on `http://localhost:5173`, API on `http://localhost:3000`).
  - Static Live-preview fallback: `src/js/api/http.js` automatically falls back to `./db.json` + `localStorage` when `localhost:3000` is unreachable (e.g., GitHub Pages).
- **Class-Based Architecture (`src/js/`):**
  - `api/http.js` & `api/endpoints.js`: `axios` client + static fallback layer.
  - `services/ItemService.js`: CRUD operations (`GET`, `POST`, `PATCH`) with in-memory + `localStorage` TTL caching and cache invalidation on mutations.
  - `components/ListView.js`: Pure DOM rendering for Dashboard coin cards, transactions, Assets table rows, Loading spinners, Empty states, and Error/Retry UI.
  - `components/Paginator.js` & `components/Toast.js`: Accessible pagination controls and toast notifications.
  - `router.js`: Zero-dependency `HashRouter` (`#/list`, `#/item/:id`) synchronizing search, filter, sort, and page state with the URL hash.
  - `pages/`: `DashboardPage`, `AssetsPage`, `AssetDetailsPage`, and `ProfilePage` controllers with HTML5 + custom JS form validation, `dayjs` timestamps, `data-i18n` language switching, and **Optimistic UI** watchlist toggling with automatic rollback on error.

---

## Academic honesty / AI usage
- Keep a weekly **DEVLOG.md** and **Prompts.md** if AI was used.
- Unique prefixes in class/selectors encouraged to reduce plagiarism.
