# Repository Table Features - Quick Reference

## 🎯 Quick Start

After clicking a package bar in the chart, you'll see a repository table with these controls:

### Filter Controls (Top of Table)

```
┌─────────────────────────────────────────────────────────┐
│ [Search by repository or version...]  [Type Filter ▼]  │
└─────────────────────────────────────────────────────────┘
```

### Table Headers (Click to Sort)

```
┌──────────────┬─────────┬──────┬─────────┐
│ Repository ↑ │ Version │ Type │ URL     │
├──────────────┼─────────┼──────┼─────────┤
│ Sortable     │ Sort ↓  │ Sort │ Static  │
└──────────────┴─────────┴──────┴─────────┘
```

### Bottom Controls

```
Showing 15 of 42 repositories          [Clear Filters]
```

---

## 🔍 Search Examples

| Search Term | What It Finds                       |
| ----------- | ----------------------------------- |
| `api`       | Repos with "api" in name or version |
| `frontend`  | All frontend repos                  |
| `1.2`       | Any version containing "1.2"        |
| `test`      | Test-related repositories           |

**Features:**

- ✅ Real-time filtering (no submit button)
- ✅ Case-insensitive
- ✅ Searches both repo name and version

---

## 🏷️ Type Filter Options

| Filter               | Shows                         |
| -------------------- | ----------------------------- |
| **All Types**        | Everything (default)          |
| **Dependencies**     | Production dependencies only  |
| **Dev Dependencies** | Development dependencies only |

---

## 🔄 Sorting

### How to Sort

1. Click any column header (Repository, Version, Type)
2. Click again to reverse direction
3. Arrow shows current sort: ↑ (ascending) or ↓ (descending)

### Sort Behavior

- **Repository**: Alphabetical (A-Z or Z-A)
- **Version**: Alphanumeric (1.0.0 → 2.0.0)
- **Type**: Alphabetical (dependency → devDependency)

---

## 🎨 Visual Indicators

### Sort Indicators

```
Repository ↑  ← Currently sorted ascending
Version       ← Not sorted
Type          ← Not sorted
```

### Type Badges

- 🔵 **dependency** - Blue badge
- ⚪ **devDependency** - Gray badge

### Hover Effects

- Headers highlight when hovering (indicates clickable)
- Table rows highlight on hover
- Cursor changes to pointer on sortable headers

---

## ⌨️ Keyboard Shortcuts

| Action            | Key               |
| ----------------- | ----------------- |
| Focus search      | Tab to input      |
| Clear search      | Backspace/Delete  |
| Open type filter  | Tab + Space/Enter |
| Navigate dropdown | Arrow keys        |

---

## 🔥 Power User Combos

### Combo 1: Find Test Dev Dependencies

1. Type "test" in search
2. Select "Dev Dependencies" from dropdown
3. Result: All test-related devDependencies

### Combo 2: Check Version Spread

1. Click "Version" header to sort
2. View version distribution from oldest to newest
3. Click again to reverse (newest first)

### Combo 3: Production API Usage

1. Select "Dependencies" from dropdown
2. Type "api" in search
3. Click "Repository" to sort alphabetically
4. Result: Organized view of production API packages

---

## 🧹 Reset & Clear

### Clear Filters Button

- Appears when search or type filter is active
- One-click reset to show all repositories
- Preserves sort settings

### Clear Selection Button

- Hides entire table
- Returns to chart view
- Resets all filters and sort

---

## 📊 Result Counter

Shows: `Showing X of Y repositories`

- **X** = Filtered results
- **Y** = Total repositories

Updates in real-time as you type/filter!

---

## 💡 Pro Tips

1. **Start Broad**: Begin with type filter, then narrow with search
2. **Sort First**: Sort by your preferred column before filtering
3. **Clear Often**: Use "Clear Filters" to start fresh searches
4. **Version Check**: Sort by version to identify outdated packages
5. **Name Pattern**: Search for org name to group related repos

---

## ⚡ Performance

| Repos   | Speed     | Notes                       |
| ------- | --------- | --------------------------- |
| < 50    | Instant   | No noticeable delay         |
| 50-200  | Very Fast | <50ms per operation         |
| 200-500 | Fast      | <200ms per operation        |
| 500+    | Good      | May benefit from pagination |

---

## 🐛 Troubleshooting

### No Results Showing

- Check if filters are too restrictive
- Click "Clear Filters" to reset
- Verify search term spelling

### Sort Not Working

- Click header (not the cell)
- Look for cursor pointer on hover
- Arrow should appear when active

### Search Not Finding Known Repo

- Check for typos
- Try partial match (e.g., "api" instead of "api-client")
- Remember: search is case-insensitive

---

## 📱 Mobile Tips

- Table scrolls horizontally on small screens
- Tap-friendly filter controls
- Sort arrows visible on mobile
- Search input is full-width responsive

---

**Quick Access**: This feature is available in the **Overview** tab after clicking any package bar in the chart.

**Need Help?** See full documentation in `SORTING_FILTERING_GUIDE.md`
