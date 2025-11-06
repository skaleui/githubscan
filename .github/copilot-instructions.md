# GitHub Enterprise Scanner MCP Server

This project contains an MCP (Model Context Protocol) server for the GitHub Enterprise package scanner functionality.

## Project Details
- **Type**: MCP Server
- **Language**: TypeScript
- **SDK**: @modelcontextprotocol/sdk
- **Transport**: stdio
- **Purpose**: Expose scanner tools via MCP protocol for AI assistants

## Project Structure
```
mcp-server/
├── src/
│   └── index.ts          # Main MCP server implementation
├── build/                # Compiled JavaScript output
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── README.md             # Usage documentation
└── .env.example          # Environment variable template
```

## Available Tools
1. **scan_repositories** - Scan all repos for package usage
2. **search_package** - Find specific package across repos
3. **code_search** - Search for code usage patterns
4. **query_database** - Query scan database for insights
5. **analyze_security** - Analyze security vulnerabilities

## Setup Instructions
1. Navigate to mcp-server directory
2. Run `npm install`
3. Run `npm run build`
4. Copy `.env.example` to `.env` and configure
5. Add to Claude Desktop or VS Code configuration

## Current Status
✅ Directory structure created
✅ Package.json and tsconfig configured
✅ Main server implementation complete
✅ README documentation created
⏳ Ready for dependency installation and testing
