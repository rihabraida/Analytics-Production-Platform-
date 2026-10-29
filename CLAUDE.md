# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Production monitoring platform for OCP industrial sites (Jorf Lasfar, Khouribga, Benguerir, Safi). Operators log downtime events, totalizer readings, and shift reports; managers/admins analyze KPIs and reliability.

## Structure

```
backend/   NestJS 11 + Drizzle ORM + PostgreSQL
frontend/  Next.js 16 + NextAuth v5 + TanStack Query + shadcn/ui
```

## Commands

**Backend** (run from `backend/`)
```
npm run start:dev     # dev (port 3001)
npm run build / test / test:e2e / lint
npm run db:generate   # generate migration files from schema changes
npm run db:migrate    # apply pending migrations
npm run db:push       # push schema directly (dev only)
npm run db:studio     # Drizzle Studio
```

**Frontend** (run from `frontend/`) — `npm run dev` (port 3000) / `build` / `lint`.

## Environment

`backend/.env` — `DATABASE_URL`, `JWT_SECRET`, `PORT=3001`
`frontend/.env.local` — `API_URL=http://localhost:3001`, `API_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`

## Backend (NestJS)

All routes prefixed with `/api` (`app.setGlobalPrefix('api')`). Each domain follows `module → controller → service → dto/ + entities/`.

**Modules:** `auth`, `users`, `roles`, `permissions`, `refresh-token`, `area`, `department`, `equipment`, `events`, `analytics`, `reports`, `stock`, `shifts`. Mutating endpoints (`POST`/`PATCH`/`DELETE`) are JWT-protected via `AuthGuard('jwt')` unless noted otherwise.

**Database** — Drizzle ORM with `node-postgres`. Connection injected as `DATABASE_CONNECTION` (`database/drizzle.provider.ts`). Schemas in `database/schema/` re-exported from `database/schema/index.ts`. Services use `@Inject('DATABASE_CONNECTION') private db: DrizzleDB`.

**Schemas / relationships:**
- `users` → `roles` (FK); `roles` ↔ `permissions` via `rolePermissions` join
- `events` → `areas`, `departments`, `equipment`, `users`; carry `downtimeReasonEnum` + `timeUsageEnum`
- `stock_entries` — `(reading_date, reading_time, readings: jsonb, created_by)` — `readings` stays opaque so the equipment set can change without migration
- `shift_logs` — `(shift_date, period: shiftPeriodEnum DAY|NIGHT, area_id, start_at, end_at, notes, instructions, created_by)`
- `refresh_tokens` — `(token, user_id, is_revoked, expires_at)`

**Migrations** — files in `backend/drizzle/`, journal in `drizzle/meta/_journal.json`. `0004_add_event_user_tracking`, `0005_drop_event_name_columns`, `0008_create_stock_and_shifts` are hand-written (not generated). If `db:generate` produces a colliding tag, rename forward before applying. `0006_add_events_indexes` adds `events_from_idx`, `events_to_idx`, `events_time_usage_idx`, `events_reason_idx`, `events_area_from_idx`, `events_equipment_from_idx` — always filter by `from` in date ranges to leverage these.

**Auth** — LocalStrategy validates → `AuthService.login()` returns `{ accessToken, user }` with `user.roleName` joined from `roles`. `JwtStrategy` protects routes. `RolesGuard` exists but currently returns `true` (not enforced). JWT `expiresIn: 8h` must match the NextAuth session lifetime.
- `POST /api/auth/login` — public (LocalStrategy)
- `POST /api/auth/signout` — JWT-protected; calls `RefreshTokenService.revokeAllForUser(userId)` (idempotent). Frontend's NextAuth `events.signOut` callback in `src/lib/auth.ts` invokes this whenever the session ends.

**Analytics module** (read-only KPIs) — all endpoints accept `start`, `end`, optional `areaId`. Computation reads `events` joined with `areas`/`equipment` and groups in TypeScript (no SQL aggregation). Only completed events (`to IS NOT NULL`) feed duration math. MTBF/MTTR use `reason='BREAKDOWN'`; availability uses `timeUsage IN ('PLANNED_DOWNTIME','UNPLANNED_DOWNTIME')`.

Endpoints:
- `GET /api/analytics?start=&end=&groupBy=day|week|month&areaId=` → `{ meta, kpis: { mtbf, mttr, availability, totalDowntimeHours, failureCount }, timeUsageBreakdown[], timeSeries[] }`
- `GET /api/analytics/time-usage-tree?start=&end=&areaId=` → recursive `TimeUsageTreeNode` (Calendar → Sched-Available → Available → Utilised → Operating + sibling losses). Mapping: `PLANNED_DOWNTIME`→Sched Maint; `UNPLANNED_DOWNTIME`+`reason='BREAKDOWN'`→Unsched Maint; `UNPLANNED_DOWNTIME`+other→Op Delays; `IDLE`/`NO_DEMAND`→Standby. Each node: `{ id, name, hours, color, parentId, isLeaf, events[], children[] }`.
- `GET /api/analytics/pareto?start=&end=&areaId=` → `{ totalHours, items[] }` with `percentage` + `cumulativePercentage`.
- `GET /api/analytics/equipment?start=&end=&limit=&areaId=` → top equipment by downtime hours with `breakdownCount`, `eventCount`, `mttr`.

