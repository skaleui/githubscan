# Scan from UI - Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                           Web Browser                                │
│                     (http://localhost:3000)                          │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                     Dashboard UI                               │ │
│  │                                                                │ │
│  │  ┌──────────────────────────────────────────────┐             │ │
│  │  │  Header                                       │             │ │
│  │  │  [🔍 Scan Repositories] [📁 Load File]      │             │ │
│  │  └──────────────────────────────────────────────┘             │ │
│  │                                                                │ │
│  │  ┌──────────────────────────────────────────────┐             │ │
│  │  │  Status Messages                              │             │ │
│  │  │  ℹ️ Scan completed! Reloading data...        │             │ │
│  │  └──────────────────────────────────────────────┘             │ │
│  │                                                                │ │
│  │  ┌──────────────────────────────────────────────┐             │ │
│  │  │  Charts & Visualizations                     │             │ │
│  │  │  [Bar Chart] [Pie Chart] [Table]             │             │ │
│  │  └──────────────────────────────────────────────┘             │ │
│  │                                                                │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                              │                                        │
└──────────────────────────────┼────────────────────────────────────────┘
                               │
                               │ POST /api/scan
                               │ { fast: true, clearCache: false }
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       Next.js Server                                 │
│                  (web-app/src/app/api/scan/route.ts)                │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │  API Route Handler                                             │ │
│  │                                                                │ │
│  │  1. Receive scan request                                       │ │
│  │  2. Validate .env configuration                                │ │
│  │  3. Spawn CLI process: npm run cli -- scan --fast             │ │
│  │  4. Monitor stdout/stderr                                      │ │
│  │  5. Wait for process completion                                │ │
│  │  6. Copy database file to public/data/                         │ │
│  │  7. Return success/error response                              │ │
│  │                                                                │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                              │                                        │
└──────────────────────────────┼────────────────────────────────────────┘
                               │
                               │ spawn("npm", ["run", "cli", "--", "scan", "--fast"])
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      CLI Scanner Process                             │
│                      (src/index.ts → scanner.ts)                     │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │  Scanner Execution                                             │ │
│  │                                                                │ │
│  │  1. Load environment variables                                 │ │
│  │  2. Validate GitHub credentials                                │ │
│  │  3. Initialize Octokit client                                  │ │
│  │  4. Fetch repository list                                      │ │
│  │  5. Filter repositories (skip archived/forks)                  │ │
│  │  6. Scan repositories in parallel (20 concurrent)              │ │
│  │  7. Load package.json from each repo                           │ │
│  │  8. Extract dependencies                                        │ │
│  │  9. Update local database                                       │ │
│  │  10. Generate HTML report                                       │ │
│  │  11. Write data/packages.db.json                                │ │
│  │                                                                │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                              │                                        │
└──────────────────────────────┼────────────────────────────────────────┘
                               │
                               │ HTTP Requests
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    GitHub Enterprise API                             │
│              (https://github.yourcompany.com/api/v3)                │
│                                                                       │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │  GET /orgs/{org}/repos                                         │ │
│  │  GET /repos/{owner}/{repo}/contents/package.json               │ │
│  │  GET /search/code?q=...                                        │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                       │
└───────────────────────────────────────────────────────────────────────┘
```

## Data Flow

```
User Action
    │
    ├─► Click "Scan Repositories" Button
    │
    ▼
Frontend (page.tsx)
    │
    ├─► handleScanRepositories()
    ├─► setScanning(true)
    ├─► setScanStatus("Initializing scan...")
    │
    ▼
API Call
    │
    ├─► POST /api/scan
    ├─► Body: { fast: true, clearCache: false }
    │
    ▼
Next.js API Route (route.ts)
    │
    ├─► Validate .env exists
    ├─► Build CLI command
    ├─► spawn("npm", ["run", "cli", "--", "scan", "--fast"])
    │
    ▼
CLI Process
    │
    ├─► src/index.ts (Commander.js)
    ├─► src/scanner.ts (Scan logic)
    ├─► Parallel processing (20 repos at once)
    ├─► Smart caching (skip unchanged repos)
    │
    ▼
GitHub Enterprise
    │
    ├─► Fetch repository list
    ├─► Download package.json files
    ├─► Rate limiting: 5000 req/hour
    │
    ▼
Database Update
    │
    ├─► src/database.ts (PackageDatabase)
    ├─► Update data/packages.db.json
    ├─► Merge new data with existing
    │
    ▼
File Copy
    │
    ├─► Copy: data/packages.db.json
    ├─► To: web-app/public/data/packages.db.json
    │
    ▼
API Response
    │
    ├─► { success: true, message: "Scan completed" }
    │
    ▼
Frontend Update
    │
    ├─► setScanStatus("Scan completed! Reloading data...")
    ├─► fetch("/data/packages.db.json")
    ├─► loadDataFromJson(rawData)
    ├─► setData(normalizedData)
    ├─► Dashboard re-renders
    ├─► setScanStatus("Data updated successfully!")
    ├─► Auto-clear after 3 seconds
    │
    ▼
Dashboard Updated ✅
```

## Component Interaction

```
┌─────────────────────────────────────────────────────────────────┐
│                          page.tsx                                │
│                     (Main Dashboard)                             │
│                                                                   │
│  State:                                                           │
│  ├─ data: ScanData | null                                        │
│  ├─ filteredPackages: PackageInfo[]                              │
│  ├─ scanning: boolean                                            │
│  ├─ scanStatus: string                                           │
│  └─ scanError: string | null                                     │
│                                                                   │
│  Functions:                                                       │
│  ├─ loadDataFromJson(rawData)                                    │
│  │   └─ Transform database format                                │
│  │   └─ Normalize data                                           │
│  │   └─ Update state                                             │
│  │                                                                │
│  ├─ handleScanRepositories()                                     │
│  │   ├─ POST /api/scan                                           │
│  │   ├─ Wait for response                                        │
│  │   ├─ Fetch updated data                                       │
│  │   └─ Call loadDataFromJson()                                  │
│  │                                                                │
│  ├─ handleFileUpload(file)                                       │
│  │   └─ Manual file upload alternative                           │
│  │                                                                │
│  └─ Auto-load on mount                                           │
│      └─ useEffect() → fetch("/data/packages.db.json")            │
│                                                                   │
│  UI Components:                                                   │
│  ├─ Scan Button (Green)                                          │
│  │   └─ Disabled during scan                                     │
│  │   └─ Shows spinner when scanning                              │
│  │                                                                │
│  ├─ Status Messages                                              │
│  │   ├─ Blue banner: Info/Success                                │
│  │   └─ Red banner: Errors                                       │
│  │                                                                │
│  ├─ Stats Cards                                                  │
│  │   └─ Total repos, packages, security score                    │
│  │                                                                │
│  ├─ Visualizations                                               │
│  │   ├─ Bar Chart                                                │
│  │   ├─ Pie Chart                                                │
│  │   ├─ Security Dashboard                                       │
│  │   └─ Dependency Graph                                         │
│  │                                                                │
│  └─ Package Table                                                │
│      └─ Sortable, filterable list                                │
│                                                                   │
└───────────────────────────────────────────────────────────────────┘
```

## File System Layout

```
enterprise-github-scan/
│
├── .env                              ← GitHub credentials
├── data/
│   └── packages.db.json             ← Source database (383K lines)
│
├── src/
│   ├── index.ts                     ← CLI entry point
│   ├── scanner.ts                   ← Scan logic (Octokit)
│   ├── database.ts                  ← Database management
│   └── ...
│
└── web-app/
    ├── public/
    │   └── data/
    │       └── packages.db.json     ← Web copy (auto-updated)
    │
    └── src/
        └── app/
            ├── page.tsx             ← Dashboard UI
            └── api/
                └── scan/
                    └── route.ts     ← Scan API endpoint
```

## Sequence Diagram

```
User          Frontend        API Route       CLI Process     GitHub API      Database
 │                │               │                │               │              │
 │  Click "Scan" │               │                │               │              │
 ├──────────────►│               │                │               │              │
 │                │               │                │               │              │
 │                │  POST /scan   │                │               │              │
 │                ├──────────────►│                │               │              │
 │                │               │                │               │              │
 │                │               │  spawn npm     │               │              │
 │                │               ├───────────────►│               │              │
 │                │               │                │               │              │
 │                │               │                │  GET repos    │              │
 │                │               │                ├──────────────►│              │
 │                │               │                │               │              │
 │                │               │                │  Repo list    │              │
 │                │               │                ◄───────────────┤              │
 │                │               │                │               │              │
 │                │               │                │  GET pkg.json │              │
 │                │               │                ├──────────────►│              │
 │                │               │                ◄───────────────┤              │
 │                │               │                │   (repeat)    │              │
 │                │               │                │               │              │
 │                │               │                │  Write data   │              │
 │                │               │                ├──────────────────────────────►│
 │                │               │                │               │              │
 │                │               │  Exit code 0   │               │              │
 │                │               ◄────────────────┤               │              │
 │                │               │                │               │              │
 │                │  Copy to      │                │               │              │
 │                │  public/data/ │                │               │              │
 │                │               │                │               │              │
 │                │  Success      │                │               │              │
 │                ◄───────────────┤                │               │              │
 │                │               │                │               │              │
 │                │  GET /data/packages.db.json    │               │              │
 │                ├───────────────────────────────────────────────────────────────►│
 │                │                                │               │              │
 │                │  JSON data                     │               │              │
 │                ◄────────────────────────────────────────────────────────────────┤
 │                │                                │               │              │
 │  Dashboard     │                                │               │              │
 │  Updated ✅    │                                │               │              │
 ◄────────────────┤                                │               │              │
 │                │                                │               │              │
```

## State Machine

```
┌─────────────┐
│   Initial   │
│   State     │
└──────┬──────┘
       │
       │ User clicks "Scan Repositories"
       │
       ▼
┌─────────────┐
│  Scanning   │
│   State     │  ◄────┐
│             │       │
│ - Button    │       │ Error occurs
│   disabled  │       │
│ - Spinner   │       │
│   shown     │       │
│ - Status:   │       │
│   "Scanning"│       │
└──────┬──────┘       │
       │              │
       │ Scan         │
       │ completes    │
       │ successfully │
       ▼              │
┌─────────────┐       │
│  Reloading  │       │
│   State     │       │
│             │       │
│ - Status:   │       │
│   "Reloading│       │
│    data..." │       │
└──────┬──────┘       │
       │              │
       │ Data loaded  │
       ▼              │
┌─────────────┐       │
│  Success    │       │
│   State     │       │
│             │       │
│ - Status:   │       │
│   "Success" │       │
│ - Auto-     │       │
│   clear 3s  │       │
└──────┬──────┘       │
       │              │
       │ Timer        │
       │ expires      │
       ▼              │
┌─────────────┐       │
│   Ready     │       │
│   State     │───────┘
│             │
│ - Button    │
│   enabled   │
│ - No status │
└─────────────┘
```

## Error Handling Flow

```
                    Scan Request
                         │
                         ▼
                 ┌───────────────┐
                 │ Validate .env │
                 └───────┬───────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
    Missing          Valid            Invalid
      .env            .env             token
        │                │                │
        ▼                ▼                ▼
   ┌────────┐     ┌───────────┐    ┌──────────┐
   │ Return │     │ Spawn CLI │    │  Return  │
   │  400   │     │  Process  │    │   401    │
   └────────┘     └─────┬─────┘    └──────────┘
                        │
           ┌────────────┼────────────┐
           │            │            │
       Success      Network      Rate Limit
           │         Error         Exceeded
           ▼            │            │
   ┌───────────┐        ▼            ▼
   │ Copy File │   ┌────────┐   ┌────────┐
   └─────┬─────┘   │ Return │   │ Return │
         │         │  500   │   │  429   │
         ▼         └────────┘   └────────┘
   ┌───────────┐
   │  Return   │
   │   200     │
   └───────────┘
```

---

**Visual Guide**: This document shows the complete architecture of the scan-from-UI feature with diagrams for system overview, data flow, component interaction, file layout, sequence diagram, state machine, and error handling.
