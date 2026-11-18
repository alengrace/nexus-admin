# Nexus Admin

A business-operations admin app: **Angular 19** front end (Angular Material 3, Bootstrap 5.3, Tailwind CSS 3) on an **ASP.NET Core 8** Web API with **SQL Server** via EF Core 8.

## Running it

Prerequisites: Node 18+, .NET 8 SDK, and a SQL Server instance (the default connection string targets SQL Server Express at `.\SQLEXPRESS` with Windows authentication).

```bash
npm install
npm run api        # terminal 1 — API on http://localhost:5080 (Swagger at /swagger)
npm start          # terminal 2 — UI on http://localhost:4200
npm run build      # production build → dist/nexus-admin
```

On first start the API creates the `NexusAdmin` database, applies migrations and seeds the demo data plus an admin account: **admin@nexus.dev / password**.

To use a different server, change `ConnectionStrings:Default` in [backend/NexusAdmin.Api/appsettings.json](backend/NexusAdmin.Api/appsettings.json) or set the `ConnectionStrings__Default` environment variable, e.g. LocalDB: `Server=(localdb)\MSSQLLocalDB;Database=NexusAdmin;Trusted_Connection=True`.

## Features

| Area | What's there |
| --- | --- |
| **Auth** | JWT sign-in against the API, "remember me", route guards (`authGuard`, `guestGuard`), return-URL redirect, auto sign-out on 401 |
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
backend/NexusAdmin.Api/
  Controllers/   auth, customers, invoices, tasks, activity, demo reset
  Data/          AppDbContext, DbSeeder, Migrations/
  Entities/      EF Core entities
  Dtos/          request/response records + mapping
  Services/      JWT token issuing, activity log
src/app/
  core/          models, utils, API helpers, auth interceptor, guards, title strategy
    services/    HTTP-backed signal stores (customers, invoices, tasks, activity), auth, preferences, notify
  layout/        app shell (sidenav + toolbar)
  shared/        page header, stat card, status badge, avatar, empty state, confirm dialog, SVG charts
  features/      auth, dashboard, customers, invoices, tasks, settings (all lazy-loaded standalone components)
```

## Backend

### API

All endpoints except `POST /api/auth/login` and `GET /api/health` require `Authorization: Bearer <token>`.

| Method | Route | Notes |
| --- | --- | --- |
| `POST` | `/api/auth/login` | `{ email, password }` → `{ token, expiresAt, user }` |
| `GET` / `PUT` | `/api/auth/me` | Current user; `PUT` updates name and email (role is not self-service) |
| `GET` / `POST` | `/api/customers` | |
| `GET` / `PUT` / `DELETE` | `/api/customers/{id}` | Delete cascades to the customer's invoices |
| `GET` / `POST` | `/api/invoices` | `?customerId=` filter; number (`INV-yyyy-nnnn`) is assigned by the server |
| `GET` / `PUT` / `DELETE` | `/api/invoices/{id}` | |
| `PATCH` | `/api/invoices/{id}/status` | `{ status }` |
| `GET` / `POST` | `/api/tasks` | Returned in board order |
| `PUT` / `DELETE` | `/api/tasks/{id}` | |
| `PUT` | `/api/tasks/{id}/move` | `{ status, beforeId }` — drag-and-drop reorder |
| `GET` | `/api/activity` | Newest first; written by the server on every change |
| `GET` | `/api/reference` | Company profile (printed on invoices), active team members (task assignees), countries |
| `POST` | `/api/demo/reset` | Administrators only; restores the sample data |

Enums use the front end's literals (`in-progress`, `overdue`, …); dates are `yyyy-MM-dd`; errors are RFC 7807 problem details.

### Database

Tables: `Users`, `Customers`, `Invoices`, `InvoiceItems`, `Tasks` (tags stored as a JSON column), `Activities`, plus the lookup tables `TeamMembers`, `Countries` and `CompanyProfiles`. The lookup tables are seeded once when empty; edit them in the database and the UI picks the changes up on next sign-in. Migrations run automatically on startup (`Database:MigrateOnStartup`). After changing an entity:

```bash
cd backend/NexusAdmin.Api
dotnet ef migrations add <Name> -o Data/Migrations
```

### Configuration

| Key | Purpose |
| --- | --- |
| `ConnectionStrings:Default` | SQL Server connection string |
| `Jwt:Key` | Signing key, 32+ bytes. **Required** — `appsettings.Development.json` has a dev-only key; in production set `Jwt__Key` via environment or a secret store |
| `Seed:AdminEmail` / `Seed:AdminPassword` | Admin account created when the `Users` table is empty (no password configured = no admin created) |
| `Cors:Origins` | Browser origins allowed to call the API (Development allows `http://localhost:4200` and `:8080`) |

### Front-end API URL

The backend URL lives in [src/environments/environment.ts](src/environments/environment.ts) (development, used by `ng serve`) and [src/environments/environment.prod.ts](src/environments/environment.prod.ts) (swapped in by `ng build`). Both default to `http://localhost:5080/api`; point the prod file at your deployed API and add the site's origin to `Cors:Origins`.

### How the front end talks to it

[`EntityStore`](src/app/core/services/entity-store.ts) caches each collection in a signal, loads it when the user signs in and clears it on sign-out. Mutations resolve to the saved entity (or `null` after showing the error), so components only confirm success once the server has saved. Task moves are applied optimistically and reloaded if the save fails. Theme/density preferences and the notification "seen" marker stay in `localStorage` because they are per-browser settings.
