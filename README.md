# Nexus Admin

A business-operations admin app built with **Angular 19**, **Angular Material 3**, **Bootstrap 5.3** and **Tailwind CSS 3**.

```bash
npm install
npm start          # http://localhost:4200
npm run build      # production build → dist/nexus-admin
```

Sign in with any valid email and a password of 6+ characters (the form is pre-filled).

## Features

| Area | What's there |
| --- | --- |
| **Auth** | Login page, "remember me", route guards (`authGuard`, `guestGuard`), return-URL redirect |
| **Dashboard** | KPI cards, 12-month revenue bar chart, invoice-status donut, recent invoices, top customers, activity feed |
| **Customers** | Sortable/paginated table, status filter, search (also from the top bar), add/edit dialog, delete with cascade, CSV export, detail page with billing stats |
| **Invoices** | Status tabs with counts, line-item editor (FormArray) with live totals and tax, datepickers, printable invoice view, mark sent/paid, CSV export |
| **Tasks** | Kanban board with CDK drag-and-drop across columns, priority/tag filters, chip-based tags, create/edit/delete dialog |
| **Settings** | Profile, light/dark/system theme, compact density, notification toggles, JSON export, reset demo data |
| **Shell** | Responsive sidenav (overlay on mobile), notifications menu with unread badge, user menu, page titles, view transitions |

## How the three CSS systems coexist

| Library | Responsibility |
| --- | --- |
| **Angular Material** | Interactive components (forms, tables, dialogs, menus, tabs, sidenav) and the **M3 theme** — the single source of colour tokens (`--mat-sys-*`) |
| **Bootstrap** | Layout grid (`row`/`col-*`), spacing/flex helpers, and light components (`badge`, `alert`, `progress`, `list-group`, `table`). Imported selectively in [src/styles/bootstrap.scss](src/styles/bootstrap.scss) |
| **Tailwind** | Fine-grained utility styling. Uses the **`tw-` prefix** and **no preflight**, so it never collides with Bootstrap class names or resets. Material tokens are exposed as Tailwind colours (`tw-bg-surface-container`, `tw-text-on-surface-variant`, …) in [tailwind.config.js](tailwind.config.js) |

Dark mode is a single switch: `PreferencesService` toggles `html.dark` (Tailwind + Material `color-scheme`) and `data-bs-theme` (Bootstrap) together.

## Structure

```
src/app/
  core/          models, utils, seed data, guards, title strategy
    services/    signal-based stores (customers, invoices, tasks, activity), auth, preferences, notify
  layout/        app shell (sidenav + toolbar)
  shared/        page header, stat card, status badge, avatar, empty state, confirm dialog, SVG charts
  features/      auth, dashboard, customers, invoices, tasks, settings (all lazy-loaded standalone components)
```

## Connecting a real backend

Data lives in `localStorage` via [`EntityStore`](src/app/core/services/entity-store.ts). Each store exposes `items` (a signal) plus `create`/`update`/`remove`; replace those bodies with `HttpClient` calls (add `provideHttpClient()` in `app.config.ts`) and the UI keeps working unchanged. `AuthService.login` is the single place to swap in real authentication.
