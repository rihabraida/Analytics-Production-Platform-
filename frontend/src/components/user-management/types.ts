// ─────────────────────────────────────────────────────────────────────────────
// Core domain types
// ─────────────────────────────────────────────────────────────────────────────

export type UserRole   = "ADMIN" | "MANAGER" | "OPERATOR" | "VIEWER"
export type UserStatus = "ACTIVE" | "INACTIVE"

export interface User {
  id:           string
  firstName:    string
  lastName:     string
  email:        string
  phone?:       string
  role:         UserRole
  primarySite:  string
  zone?:        string
  status:       UserStatus
  lastActivity: string
}

// Computed helper used across UI — avoids repeating `${u.firstName} ${u.lastName}` everywhere
export const fullName = (u: Pick<User, "firstName" | "lastName">) =>
  `${u.firstName} ${u.lastName}`.trim()

// ─────────────────────────────────────────────────────────────────────────────
// API response shapes
// These replace the hardcoded arrays once real endpoints exist:
//   GET /api/roles       → RoleOption[]
//   GET /api/sites       → SiteOption[]
//   GET /api/zones       → ZoneOption[]
// ─────────────────────────────────────────────────────────────────────────────

export interface Permission {
  id:    string
  label: string   // "View Reports"
  group: string   // "Analytics" | "Operations" | "Admin" | "Logbook"
}

export interface RoleOption {
  id:                string
  value:             UserRole
  label:             string
  defaultPermissions: string[]   // permission IDs pre-checked when this role is selected
}

export interface SiteOption {
  id:    string
  label: string   // "Jorf Lasfar"
  sub:   string   // "COASTAL PROCESSING HUB"
}

export interface ZoneOption {
  id:    string
  label: string   // "Global" | "Milling" | …
}

// ─────────────────────────────────────────────────────────────────────────────
// Form shape
// ─────────────────────────────────────────────────────────────────────────────

export interface NewUserForm {
  // Identity
  firstName:     string
  lastName:      string
  email:         string
  password:      string
  phone:         string

  // Access
  roleName:      UserRole | ""
  permissionIds: string[]   // starts from role defaults, admin can adjust

  // Location
  siteId:        string
  zoneId:        string
}

export const EMPTY_FORM: NewUserForm = {
  firstName:     "",
  lastName:      "",
  email:         "",
  password:      "",
  phone:         "",
  roleName:      "",
  permissionIds: [],
  siteId:        "",
  zoneId:        "",
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback data — used until API is wired up
// Mark each with TODO so they're easy to find and remove
// ─────────────────────────────────────────────────────────────────────────────

// TODO: replace with GET /api/permissions
export const FALLBACK_PERMISSIONS: Permission[] = [
  { id: "view_reports",    label: "View Reports",    group: "Analytics"   },
  { id: "export_data",     label: "Export Data",     group: "Analytics"   },
  { id: "manage_assets",   label: "Manage Assets",   group: "Operations"  },
  { id: "view_assets",     label: "View Assets",     group: "Operations"  },
  { id: "manage_users",    label: "Manage Users",    group: "Admin"       },
  { id: "view_users",      label: "View Users",      group: "Admin"       },
  { id: "view_logbook",    label: "View Logbook",    group: "Logbook"     },
  { id: "write_logbook",   label: "Write Logbook",   group: "Logbook"     },
  { id: "manage_settings", label: "Manage Settings", group: "Admin"       },
]

// TODO: replace with GET /api/roles
export const FALLBACK_ROLES: RoleOption[] = [
  {
    id:    "admin",
    value: "ADMIN",
    label: "Admin",
    defaultPermissions: FALLBACK_PERMISSIONS.map(p => p.id),
  },
  {
    id:    "manager",
    value: "MANAGER",
    label: "Manager",
    defaultPermissions: [
      "view_reports", "export_data",
      "manage_assets", "view_assets",
      "view_users", "view_logbook", "write_logbook",
    ],
  },
  {
    id:    "operator",
    value: "OPERATOR",
    label: "Operator",
    defaultPermissions: ["view_assets", "view_logbook", "write_logbook"],
  },
  {
    id:    "viewer",
    value: "VIEWER",
    label: "Viewer",
    defaultPermissions: ["view_reports", "view_assets", "view_logbook"],
  },
]

// TODO: replace with GET /api/sites
export const FALLBACK_SITES: SiteOption[] = [
  { id: "jorf",      label: "Jorf Lasfar", sub: "COASTAL PROCESSING HUB" },
  { id: "khouribga", label: "Khouribga",   sub: "MINING & EXTRACTION"    },
  { id: "benguerir", label: "Benguerir",   sub: "INNOVATION HUB"         },
  { id: "safi",      label: "Safi",        sub: "INDUSTRIAL COMPLEX"     },
]

// TODO: replace with GET /api/zones
export const FALLBACK_ZONES: ZoneOption[] = [
  { id: "global",    label: "Global"    },
  { id: "flotation", label: "Flotation" },
  { id: "milling",   label: "Milling"   },
  { id: "logistics", label: "Logistics" },
]

// ─────────────────────────────────────────────────────────────────────────────
// UI style maps — pure constants, never from API
// ─────────────────────────────────────────────────────────────────────────────

export const ROLE_STYLES: Record<UserRole, { bg: string; text: string; border: string }> = {
  ADMIN:    { bg: "#1a4d2e", text: "#ffffff", border: "#1a4d2e" },
  MANAGER:  { bg: "#e8f5e9", text: "#2e7d32", border: "#a5d6a7" },
  OPERATOR: { bg: "#f1f1ef", text: "#555550", border: "#ddddd8" },
  VIEWER:   { bg: "#f8f8f6", text: "#888882", border: "#e8e8e4" },
}