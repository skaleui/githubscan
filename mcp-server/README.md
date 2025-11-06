# GitHub Enterprise Scanner MCP Server

An MCP (Model Context Protocol) server that exposes GitHub Enterprise package scanning functionality to AI assistants like Claude.

## Version 2.0.0

**What's New:**

- ✅ Fixed script execution (now uses `npm run cli` instead of `npm run scanner`)
- ⚡ Fast mode enabled by default (100-200x faster scanning)
- 🔄 Cache support with `clearCache` option
- 📊 Enhanced database queries (stats, outdated, package details, dependencies, search)
- 🎯 More powerful search with filters (version, type, language, outdated)
- 🗑️ Removed non-functional `analyze_security` tool

## Features

This MCP server provides the following tools:

- **scan_repositories**: Scan all repositories with fast mode (100-200x faster), parallel processing, and caching
- **search_package**: Search for specific npm packages across repositories with version filtering
- **code_search**: Find actual code usage of packages in source files
- **query_database**: Comprehensive database queries (stats, outdated packages, package details, dependencies, search)

## Installation

### Automated Setup (Recommended)

We provide automated setup scripts for both VS Code and Claude Desktop:

**For VS Code:**

```bash
cd mcp-server
./setup-vscode.sh
```

**For Claude Desktop:**

```bash
cd mcp-server
./setup-claude.sh
```

The scripts will:

- Build the server if needed
- Prompt for your GitHub credentials
- Create the configuration files in the correct locations
- Generate a `.env` file for local testing

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed instructions.

### Manual Setup

If you prefer manual setup:

1. Install dependencies:

```bash
cd mcp-server
npm install
```

2. Build the server:

```bash
npm run build
```

3. Configure environment variables (copy `.env.example` to `.env` and fill in values):

```bash
cp .env.example .env
```

## Usage with Claude Desktop

Add this server to your Claude Desktop configuration file:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`

**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "github-scanner": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/mcp-server/build/index.js"],
      "env": {
        "GITHUB_TOKEN": "your_github_token",
        "GITHUB_API_URL": "https://your-github-enterprise.com/api/v3"
      }
    }
  }
}
```

## Usage with VS Code

Add to your VS Code `mcp.json` configuration:

```json
{
  "mcpServers": {
    "github-scanner": {
      "type": "stdio",
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/mcp-server/build/index.js"]
    }
  }
}
```

## Available Tools

### scan_repositories

Scan all repositories in your GitHub Enterprise for package usage with fast mode enabled.

**Parameters:**

- `org` (string, optional): GitHub organization name
- `fast` (boolean, optional): Enable fast mode with parallel processing (default: true)
- `clearCache` (boolean, optional): Clear cache before scanning (default: false)
- `reportsDir` (string, optional): Directory to save reports (default: 'reports')

**Example:**

```
Scan all repositories with fast mode enabled
Scan repositories and clear cache
Scan with organization name "my-org"
```

**Performance:**

- Fast mode: 100-200x faster than normal mode
- Uses parallel processing (20 concurrent requests)
- Smart caching for incremental scans
- Skips archived and forked repositories

### search_package

Find which repositories use a specific package.

**Parameters:**

- `packageName` (string, required): Package to search for
- `version` (string, optional): Specific version

**Example:**

```
Search for repositories using the express package
```

### code_search

Search for actual code usage of a package in source files.

**Parameters:**

- `packageName` (string, required): Package name
- `maxResults` (number, optional): Maximum results (default: 50)

**Example:**

```
Find code that imports or requires lodash
```

### query_database

Query the scan database for comprehensive insights and package information.

**Parameters:**

- `action` (enum, required): One of:
  - `stats`: Overall statistics (total packages, repos, most used packages, language distribution)
  - `outdated`: List outdated packages with version information
  - `package`: Get detailed information about a specific package
  - `dependencies`: Show dependency map (which repos depend on which packages)
  - `search`: Advanced package search with multiple filters
- `packageName` (string, required for 'package', 'dependencies'): Package name
- `limit` (number, optional): Result limit (default: 20)
- `version` (string, optional): Filter by version (for 'search')
- `type` (enum, optional): Filter by type: 'dependency' or 'devDependency' (for 'search')
- `language` (string, optional): Filter by programming language (for 'search')
- `outdatedOnly` (boolean, optional): Show only outdated packages (for 'search')

**Examples:**

```
Show database statistics
List top 50 outdated packages
Get details for the react package
Show dependencies for lodash
Search for packages with version 1.2.3
Search for TypeScript devDependencies
```

## Development

### Watch mode

```bash
npm run watch
```

### Testing with MCP Inspector

```bash
npx @modelcontextprotocol/inspector node build/index.js
```

## Environment Variables

Required environment variables:

- `GITHUB_TOKEN`: GitHub personal access token with repo and read:org permissions
- `GITHUB_BASE_URL`: GitHub Enterprise API base URL (e.g., https://github.example.com/api/v3)
- `GITHUB_ORG`: GitHub organization name to scan

Optional:

- `CONCURRENT_SCANS`: Number of concurrent scans (default: 20 in fast mode)
- `SKIP_ARCHIVED`: Skip archived repositories (default: true in fast mode)
- `SKIP_FORKS`: Skip forked repositories (default: true in fast mode)
- `REPORTS_DIR`: Directory to save reports (default: reports)

## Architecture

This MCP server wraps the existing GitHub Enterprise scanner CLI commands and exposes them as MCP tools. It communicates via stdio transport with MCP clients like Claude Desktop or VS Code.

## License

MIT
