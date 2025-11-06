# GitHub Enterprise Package Scanner

A TypeScript/Node.js tool to scan GitHub Enterprise repositories and analyze npm package usage across your organization.

## Features

### Core Scanning

- 🔍 Scan all repositories in GitHub Enterprise
- 📊 Generate HTML reports of npm package usage
- 🔎 **Hybrid search** - database first, then GitHub in background for best performance
- 🧑‍💻 Search for actual code usage within source files
- 📈 Check npm registry for latest version information
- ⚡ **Performance optimized** - 100-200x faster with parallel processing and caching

### Database & Analytics

- 🗄️ **Local JSON database** for historical tracking and advanced queries
- 💾 Save reports to disk with filtering and sorting options
- 📊 **Database analytics** for outdated packages, dependency analysis, and usage trends
- ⚡ **Instant results** from database with optional background updates

### Web Application

- 🌐 **Modern React interface** for viewing and analyzing reports
- 🚀 **One-click repository scanning** directly from the UI
- � **Auto-reload** - Automatically loads latest scan data on startup
- 📊 **Interactive visualizations** - Click charts to drill down into details
- 🎯 **Advanced filtering** - Search, sort, and filter package data
- � **Responsive design** - Works on desktop, tablet, and mobile

## Prerequisites

- Node.js 16.0.0 or higher
- GitHub Enterprise access token with repository read permissions

## Installation

1. Clone this repository
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file with your configuration:

   ```bash
   cp .env.example .env
   ```

4. Edit `.env` with your GitHub Enterprise details

## Configuration

### GitHub Enterprise Setup

1. **Create a Personal Access Token**:

   - Go to your GitHub Enterprise: `https://your-github-enterprise.com/settings/tokens`
   - Click "Generate new token" → "Generate new token (classic)"
   - Set expiration and select scopes:
     - ✅ `repo` (Full control of private repositories)
     - ✅ `read:org` (Read org and team membership, read org projects)
   - Copy the generated token

2. **Create Environment Configuration**:

   ```bash
   cp .env.example .env
   ```

3. **Edit `.env` file** with your GitHub Enterprise details:

   ```env
   # Your GitHub Enterprise personal access token
   GITHUB_TOKEN=ghp_your_actual_token_here

   # Your GitHub Enterprise API URL
   GITHUB_BASE_URL=https://your-github-enterprise.com/api/v3

   # Organization name to scan
   GITHUB_ORG=your-organization-name

   # Optional: Rate limiting (milliseconds between requests)
   RATE_LIMIT_DELAY=1000

   # Optional: Reports directory
   REPORTS_DIR=reports
   ```

### Required Environment Variables

| Variable          | Description                                 | Example                             |
| ----------------- | ------------------------------------------- | ----------------------------------- |
| `GITHUB_TOKEN`    | Personal access token with repo permissions | `ghp_abc123...`                     |
| `GITHUB_BASE_URL` | GitHub Enterprise API base URL              | `https://github.company.com/api/v3` |
| `GITHUB_ORG`      | Organization name to scan                   | `my-company`                        |

## Usage

### Build the project

```bash
npm run build
```

### Scan all repositories and generate report

```bash
npm run scan
```

### Search for a specific package

```bash
# Hybrid search (database first, then GitHub in background)
npm run search -- --package express

# Database-only search (fastest, no GitHub API calls)
npm run search -- --package express --no-background-search
```

### Search for code usage of a package

```bash
npm run cli code-search --package react --org your-org
```

### Database Commands

```bash
# Show database statistics
npm run cli db stats

# Find outdated packages
npm run cli db outdated --limit 10

# Get package details
npm run cli db package --package express

# Analyze dependencies
npm run cli db dependencies --package lodash

# Search packages
npm run cli db search --package react --outdated
```

### Web Application

```bash
# Start the web viewer (from web-app directory)
cd web-app
npm run dev

# Open browser to http://localhost:3000
```

**New Features:**

- 🚀 **One-Click Scanning** - Trigger repository scans directly from the UI
- 📊 **Auto-Load** - Automatically loads latest scan data on startup
- 🔄 **Auto-Refresh** - Dashboard updates automatically after scan completes
- 📁 **File Upload** - Upload different JSON reports for analysis
- 📈 **Interactive Charts** - Click charts to drill down into package details

See [SCAN_FROM_UI.md](./SCAN_FROM_UI.md) for complete UI scanning documentation and [QUICK_START_SCAN.md](./QUICK_START_SCAN.md) for a quick start guide.

See [DATABASE.md](./DATABASE.md) for complete database documentation and [HYBRID-SEARCH.md](./HYBRID-SEARCH.md) for details on the new hybrid search functionality.

### Development mode (with TypeScript compilation)

```bash
npm run dev
```

## Reports

Reports are generated in the `reports/` directory with the following structure:

- `package-usage-report-{timestamp}.html` - Complete package usage report
- `search-{package-name}-{timestamp}.html` - Specific package search results
- `code-search-{package-name}-{timestamp}.html` - Code usage search results
- `data/` - JSON data files used for reports

## Database

The tool maintains a local JSON database at `data/packages.db.json` that stores:

- **Package usage history** across all scans
- **Repository information** and package dependencies
- **Version tracking** and outdated package detection
- **Dependency relationships** and usage analytics

### Database Features

- **Persistent storage** - Data is retained across scans
- **Historical tracking** - See when packages were first/last used
- **Advanced queries** - Find outdated packages, analyze dependencies
- **Usage analytics** - Most used packages, language distribution
- **Dependency mapping** - See which packages depend on others

For complete database documentation, see [DATABASE.md](./DATABASE.md).

## Report Features

- Filter by package name, version, or repository
- Sort by usage count, package name, or last updated
- Links to npm registry for version checking
- Repository links for easy navigation
- Responsive HTML design
- Timestamped filenames for version control

## License

MIT