**Stock module** — `GET/POST/PATCH/DELETE /api/stock-entries[?date=YYYY-MM-DD]`. Row shape `{ date, time, readings: { [equipmentKey]: { type, totalizer } } }`.

**Shifts module** — `GET/POST/PATCH/DELETE /api/shifts`. `POST` stamps `created_by` from JWT. `GET /api/shifts` returns the list with computed `eventCount` per row. `GET /api/shifts/:id` includes `events: EventEntity[]` filtered to events in `[start_at, end_at]` for the shift's area.

## Frontend (Next.js)

**Route groups:**
- `(auth)` — `/login` (unauthenticated)
- `(dashboard)` — `/dashboard`, `/analytics`, `/assets`, `/logbook`, `/logbook/new`, `/logbook/shift/new`, `/logbook/shift/[id]`, `/production`, `/user-management`, `/plant-view`, `/plant-view/[areaSlug]`, `/plant-view/global`, `/plant-view/master-flowsheet`, `/reports`, `/reports/[id]`, `/reports/new` — all require a session
- `(admin)` — `/admin` — `roleName === "admin"` only
- `(print)` — `/reports/[id]/print` — Puppeteer-rendered; auth bypassed by `PRINT_ROUTE` regex in middleware; access protected by `?t=` token verified inside the page

**Auth** — NextAuth v5 with CredentialsProvider. Login calls `POST /api/auth/login` on the NestJS backend. JWT cookie stores `id`, `firstName`, `email`, `roleName`, `accessToken`. Session max age 8h. `events.signOut` callback POSTs to `/api/auth/signout` so the backend can revoke refresh tokens whenever the cookie clears. Config in `src/lib/auth.ts`.

**Middleware** (`src/proxy.ts`) — redirects unauthenticated users to `/login`, blocks non-admins from `/admin`, redirects `/` to `/dashboard`, lets `PRINT_ROUTE` through. Matcher excludes `_next/static`, `_next/image`, `favicon.ico`, `api/`, and any path with a dot (`.*\..*`). The dot rule is what keeps assets in `public/` (e.g. `/ocp/ocp-logo.svg`) reachable on the unauthenticated `/login` page — don't tighten it.

**API proxy pattern** — Next.js API routes under `src/app/api/` forward requests to the NestJS host, attaching the session's `accessToken` as `Bearer`. Client components call the Next routes — never the NestJS host directly.

**UI** — shadcn/ui in `src/components/ui/`. Domain components under `src/components/{dashboard,analytics,user-management,plant,reports}/`.

**Sidebar** (`src/components/layout/Sidebar.tsx`) — collapsible 240↔76 px, persisted in `localStorage["sidebar.collapsed"]`. Width exposed as CSS var `--sidebar-width` on `:root`; `<main>` in `(dashboard)/layout.tsx` uses `marginLeft: var(--sidebar-width, 240px)`. Active tab marked by left accent bar `#a7f3d0` + subtle white tint — do not reintroduce the old curved-cutout style. The bottom of the sidebar has a "Sign out" button calling `signOut({ callbackUrl: "/login" })`.

