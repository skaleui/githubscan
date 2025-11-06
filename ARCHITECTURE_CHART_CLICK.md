# Interactive Chart Flow - Visual Diagram

## Complete User Flow

```
┌────────────────────────────────────────────────────────────────┐
│                        DASHBOARD VIEW                          │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │                    📊 Overview Tab                        │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌────────────────────────┐  ┌────────────────────────────┐  │
│  │   Bar Chart            │  │   Pie Chart                │  │
│  │                        │  │                            │  │
│  │   ┌──┐                 │  │      ◢████◣                │  │
│  │   │██│ ← Click here    │  │      ███◣ ◢██ ← Or here   │  │
│  │   │██│  (react)        │  │      ██████               │  │
│  │   └──┘                 │  │      ◥████◤                │  │
│  │                        │  │                            │  │
│  └────────────────────────┘  └────────────────────────────┘  │
│                                                                │
│                          ⬇️                                     │
│                    (User clicks)                               │
│                          ⬇️                                     │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ 📋 Repositories Using: react                          [X]│ │
│  │ 150 repositories • 8 versions                            │ │
│  │                                                           │ │
│  │ ┌────────────┐ ┌──────────────┐ ┌────────────────────┐  │ │
│  │ │ Search     │ │ Type Filter  │ │ Sort By       [↑] │  │ │
│  │ │ [frontend] │ │ [All Types▾] │ │ [Repository▾]     │  │ │
│  │ └────────────┘ └──────────────┘ └────────────────────┘  │ │
│  │                                                           │ │
│  │ ┌─────────────────────────────────────────────────────┐ │ │
│  │ │ Repository        │ Version │ Type    │ Actions    │ │ │
│  │ ├───────────────────┼─────────┼─────────┼────────────┤ │ │
│  │ │ org/frontend-app  │ 18.2.0  │ 🔵 Dep  │ View →     │ │ │
│  │ │ org/api-service   │ 18.2.0  │ 🟣 Dev  │ View →     │ │ │
│  │ │ org/dashboard     │ 18.1.0  │ 🔵 Dep  │ View →     │ │ │
│  │ │ ...               │ ...     │ ...     │ ...        │ │ │
│  │ └─────────────────────────────────────────────────────┘ │ │
│  │                                                           │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

## State Transitions

```
┌───────────────┐
│ Initial State │
│               │
│ - Charts      │
│   visible     │
│ - No table    │
│   shown       │
└───────┬───────┘
        │
        │ User clicks bar/slice
        ▼
┌───────────────┐
│ Table Shown   │
│               │
│ - Charts stay │
│ - Table       │
│   appears     │
│ - Filters     │
│   reset       │
└───────┬───────┘
        │
        ├──────────────────────────┐
        │                          │
        │ User types in search     │ User changes filter
        ▼                          ▼
┌───────────────┐         ┌───────────────┐
│ Search Active │         │ Filter Active │
│               │         │               │
│ - Table       │         │ - Table shows │
│   filters     │         │   only        │
│   in          │         │   matching    │
│   real-time   │         │   type        │
└───────┬───────┘         └───────┬───────┘
        │                          │
        └────────────┬─────────────┘
                     │
                     │ User clicks sort
                     ▼
            ┌───────────────┐
            │ Sort Active   │
            │               │
            │ - Table       │
            │   reorders    │
            │ - Filters     │
            │   maintained  │
            └───────┬───────┘
                    │
                    │ User clicks X or different package
                    ▼
            ┌───────────────┐
            │ Reset State   │
            │               │
            │ - Table       │
            │   closes or   │
            │   switches    │
            └───────────────┘
