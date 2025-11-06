# Database Functionality

The Enterprise GitHub Scanner now includes a comprehensive JSON-based database that stores and tracks npm package usage across your GitHub Enterprise repositories.

## Overview

The database automatically stores data from each scan, allowing you to:

- Track package usage over time
- Identify outdated packages
- Find which repositories use specific packages
- Analyze dependency relationships
- Query historical data

## Database Schema

The database is stored as a JSON file at `data/packages.db.json` and contains:

### Packages

- **Package records**: Complete information about each npm package found
- **Usage history**: Which repositories use each package and when
- **Version tracking**: All versions found with usage counts
- **NPM integration**: Latest version information from npm registry

### Repositories

- **Repository records**: Information about each scanned repository
- **Package references**: All packages used by each repository
- **Historical tracking**: When packages were first/last seen

### Scans

- **Scan metadata**: Information about each scan performed
- **Statistics**: Summary data for each scan

## CLI Commands

### Database Statistics

```bash
npm run cli db stats
```

Shows overall database statistics including:

- Total packages and repositories
- Number of scans performed
- Most used packages
- Language distribution

### Outdated Packages

```bash
npm run cli db outdated [--limit 20]
```

Lists packages that have newer versions available on npm.

**Options:**

- `--limit <number>`: Limit number of results (default: 20)

### Package Information

```bash
npm run cli db package --package <packageName>
```

Shows detailed information about a specific package:

- Usage statistics
- Version distribution
- Repositories using the package
- NPM information

**Required:**

- `--package <packageName>`: The package name to query

### Dependency Analysis

```bash
npm run cli db dependencies [--package <packageName>] [--limit 20]
```

Shows dependency relationships:

- Without `--package`: Lists most depended-upon packages
- With `--package`: Shows which repositories depend on that package

**Options:**

- `--package <packageName>`: Show dependencies for specific package
- `--limit <number>`: Limit number of results (default: 20)

### Package Search

```bash
npm run cli db search [options]
```

Search packages in the database with various filters:

**Options:**

- `--package <pattern>`: Package name pattern
- `--version <version>`: Specific version
- `--type <type>`: Dependency type (dependency|devDependency)
- `--language <language>`: Programming language
- `--outdated`: Show only outdated packages
- `--limit <number>`: Limit number of results (default: 50)

## Database Integration

### Automatic Updates

The database is automatically updated every time you run a scan:

```bash
npm run cli scan --org your-org
```

### Data Persistence

- Data is stored locally in JSON format
- Historical information is preserved across scans
- Timestamps track when packages were first/last seen

### Query Performance

- Efficient in-memory queries
- Indexed by package names and repository names
- Suitable for organizations with thousands of repositories

## Example Usage Scenarios

### 1. Find Outdated Packages

```bash
# Show top 10 outdated packages
npm run cli db outdated --limit 10
```

### 2. Analyze React Usage

```bash
# Find all packages with "react" in the name
npm run cli db search --package react

# Get detailed info about React
npm run cli db package --package react
```

### 3. Security Audit

```bash
# Find all packages used as dependencies (not devDependencies)
npm run cli db search --type dependency

# Check which repos use a specific vulnerable package
npm run cli db package --package vulnerable-package-name
```

### 4. Language Analysis

```bash
# Show repository language distribution
npm run cli db stats

# Find packages used in TypeScript projects
npm run cli db search --language TypeScript
```

### 5. Dependency Management

```bash
# Find most critical packages (most dependents)
npm run cli db dependencies --limit 10

# See what depends on lodash
npm run cli db dependencies --package lodash
```

## Database File Location

The database is stored at:

```
data/packages.db.json
```

You can backup this file to preserve historical data or transfer it between environments.

## Data Structure

The database tracks:

1. **Package Evolution**: When packages are added/removed from repositories
2. **Version Trends**: Which versions are being adopted over time
3. **Repository Health**: Which repositories are keeping packages up to date
4. **Usage Patterns**: Which packages are most critical to your organization

This enables powerful analytics and decision-making for package management across your enterprise.
