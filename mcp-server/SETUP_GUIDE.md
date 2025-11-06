# MCP Server Setup Guide

## Quick Start

The GitHub Enterprise Scanner MCP Server is now fully built and ready to use! Follow the steps below to integrate it with your AI assistant.

## Prerequisites

1. ✅ MCP server is built (build/index.js exists)
2. ✅ Dependencies are installed
3. Configure your environment variables

## Configuration

### 1. Set up Environment Variables

Copy the example environment file and configure it:

```bash
cd mcp-server
cp .env.example .env
```

Edit `.env` and add your values:

```bash
GITHUB_TOKEN=ghp_your_github_token_here
GITHUB_API_URL=https://github.yourcompany.com/api/v3
DATABASE_PATH=../scan-data.db
DEFAULT_ORG=your-org-name
```

### 2. Configure Claude Desktop

**macOS Location**: `~/Library/Application Support/Claude/claude_desktop_config.json`

**Windows Location**: `%APPDATA%\Claude\claude_desktop_config.json`

Add this configuration (update the path to match your system):

```json
{
  "mcpServers": {
    "github-scanner": {
      "command": "node",
      "args": [
        "/Users/skale08/workspace/abs/github/enterprise-github-scan/mcp-server/build/index.js"
      ],
      "env": {
        "GITHUB_TOKEN": "your_github_token_here",
        "GITHUB_API_URL": "https://github.yourcompany.com/api/v3",
        "DATABASE_PATH": "/Users/skale08/workspace/abs/github/enterprise-github-scan/scan-data.db"
      }
    }
  }
}
```

**After configuration:**

1. Restart Claude Desktop
2. You should see the MCP server tools available in Claude
3. Look for tools like "scan_repositories", "search_package", etc.

### 3. Configure VS Code Copilot (if using VS Code)

Create or edit `.vscode/mcp.json` in your workspace:

```json
{
  "mcpServers": {
    "github-scanner": {
      "type": "stdio",
      "command": "node",
      "args": [
        "/Users/skale08/workspace/abs/github/enterprise-github-scan/mcp-server/build/index.js"
      ],
      "env": {
        "GITHUB_TOKEN": "your_github_token_here",
        "GITHUB_API_URL": "https://github.yourcompany.com/api/v3"
      }
    }
  }
}
```

## Available Tools

Once configured, you can use these tools in your AI assistant:

### 1. **scan_repositories**

Scan all repositories for package usage

```
Example: "Scan the top 100 repositories in our organization"
```

### 2. **search_package**

Find which repositories use a specific package

```
Example: "Which repositories are using express?"
```

### 3. **code_search**

Search for actual code usage of a package

```
Example: "Show me all the places where lodash is imported"
```

### 4. **query_database**

Query the scan database for insights

```
Example: "Show me the top 20 most used packages"
Example: "What are the vulnerable packages?"
```

### 5. **analyze_security**

Analyze security vulnerabilities

```
Example: "Show all critical security vulnerabilities"
Example: "Analyze security issues for the express package"
```

## Testing the MCP Server

### Test with MCP Inspector

You can test the MCP server locally using the MCP Inspector:

```bash
cd mcp-server
npx @modelcontextprotocol/inspector node build/index.js
```

This will open a web interface where you can:

- See all available tools
- Test tool calls
- View responses
- Debug issues

### Manual Test

Test if the server starts correctly:

```bash
cd mcp-server
node build/index.js
```

The server should start and wait for stdio input. Press Ctrl+C to exit.

## Troubleshooting

### Server not showing up in Claude

1. Check the path in `claude_desktop_config.json` is absolute and correct
2. Verify the `build/index.js` file exists: `ls mcp-server/build/index.js`
3. Check Claude Desktop logs (Help → View Logs)
4. Restart Claude Desktop completely

### Environment variable errors

1. Make sure GITHUB_TOKEN has proper permissions:
   - `repo` (full repository access)
   - `read:org` (read organization data)
2. Verify GITHUB_API_URL is correct for your GitHub Enterprise instance
3. Check that the database path is writable

### Permission denied errors

Make sure the build script made index.js executable:

```bash
chmod 755 mcp-server/build/index.js
```

### Tools return errors

1. Verify the parent scanner CLI works:
   ```bash
   npm run cli -- scan --help
   ```
2. Check that the database exists and is accessible
3. Verify your GitHub token has the necessary permissions

## Development

### Watch Mode

For development, you can run TypeScript in watch mode:

```bash
cd mcp-server
npm run watch
```

### Rebuilding

After making changes to `src/index.ts`:

```bash
cd mcp-server
npm run build
```

Then restart Claude Desktop or VS Code to pick up changes.

## Next Steps

1. ✅ Configure your `.env` file with GitHub credentials
2. ✅ Add the MCP server to Claude Desktop config
3. ✅ Restart Claude Desktop
4. ✅ Test the tools by asking Claude to scan repositories
5. ✅ Use the web app to visualize the scan results

## Support

For issues or questions:

- Check the README.md for detailed tool documentation
- Review the .env.example for configuration options
- Test with MCP Inspector for debugging
- Check Claude Desktop logs for connection issues

---

**Status**: ✅ MCP Server is built and ready to use!
