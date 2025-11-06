# Data Validation & Error Handling Guide

## Overview

The dashboard now includes robust data validation to handle incomplete or malformed scan JSON files gracefully.

## Problem Solved

**Error**: `Cannot read properties of undefined (reading 'totalRepos')`

**Root Cause**: Scan data JSON files may not always include the `summary` object or other expected fields.

## Solution Implemented

### 1. File Upload Normalization

When a JSON file is uploaded, the data is normalized to ensure all required fields exist with safe defaults:

```typescript
const normalizedData: ScanData = {
  scanDate: scanData.scanDate || new Date().toISOString(),
  organization: scanData.organization || "Unknown",
  repositories: scanData.repositories || [],
  packages: scanData.packages || [],
  summary: scanData.summary || {
    totalRepos: scanData.repositories?.length || 0,
    reposWithPackageJson:
      scanData.repositories?.filter((r) => r.dependencies || r.devDependencies)
        .length || 0,
    totalPackages:
      scanData.packages?.reduce((sum, p) => sum + p.totalUsage, 0) || 0,
    uniquePackages: scanData.packages?.length || 0,
  },
};
```

### 2. Optional Chaining in UI

All data access uses optional chaining (`?.`) with fallback values:

```typescript
// Stats Cards
value={data.summary?.totalRepos || data.repositories?.length || 0}
subtitle={`${data.summary?.reposWithPackageJson || 0} with package.json`}

// Header Info
Organization: {data.organization || "Unknown"}
Scanned: {data.scanDate ? new Date(data.scanDate).toLocaleDateString() : "N/A"}
```

## Supported Data Formats

## Supported Data Formats

### Complete Format (Ideal)

```json
{
  "scanDate": "2024-11-03T12:00:00Z",
  "organization": "my-org",
  "repositories": [...],
  "packages": [...],
  "summary": {
    "totalRepos": 50,
    "reposWithPackageJson": 42,
    "totalPackages": 500,
    "uniquePackages": 120
  }
}
```

### Minimal Format (Now Supported)

```json
{
  "repositories": [...],
  "packages": [...]
}
```

### Database Format (Now Supported) - `packages.db.json`

```json
{
  "version": "1.0.0",
  "lastUpdated": "2025-11-03T22:39:09.617Z",
  "packages": {
    "typescript": {
      "id": "typescript",
      "packageName": "typescript",
      "repositories": [
        {
          "repoId": "org/repo1",
          "repoName": "repo1",
          "repoFullName": "org/repo1",
          "repoUrl": "https://github.com/org/repo1",
          "version": "^5.1.6",
          "type": "devDependency",
          "language": "TypeScript"
        }
      ]
    }
  }
}
```

### Legacy Format (Now Supported)

```json
{
  "packages": [
    {
      "name": "@types/node",
      "repositories": [...],
      "totalUsage": 15,
      "versions": ["18.0.0"]
    }
  ]
}
```

### Minimal Format (Now Supported)

```json
{
  "repositories": [...],
  "packages": [...]
}
```

### Legacy Format (Now Supported)

```json
{
  "packages": [
    {
      "name": "@types/node",
      "repositories": [...],
      "totalUsage": 15,
      "versions": ["18.0.0"]
    }
  ]
}
```

## Default Values Applied

| Field                          | Default Value     | Calculation                      |
| ------------------------------ | ----------------- | -------------------------------- |
| `scanDate`                     | Current date/time | `new Date().toISOString()`       |
| `organization`                 | "Unknown"         | String literal                   |
| `repositories`                 | Empty array `[]`  | Empty array                      |
| `packages`                     | Empty array `[]`  | Empty array                      |
| `summary.totalRepos`           | Repository count  | `repositories?.length \|\| 0`    |
| `summary.reposWithPackageJson` | Repos with deps   | Count of repos with dependencies |
| `summary.totalPackages`        | Total usage       | Sum of all `package.totalUsage`  |
| `summary.uniquePackages`       | Package count     | `packages?.length \|\| 0`        |

## Error Handling Flow

```
User uploads JSON file
    ↓
Parse JSON
    ↓
Apply normalization with defaults
    ↓
Validate structure
    ↓
Set normalized data in state
    ↓
Render with safe fallbacks
```