**Data fetching** — TanStack Query for client-side fetching, Axios in `src/lib/api.ts`. `QueryClientProvider` wired in `src/components/providers/SessionProvider.tsx` (which also wraps NextAuth's `SessionProvider`, despite the file name). Defaults: `staleTime: 30s`, `refetchOnWindowFocus: false`. Reusable hooks in `src/lib/hooks/`.

**Login page** (`/login`) — auto-advancing image slider on the left (Ken Burns crossfade, 5.5s interval) with the official OCP SVG logo + brand caption; minimal form on the right (email + password only). Slider photos and logo in `frontend/public/ocp/` (`ocp-logo.svg`, `slide-1.jpg`–`slide-3.jpg`).

**Analytics page** (`/analytics`) — purpose-built SVG components in `src/components/analytics/`:
- `OeeRadialGauge` — 270° gauge with target marker, status pill, Calendar/Operating/Downtime side stats. OEE = Availability only for now.
- `ReliabilityCard` — MTBF/MTTR with sparklines + failure-count pill.
- `TimeUsageTreemap` — recursive layout from the tree. Splits each non-leaf into a tinted left label column (gradient + 4px left border) plus stacked children. `allocate()` enforces `MIN_CHILD_H = 38px` so tiny slices stay readable. Leaf cells with events open `DetailsModal` on click.
- `LossPareto` — sorted bars + cumulative-% line + 80% reference line. Canvas 1000×360.
- `TrendStrip` — stacked bars per period with dashed availability-% overlay. Canvas 1000×320.
- `EquipmentLeaderboard` — ranked progress bars + breakdown count + MTTR.

Hooks: `useAnalytics({start,end,groupBy})` + `useTimeUsageTree`, `usePareto`, `useEquipmentLeaderboard` from `src/lib/hooks/useAnalyticsExtras.ts`.

**Plant View** (`/plant-view`) — synoptic mimic diagrams of the Benguerir beneficiation plant. Levels:
- **Overview** (`/plant-view`) — one tile per area with status counts + worst-status accent.
- **Detail** (`/plant-view/[areaSlug]`) — single area's mimic via `<PlantSchema>` (pure SVG).
- **Global Synoptic** (`/plant-view/global`) — every area on one zoomable/pannable canvas (`<GlobalPlantSchema>`). Full-bleed canvas with only a slim "Back to Plant View" header (no TopBar, no description, no legend). Drag pans (window-level `mousemove` listeners; targets matching `closest("button, a, [data-no-drag]")` short-circuit so the floating zoom controls stay clickable). Wheel zooms around cursor (`step = 1 + 0.13 * intensity`); +/− buttons step `1.20`. Inter-area pipes route only the important material flow, equipment-to-equipment, with orthogonal corridors: `Handling.bin-01→Classification.tank-fd` (ORE FEED), `Classification.cyc-01→Flotation.cond-01` (U/F SLURRY), `Flotation.tank-cc→Decantation.thick-01` (CONC), `Flotation.tank-tl→Decantation.thick-02` (TAIL), `Reagent.to-cond→Flotation.cond-01` (REAG). Process water from BASIN intentionally omitted.
- **Master Flowsheet** (`/plant-view/master-flowsheet`) — embedded JESA / Jacobs PDFs.

Area layouts in `src/components/plant/layouts.ts` as `AREA_LAYOUTS` — `{ slug, name, viewBox, equipment[], connections[] }`. Equipment shape `type`s: `feed | screen | hydrosizer | cyclone | conditioner | flotation | thickener | output | attritor | pump | tank | filter`. Status drives fill color (`running | maintenance | stopped | idle`); non-running shows a pulsing alert badge. Adding a new area = one entry — overview tile, detail page, and global synoptic all wire up automatically. Status data is currently mock (`MOCK_STATUS`); to wire real data, replace `statusForArea()` with a `useEquipmentStatus(areaSlug)` TanStack Query hook hitting a future `/api/equipment/status` endpoint.

**Logbook / Shift Logs** (`/logbook`) — unified shift-log timeline (replaced an earlier mock UI and a separate `/shifts` route). Industrial dark-green banner with KPI strip (total / day / night / events). Toolbar = period segmented control + area filter + search. Body is a date-grouped timeline of `<ShiftCard>` rows (period chip, window, area, operator, notes excerpt, handover note, event count). Click a card → detail.
- `/logbook/shift/new` — post-hoc shift report form (date, period DAY/NIGHT, area, start/end, notes, instructions). Defaults: DAY 06:00–18:00; NIGHT 18:00–06:00 next day. POSTs to `/api/shifts`.
- `/logbook/shift/[id]` — detail with summary cards, notes, instructions, and the events list filtered to the shift's `[startAt, endAt]` window in the chosen area.
- `/logbook/new` — **unrelated** downtime event form (kept for the `/dashboard` "Add Event" button). Loads `/api/areas`, `/api/departments`, `/api/equipment` on mount; POSTs `/api/events`. Required fields: `area`, `reason`, `timeUsage`, `from`. Shared types in `src/components/dashboard/logEvent.types.ts` mirror the backend `CreateEventDto` enums exactly. The previous `LogEventModal` was removed — do not reintroduce a modal-based event entry flow.

**Production / Stock page** (`/production`) — totalizer log feeding the BBP daily report. Operators add a row via **Add Entry** (defaults `time` to now, sorted by `time.localeCompare`). Columns: `Time | ST110 | SL130 | RL2 | Action`; each equipment cell has a `Type` dropdown (`TBT|TBH|TBS|MIX`) + `Totalizer` number input. **Save** persists the row to the backend (POST `/api/stock-entries` for new rows, PATCH for existing); any field edit clears the saved flag so the row re-arms. Saved rows show a `✓ Saved` pill (click to unlock) plus a thin green left border. **Submit Day Report** flushes any unsaved rows. **Clear All** deletes every persisted row for the date. Entries load from `/api/stock-entries?date=YYYY-MM-DD` on mount (no localStorage).

Daily production = sum of *positive* deltas between consecutive numeric totalizer readings per equipment (negative deltas treated as resets/changeovers, excluded). KPI strip: entries count, last reading time, per-equipment totals. Equipment list (`EQUIPMENT`) and product types (`PRODUCT_TYPES`) are top-level constants — adding/editing them propagates through the table, KPIs, and totals automatically.