```

## Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      PAGE COMPONENT                          │
│                                                               │
│  State:                                                       │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ selectedPackage: PackageInfo | null                 │    │
│  │ repositorySearchTerm: string                        │    │
│  │ repositoryTypeFilter: "all" | "dependency" | ...    │    │
│  │ repositorySortField: "repo" | "version" | "type"    │    │
│  │ repositorySortDirection: "asc" | "desc"             │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  Handler:                                                     │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ handlePackageClick(packageInfo: PackageInfo) {      │    │
│  │   setSelectedPackage(packageInfo)                   │    │
│  │   setRepositorySearchTerm("")                       │    │
│  │   setRepositoryTypeFilter("all")                    │    │
│  │ }                                                    │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                               │
│  ┌──────────────────────┐        ┌──────────────────────┐   │
│  │   Bar Chart          │        │   Pie Chart          │   │
│  │                      │        │                      │   │
│  │ Props:               │        │ Props:               │   │
│  │ - packages           │        │ - packages           │   │
│  │ - onPackageClick ────┼────────┼─→ onPackageClick     │   │
│  │                      │        │                      │   │
│  └──────────────────────┘        └──────────────────────┘   │
│                                                               │
│  ┌───────────────────────────────────────────────────────┐  │
│  │              Repository Details Table                 │  │
│  │                                                        │  │
│  │  Rendering:                                            │  │
│  │  selectedPackage?.repositories                         │  │
│  │    .filter(repo => {                                   │  │
│  │      matchesSearch && matchesType                      │  │
│  │    })                                                  │  │
│  │    .sort((a, b) => {                                   │  │
│  │      sortLogic based on field & direction              │  │
│  │    })                                                  │  │
│  │    .map(repo => <TableRow ... />)                      │  │
│  │                                                        │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

## Component Interaction

```
         PackageUsageChart (Bar)
                 │
                 │ 1. User clicks bar
                 │
                 ▼
         handleBarClick(data)
                 │
                 │ 2. Extract packageInfo
                 │
                 ▼
         onPackageClick(packageInfo) ────┐
                                          │
         PackageUsageChart (Pie)         │ 3. Call parent handler
                 │                        │
                 │ 1. User clicks slice   │
                 │                        │
                 ▼                        │
         handlePieClick(data)             │
                 │                        │
                 │ 2. Extract packageInfo │
                 │                        │
                 ▼                        │
         onPackageClick(packageInfo) ────┘
                                          │
                                          ▼
                               Dashboard Component
                                          │
                               handlePackageClick()
                                          │
                                ┌─────────┴─────────┐
                                │                    │
                    setSelectedPackage(pkg)   Reset filters
                                │                    │
                                └─────────┬──────────┘
                                          │
                                          ▼
                                 Table Re-renders
                                          │
                    ┌─────────────────────┼─────────────────────┐
                    │                     │                     │
              Filter by            Sort by              Display
               search              field +              rows
                  &                direction
                type
```

## Filter & Sort Pipeline

```
selectedPackage.repositories (Array<PackageUsage>)
        │
        │ 150 repositories
        │
        ▼
    .filter(repo => {
        matchesSearch: repo.repo.includes(searchTerm)
        matchesType: typeFilter === "all" || repo.type === typeFilter
        return matchesSearch && matchesType
    })
        │
        │ After filter: 45 repositories
        │
        ▼
    .sort((a, b) => {
        switch (sortField) {
            case "repo": compare a.repo vs b.repo
            case "version": compare a.version vs b.version
            case "type": compare a.type vs b.type
        }
        if (sortDirection === "desc") reverse comparison
    })
        │
        │ After sort: 45 repositories (ordered)
        │
        ▼
    .map((repo, index) => (
        <TableRow
            key={repo.repo + index}
            repository={repo.repo}
            version={repo.version}
            type={repo.type}
            url={repo.url}
        />
    ))
        │
        │ Render 45 table rows
        │
        ▼
    Display in table
```

## Search Behavior

```
User Types: "frontend"
     │
     ▼
onChange event fires
     │
     ▼
setRepositorySearchTerm("frontend")
     │
     ▼
Component re-renders
     │
     ▼
Table .filter() runs
     │
     ├─ "org/frontend-app" → MATCH ✅
     ├─ "org/backend-api" → NO MATCH ❌
     ├─ "org/frontend-dashboard" → MATCH ✅
     └─ "org/service" → NO MATCH ❌
     │
     ▼
Display 2 matching rows
```

## Type Filter Behavior

```
User Selects: "Dev Dependency"
     │
     ▼
onChange event fires
     │
     ▼
setRepositoryTypeFilter("devDependency")
     │
     ▼
Component re-renders
     │
     ▼
Table .filter() runs
     │
     ├─ repo.type === "dependency" → NO MATCH ❌
     ├─ repo.type === "devDependency" → MATCH ✅
     ├─ repo.type === "dependency" → NO MATCH ❌
     └─ repo.type === "devDependency" → MATCH ✅
     │
     ▼
Display only devDependency rows
```

## Sort Behavior

```
User Clicks: Sort by "Version" + Ascending (↑)
     │
     ▼
setState calls:
  - setRepositorySortField("version")
  - setRepositorySortDirection("asc")
     │
     ▼
Component re-renders
     │
     ▼
Table .sort() runs
     │
     │ Compare versions as strings:
     │
     ├─ "18.2.0" vs "18.1.0" → "18.1.0" first
     ├─ "18.1.0" vs "17.0.0" → "17.0.0" first
     └─ "18.2.0" vs "19.0.0" → "18.2.0" first
     │
     ▼
Display rows in order:
  17.0.0, 18.1.0, 18.2.0, 19.0.0
```

## Close/Reset Flow

```
User clicks X button
     │
     ▼
onClick={() => setSelectedPackage(null)}
     │
     ▼
selectedPackage = null
     │
     ▼
Conditional render checks:
  {selectedPackage && <Table />}
     │
     │ selectedPackage is null
     │
     ▼
Table does not render
     │
     ▼
Back to charts-only view
```

---

**Legend**:

- 🔵 Blue badge = Dependency (production)
- 🟣 Purple badge = Dev Dependency (development)
- [x] = Close button
- ▾ = Dropdown indicator
- → = External link
- ↑/↓ = Sort direction toggle