## Safe Data Access Patterns

### ✅ Good (Safe)

```typescript
// Optional chaining with fallback
data.summary?.totalRepos || 0;

// Conditional rendering
{
  data.scanDate ? new Date(data.scanDate).toLocaleDateString() : "N/A";
}

// Array with default
data.repositories || [];

// Nested optional chaining
data.summary?.vulnerabilities?.critical || 0;
```

### ❌ Bad (Unsafe)

```typescript
// Direct access without checking
data.summary.totalRepos; // ❌ May crash if summary is undefined

// No fallback
data.scanDate.toLocaleDateString(); // ❌ May crash if scanDate is undefined

// Assuming array exists
data.repositories.length; // ❌ May crash if repositories is undefined
```

## Handling Malformed Data

### Case 1: Missing Summary

**Before:** App crashes with "Cannot read properties of undefined"
**After:** Summary is calculated from available data

### Case 2: Empty Packages Array

**Before:** Stats show undefined/NaN
**After:** Stats show 0 with appropriate messages

### Case 3: Missing Repositories

**Before:** Dependency graph crashes
**After:** Shows empty state with message

### Case 4: Invalid Date

**Before:** "Invalid Date" displayed
**After:** Shows "N/A" or current date

## User-Facing Error Messages

### File Parse Error

```
Error parsing file. Please ensure it's a valid JSON file.
```

Shown when: JSON parsing fails

### Empty Data Set

The UI gracefully handles empty datasets:

- Stats show 0 values
- Charts display "No packages to display"
- Tables show empty states

## Testing Different Data Formats

### Test 1: Complete Data

```json
{
  "scanDate": "2024-11-03T12:00:00Z",
  "organization": "acme-corp",
  "repositories": [{"name": "repo1", "url": "...", ...}],
  "packages": [{"name": "react", "totalUsage": 10, ...}],
  "summary": {"totalRepos": 1, ...}
}
```

**Expected**: All stats display correctly

### Test 2: Minimal Data

```json
{
  "packages": [
    { "name": "react", "repositories": [], "totalUsage": 0, "versions": [] }
  ]
}
```

**Expected**:

- Organization: "Unknown"
- Scan Date: Today's date
- Summary calculated automatically

### Test 3: Legacy Format

```json
{
  "results": [{ "package": "lodash", "repos": ["repo1"], "count": 5 }]
}
```

**Expected**: Empty arrays with 0 stats (needs data transformation)

## Debugging Tips

### Check Console for Warnings

The app logs parsing errors to console:

```javascript
console.error("Error parsing file:", error);
```

### Inspect Normalized Data

Add breakpoint after normalization to check:

```typescript
console.log("Normalized Data:", normalizedData);
```

### Verify Data Structure

Check if uploaded JSON matches expected `ScanData` interface:

```typescript
interface ScanData {
  scanDate: string;
  organization: string;
  repositories: RepositoryData[];
  packages: PackageInfo[];
  summary: ScanSummary;
}
```

## Migration Guide

### From Old Scanner Format

If your scanner produces old format, update it to include:

```typescript
// Add summary calculation
const summary = {
  totalRepos: repositories.length,
  reposWithPackageJson: repositories.filter(
    (r) => r.dependencies || r.devDependencies
  ).length,
  totalPackages: packages.reduce((sum, p) => sum + p.totalUsage, 0),
  uniquePackages: packages.length,
};

// Include in output
const scanData = {
  scanDate: new Date().toISOString(),
  organization: process.env.GITHUB_ORG,
  repositories,
  packages,
  summary, // ← Add this
};
```

## Best Practices

1. **Always Use Optional Chaining**: `data?.field` instead of `data.field`
2. **Provide Fallbacks**: Use `||` or `??` for default values
3. **Validate Early**: Normalize data at entry point (file upload)
4. **Log Errors**: Help users understand what went wrong
5. **Test Edge Cases**: Empty arrays, missing fields, null values

## Performance Notes

- Normalization happens once during upload (not on every render)
- Optional chaining has minimal performance impact
- Fallback calculations are memoized where possible

---

**Status**: ✅ Fully Implemented
**Version**: 2.1.0
**Last Updated**: November 3, 2025
**Issue Fixed**: Runtime TypeError for undefined properties
