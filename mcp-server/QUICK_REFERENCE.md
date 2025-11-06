# 🚀 MCP Server Quick Reference

## One-Time Setup

### 1. Configure Environment

```bash
cd mcp-server
cp .env.example .env
# Edit .env with your GitHub token and API URL
```

### 2. Add to Claude Desktop

**Config File Location**:

- macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
- Windows: `%APPDATA%\Claude\claude_desktop_config.json`

**Add This** (update paths):

```json
{
  "mcpServers": {
    "github-scanner": {
      "command": "node",
      "args": ["/FULL/PATH/TO/mcp-server/build/index.js"],
      "env": {
        "GITHUB_TOKEN": "your_token_here",
        "GITHUB_API_URL": "https://github.company.com/api/v3"
      }
    }
  }
}
```

### 3. Restart Claude Desktop

## Using the Tools in Claude

Just ask Claude naturally! Examples:

### 📊 Scan Repositories

```
"Scan all repositories in our organization"
"Scan the top 50 repos with at least 10 stars"
```

### 🔍 Search for Packages

```
"Which repositories are using express?"
"Find all repos using lodash version 4.17.0"
```

### 💻 Code Search

```
"Show me all the places where react is imported"
"Find code that uses the axios package"
```

### 📈 Database Queries

```
"Show me the top 20 most used packages"
"What packages have security vulnerabilities?"
"Show statistics about our scans"
```

### 🔒 Security Analysis

```
"Analyze security vulnerabilities across all packages"
"Show critical security issues"
"Check security for the express package"
```

## Testing Tools

### Use MCP Inspector

```bash
cd mcp-server
npx @modelcontextprotocol/inspector node build/index.js
```

Opens web UI to test all tools interactively.

## Rebuilding (if you modify code)

```bash
cd mcp-server
npm run build
# Then restart Claude Desktop
```

## Common Issues

| Issue               | Solution                                               |
| ------------------- | ------------------------------------------------------ |
| Tools not showing   | Check Claude logs, verify absolute paths               |
| Permission errors   | `chmod 755 mcp-server/build/index.js`                  |
| GitHub API errors   | Verify `GITHUB_TOKEN` has `repo` and `read:org` scopes |
| Can't find database | Check `DATABASE_PATH` in config                        |

## File Locations

- **Server Code**: `mcp-server/src/index.ts`
- **Built Server**: `mcp-server/build/index.js`
- **Config Example**: `mcp-server/.env.example`
- **Setup Guide**: `mcp-server/SETUP_GUIDE.md`
- **Full Docs**: `mcp-server/README.md`

## Quick Commands

```bash
# Build server
cd mcp-server && npm run build

# Watch mode (auto-rebuild)
cd mcp-server && npm run watch

# Test server
cd mcp-server && npx @modelcontextprotocol/inspector node build/index.js

# Check build
ls -la mcp-server/build/index.js
```

## Status: ✅ Ready to Use!

The MCP server is built and ready. Just configure Claude Desktop and start using the tools!

---

**Need Help?** See `SETUP_GUIDE.md` for detailed instructions.
