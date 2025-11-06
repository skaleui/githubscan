#!/bin/bash
# Quick test script for the MCP server

echo "🧪 Testing GitHub Enterprise Scanner MCP Server"
echo "================================================"
echo ""

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Check if server is built
if [ ! -f "$SCRIPT_DIR/build/index.js" ]; then
    echo "❌ Server not built. Run: npm run build"
    exit 1
fi

echo "✅ Server build found"
echo ""

# Check for .env file
if [ ! -f "$SCRIPT_DIR/.env" ]; then
    echo "⚠️  No .env file found. Configuration may be incomplete."
    echo "   Run ./setup-vscode.sh or ./setup-claude.sh to configure."
    echo ""
fi

# Check if required env vars are set or in .env
if [ -f "$SCRIPT_DIR/.env" ]; then
    source "$SCRIPT_DIR/.env"
fi

if [ -z "$GITHUB_TOKEN" ]; then
    echo "⚠️  GITHUB_TOKEN not set"
else
    echo "✅ GITHUB_TOKEN configured"
fi

if [ -z "$GITHUB_BASE_URL" ]; then
    echo "⚠️  GITHUB_BASE_URL not set"
else
    echo "✅ GITHUB_BASE_URL configured: $GITHUB_BASE_URL"
fi

if [ -z "$GITHUB_ORG" ]; then
    echo "⚠️  GITHUB_ORG not set"
else
    echo "✅ GITHUB_ORG configured: $GITHUB_ORG"
fi

echo ""
echo "📋 Server Information:"
echo "   Version: 2.0.0"
echo "   Location: $SCRIPT_DIR/build/index.js"
echo "   Tools: scan_repositories, search_package, code_search, query_database"
echo ""

# Test if node can execute the server
echo "🚀 Testing server startup..."
echo "   (Press Ctrl+C after a few seconds if it hangs)"
echo ""

timeout 3 node "$SCRIPT_DIR/build/index.js" 2>&1 | head -10 || true

echo ""
echo "✨ Test complete!"
echo ""
echo "To use the MCP server:"
echo "1. For VS Code: Run ./setup-vscode.sh"
echo "2. For Claude Desktop: Run ./setup-claude.sh"
echo "3. For manual testing: npx @modelcontextprotocol/inspector node build/index.js"
