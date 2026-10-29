# Features Explained — Quick Reference

Brief, memorable explanations of three features in the platform.

---

## 1) Time Usage Allocation Tree

**Where:** `backend/src/analytics/analytics.service.ts` → `getTimeUsageTree()` (line 244).
**API:** `GET /api/analytics/time-usage-tree?start=&end=&areaId=`.

**The model — a "subtraction cascade":**
Start with **Calendar Time** (`end − start`, in hours). Each level subtracts one loss bucket to produce the next level:

```
Calendar Time
├── Scheduled Maintenance        (timeUsage = PLANNED_DOWNTIME)
└── Scheduled Available  = Calendar − SchedMaint
    ├── Unscheduled Maintenance  (UNPLANNED_DOWNTIME + reason=BREAKDOWN)
    └── Available  = SchedAvail − UnschedMaint
        ├── Standby              (IDLE | NO_DEMAND)
        └── Utilised  = Available − Standby
            ├── Operational Delays (UNPLANNED_DOWNTIME + reason≠BREAKDOWN)
            └── Operating  = Utilised − OpDelays
```

**How it's built:** four `sumHours()` calls compute the loss buckets by filtering completed events; the surviving "good time" at each level is computed by subtraction. Each node is built with a `node()` helper carrying `{id, name, hours, color, parentId, isLeaf, events[], children[]}`, then assembled bottom-up into a single tree object.

**Memorable line:** *"It's an OEE-style cascade — Calendar Time minus each loss category, where the losses are the sibling branches and the surviving time becomes the next parent."*

---

## 2) Plant View Rendering

**Where:** `frontend/src/components/plant/` — data in `layouts.ts`, rendering in `PlantSchema.tsx` (single area) and `GlobalPlantSchema.tsx` (all areas).

**Data-driven, pure SVG:**
Each area is one entry in `AREA_LAYOUTS`:
```ts
{ slug, name, viewBox, equipment[], connections[] }
```
- `equipment[]` = nodes with `{id, type, x, y, w, h, label}`. The `type` (cyclone, flotation, pump, tank…) picks an SVG shape in `EquipmentShape` (rect, ellipse, trapezoid…).
- `connections[]` = polylines between equipment; each carries a `streamType` (slurry, water, reagent…) which picks color + arrowhead from `STREAM_META`.

**Render flow (`PlantSchema.tsx`):**
1. One `<svg viewBox=…>` defines the coordinate space.
2. Loop over `connections` → draw a `<path>` polyline + auto-place a flow-direction chip and a stream-label badge using helpers (`bestChipPoint`, `clearBadgePoint`) that avoid overlapping equipment boxes.
3. Loop over `equipment` → draw the shape with a fill driven by `status` (`running | maintenance | stopped | idle`); non-running gets a pulsing alert badge.
4. Click on equipment fires `onEquipmentClick`.

**Levels (pages):** Overview tiles → single-area mimic (`PlantSchema`) → Global synoptic (`GlobalPlantSchema`) which embeds every layout on one canvas with pan/zoom (mouse drag + wheel scaling around cursor).

**Memorable line:** *"Layouts are JSON, rendering is hand-written SVG. Add one entry to `AREA_LAYOUTS` and the overview tile, detail page, and global synoptic all wire up automatically."*

---

## 3) Report ID Generation

**Where:** `backend/src/database/schema/report.schema.ts`.

```ts
id: serial('id').primaryKey()
```

That's it — Postgres auto-incrementing integer (1, 2, 3…). No UUIDs, no nanoid, no custom format. The DB hands out the next integer on insert; the service just returns it.

**Don't confuse it with the print token:** PDF generation calls the print route at `/reports/:id/print?t=<REPORT_PRINT_TOKEN>` — the `t=` is a **shared secret** from env (`REPORT_PRINT_TOKEN`), not a per-report ID. It exists only to let Puppeteer bypass auth on that one route.

**Memorable line:** *"Report IDs are just Postgres `serial` — sequential integers. The `?t=` in the print URL is a static shared secret for Puppeteer, not an ID."*
