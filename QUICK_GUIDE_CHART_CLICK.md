# Interactive Chart Click Feature - Quick Guide

## 🎯 How to Use

### Step 1: Click a Chart

Click any bar or pie slice to see details

```
Bar Chart          Pie Chart
┌──────┐          ◢████◣
│      │          ███◣ ◢██
│  ██  │ ← Click  ██████  ← Click
│████  │          ◥████◤
└──────┘
```

### Step 2: View Repository Table

Table appears below showing all repositories using that package

```
┌────────────────────────────────────────────┐
│ Repositories Using: react               X  │
│ 150 repositories • 8 versions              │
├────────────────────────────────────────────┤
│ [Search...] [Type Filter] [Sort By ↑]     │
├────────────────────────────────────────────┤
│ Repository    │ Version │ Type    │ Link  │
│ org/app       │ 18.2.0  │ Dep     │ →     │
│ org/service   │ 18.2.0  │ DevDep  │ →     │
│ org/dashboard │ 18.1.0  │ Dep     │ →     │
└────────────────────────────────────────────┘
```

### Step 3: Filter & Sort

Use controls to narrow down results

**Search**: Type repository name

```
[Search: frontend___] → Shows only "frontend" repos
```

**Filter**: Select dependency type

```
[Type: Dev Dependency ▾] → Shows only devDependencies
```

**Sort**: Choose field and direction

```
[Sort By: Version ▾] [↓] → Newest versions first
```

---

## 🔧 Controls

| Control           | Purpose             | Example                           |
| ----------------- | ------------------- | --------------------------------- |
| **Search Box**    | Filter by repo name | "api" finds all API repos         |
| **Type Dropdown** | Filter by dep type  | "Dependency" shows prod deps only |
| **Sort Dropdown** | Choose sort field   | "Version" sorts by version number |
| **Arrow Button**  | Toggle sort order   | ↑ ascending, ↓ descending         |
| **X Button**      | Close table         | Returns to charts-only view       |

---

## 💡 Use Cases

### 1. Find Package in Specific Repo

```
1. Click package in chart
2. Type repo name in search
3. See version and type instantly
```

### 2. Check All Dev Dependencies

```
1. Click package in chart
2. Select "Dev Dependency" from filter
3. See which repos use it for development
```

### 3. Identify Outdated Versions

```
1. Click package in chart
2. Sort by "Version" descending
3. Oldest versions appear at bottom
```

### 4. Count Production Usage

```
1. Click package in chart
2. Filter by "Dependency" type
3. Count shown in header
```

---

## 📊 Table Features

### Columns

- **Repository**: Full repository name (clickable to sort)
- **Version**: Package version used (e.g., "18.2.0")
- **Type**: Badge showing Dependency or Dev Dependency
- **Actions**: "View Repository →" link (opens in new tab)

### Badges

- 🔵 **Blue**: Dependency (production)
- 🟣 **Purple**: Dev Dependency (development)

### Sorting

- **Repository**: Alphabetical (A-Z or Z-A)
- **Version**: String comparison (works for semver)
- **Type**: Alphabetical (dependency → devDependency)

### Real-Time Updates

- Search updates as you type
- Filter applies immediately
- Sort applies on click
- No loading spinners needed (instant)

---

## ⚡ Quick Tips

1. **Double-Click Alternative**: Just click once (no double-click needed)
2. **Clear Filters**: Close and reopen table to reset all filters
3. **Multiple Packages**: Close table, click different package to switch
4. **No Pagination**: All results shown (scroll to see more)
5. **External Links**: Repository links open in new tab

---

## 🎨 Visual Indicators

| Indicator         | Meaning                    |
| ----------------- | -------------------------- |
| Pointer cursor 👆 | Chart element is clickable |
| Blue badge        | Production dependency      |
| Purple badge      | Development dependency     |
| X button          | Click to close table       |
| ↑/↓ arrow         | Current sort direction     |

---

## 🐛 Common Issues

**Q: Clicked chart but nothing happened**
A: Check if you clicked the actual bar/slice (not empty space)

**Q: Table shows "No repositories match"**
A: Clear search box or change filter to "All Types"

**Q: Can't find a repository**
A: Check spelling, search is case-insensitive

**Q: Sort seems wrong**
A: Try toggling sort direction with arrow button

**Q: How to close the table?**
A: Click the X button in top-right corner of table

---

## 📚 Related Features

- **Package Table Tab**: View all packages in sortable table
- **Filter Controls**: Global filters apply to charts
- **Security Dashboard**: See vulnerability details
- **Dependency Graph**: Visualize package relationships

---

**Quick Reference**:

- Click chart → See repositories
- Search → Filter by name
- Type filter → Prod vs Dev
- Sort → Order results
- X button → Close table

**Version**: 3.2.0
