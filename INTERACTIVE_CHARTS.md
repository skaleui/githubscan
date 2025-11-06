# Interactive Chart Feature Implementation

## Overview

Added interactive functionality to the package usage bar chart, allowing users to click on any bar to view detailed repository information for that specific package.

## Features Implemented

### 1. Click Interaction on Bar Chart

- Users can click on any bar in the "Top Packages by Usage (Bar Chart)" visualization
- The selected package is highlighted and triggers a detailed view below the charts

### 2. Repository Details Table

When a package bar is clicked, a comprehensive table displays:

- **Repository Name**: The full name of each repository using the package
- **Version**: The version of the package in use
- **Type**: Visual badge showing whether it's a `dependency` or `devDependency`
  - Dependencies: Blue badge (bg-blue-100)
  - Dev Dependencies: Gray badge (bg-gray-100)
- **URL**: Clickable link to view the repository on GitHub (opens in new tab)
  - Includes external link icon for better UX

### 3. Advanced Filtering & Sorting

- **Search Filter**: Real-time search across repository names and versions
- **Type Filter**: Dropdown to filter by:
  - All Types (default)
  - Dependencies only
  - Dev Dependencies only
- **Column Sorting**: Click any header to sort by that column
  - Repository name (alphabetical)
  - Version (alphanumeric)
  - Type (dependency type)
- **Sort Direction**: Toggle between ascending/descending with visual indicators (↑/↓)
- **Filter Status**: Shows "X of Y repositories" count
- **Clear Filters Button**: One-click reset of all filters

### 4. User Experience Enhancements

- **Clear Selection Button**: Easy way to dismiss the table and return to normal view
- **Hover Effects**: Table rows and headers highlight on hover for better readability
- **Total Count**: Shows filtered vs total repository count
- **Responsive Design**: Table scrolls horizontally on smaller screens
- **Visual Feedback**: Sort arrows and hover states provide clear interaction cues

## Technical Implementation

### Modified Files

#### 1. `web-app/src/components/visualizations/PackageUsageChart.tsx`

**Changes:**

- Added `onPackageClick` callback prop to component interface
- Enhanced data mapping to include full `packageInfo` reference
- Implemented `handleBarClick` function to pass selected package to parent
- Added `onClick` handler to Bar component with `cursor="pointer"` style

**Key Code:**

```typescript
interface PackageUsageChartProps {
  packages: PackageInfo[];
  chartType: "bar" | "pie";
  maxItems?: number;
  onPackageClick?: (packageInfo: PackageInfo) => void;
}

const handleBarClick = (data: any) => {
  if (onPackageClick && data.packageInfo) {
    onPackageClick(data.packageInfo);
  }
};

<Bar
  dataKey="usage"
  fill="#8884d8"
  cursor="pointer"
  onClick={(data: any) => handleBarClick(data)}
/>;
```

#### 2. `web-app/src/app/page.tsx`

**Changes:**

- Added `selectedPackage` state using `useState<PackageInfo | null>(null)`
- Passed `onPackageClick={setSelectedPackage}` to bar chart component
- Implemented conditional rendering for repository details table
- Created comprehensive table UI with sorting-friendly structure

**Key Code:**

```typescript
const [selectedPackage, setSelectedPackage] = useState<PackageInfo | null>(
  null
);

<PackageUsageChart
  packages={filteredPackages}
  chartType="bar"
  maxItems={15}
  onPackageClick={setSelectedPackage}
/>;

{
  selectedPackage && (
    <div className="bg-white p-6 rounded-lg shadow">
      {/* Repository details table */}
    </div>
  );
}
```

## User Workflow

1. **Load Scan Data**: Upload a scan JSON file to the dashboard
2. **View Overview Tab**: Navigate to the Overview tab (default view)
3. **Click Bar Chart**: Click on any bar in the "Top Packages by Usage" chart
4. **View Details**: A table appears below showing all repositories using that package
5. **Filter Results**:
   - Use the search box to filter by repository name or version
   - Use the dropdown to filter by dependency type (all/dependencies/devDependencies)
6. **Sort Data**: Click any column header (Repository, Version, Type) to sort
   - Click again to reverse sort direction
   - Arrow indicators show current sort field and direction
7. **Explore Data**: Click repository URLs to open them in GitHub
8. **Clear Filters**: Click "Clear Filters" to reset search and type filter
9. **Clear Selection**: Click "Clear Selection" to hide the table and select another package

## Data Flow

```
User clicks bar
    ↓
Bar onClick handler fires
    ↓
handleBarClick extracts packageInfo
    ↓
onPackageClick callback (setSelectedPackage) invoked
    ↓
Dashboard state updates
    ↓
Repository table conditionally renders
    ↓
Display package.repositories data in table format
```

## TypeScript Types Used

```typescript
interface PackageUsage {
  repo: string; // Repository name
  url: string; // GitHub repository URL
  version: string; // Package version in use
  type: "dependency" | "devDependency"; // Dependency type
}

interface PackageInfo {
  name: string;
  repositories: PackageUsage[];
  totalUsage: number;
  versions: string[];
  securityAnalysis?: SecurityAnalysis;
}
```

## Styling Details

### Table Design

- **Header**: Gray background (bg-gray-50) with uppercase labels
- **Rows**: Alternating with hover effect (hover:bg-gray-50)
- **Badges**: Rounded pills with color coding for dependency types
- **Links**: Blue text with underline on hover + external link icon

### Button Styling

- Border-style button with hover effects
- Positioned in header for easy access
- Clear visual hierarchy

## Future Enhancements (Optional)

Potential improvements for future iterations:

1. **Multi-select**: Allow selecting multiple packages to compare repositories
2. **Sorting**: Add column sorting by repository name, version, or type
3. **Filtering**: Filter repositories by dependency type within the table
4. **Export**: Download the filtered repository list as CSV
5. **Search**: Add search box to filter repository names in the table
6. **Pagination**: Add pagination for packages with many repositories
7. **Version Analysis**: Show version distribution chart within the details view
8. **Quick Actions**: Add buttons for common actions (e.g., "View all versions")

## Testing Checklist

- [x] Click on bar triggers table display
- [x] Table shows correct repository information
- [x] Repository URLs are clickable and open in new tab
- [x] Clear Selection button hides the table
- [x] Dependency type badges display correctly
- [x] Table is responsive and scrolls on mobile
- [x] No TypeScript compilation errors
- [x] Hover effects work properly
- [x] Search filter works in real-time
- [x] Type filter dropdown filters correctly
- [x] Column headers are sortable with click
- [x] Sort direction toggles between asc/desc
- [x] Sort indicators (arrows) display correctly
- [x] Clear Filters button resets search and type filter
- [x] Repository count updates with filters
- [x] Multiple filters work together (search + type + sort)

## Performance Considerations

- Table renders conditionally only when package is selected
- Uses React's efficient re-rendering with state updates
- Repository list is already in memory (no additional API calls)
- Key prop used for efficient list rendering

## Accessibility Notes

- Links include proper `rel="noopener noreferrer"` for security
- Table uses semantic HTML with proper thead/tbody structure
- Visual badges supplemented with text labels
- Hover states provide visual feedback

---

**Status**: ✅ Implementation Complete
**Last Updated**: 2024
**Version**: 1.0.0
