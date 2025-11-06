#!/bin/bash

# GitHub Enterprise Scanner MCP Server - VS Code Setup Script
# This script configures the MCP server for use with GitHub Copilot in VS Code

set -e

echo "🚀 GitHub Enterprise Scanner MCP Server - VS Code Setup"
echo "=========================================================="
echo ""

# Determine the correct VS Code config directory
if [ -d "$HOME/.config/Code/User" ]; then
    VSCODE_DIR="$HOME/.config/Code/User"
    VSCODE_TYPE="VS Code"
elif [ -d "$HOME/.config/Code - Insiders/User" ]; then
    VSCODE_DIR="$HOME/.config/Code - Insiders/User"
    VSCODE_TYPE="VS Code Insiders"
elif [ -d "$HOME/Library/Application Support/Code/User" ]; then
    VSCODE_DIR="$HOME/Library/Application Support/Code/User"
    VSCODE_TYPE="VS Code (macOS)"
elif [ -d "$HOME/Library/Application Support/Code - Insiders/User" ]; then
    VSCODE_DIR="$HOME/Library/Application Support/Code - Insiders/User"
    VSCODE_TYPE="VS Code Insiders (macOS)"
else
    echo "❌ Could not find VS Code configuration directory"
    echo "Please ensure VS Code is installed and run at least once"
    exit 1
fi

echo "✅ Found $VSCODE_TYPE at: $VSCODE_DIR"
echo ""

# Create the MCP configuration directory
MCP_DIR="$VSCODE_DIR/globalStorage/copilot-mcp"
mkdir -p "$MCP_DIR"
echo "✅ Created MCP configuration directory"
echo ""

# Get the absolute path to the built MCP server
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
MCP_SERVER_PATH="$SCRIPT_DIR/build/index.js"

# Check if the server is built
if [ ! -f "$MCP_SERVER_PATH" ]; then
    echo "⚠️  MCP server not built yet. Building now..."
    npm run build
    echo "✅ Build complete"
    echo ""
fi

# Prompt for environment variables
echo "📝 Configuration Setup"
echo "----------------------"
echo ""
echo "Please provide the following information:"
echo ""

read -p "GitHub Personal Access Token: " GITHUB_TOKEN
read -p "GitHub Enterprise Base URL (e.g., https://github.example.com/api/v3): " GITHUB_BASE_URL
read -p "GitHub Organization Name: " GITHUB_ORG
echo ""

# Optional variables with defaults
read -p "Concurrent Scans (default: 20): " CONCURRENT_SCANS
CONCURRENT_SCANS=${CONCURRENT_SCANS:-20}

read -p "Skip Archived Repos? (true/false, default: true): " SKIP_ARCHIVED
SKIP_ARCHIVED=${SKIP_ARCHIVED:-true}

read -p "Skip Forked Repos? (true/false, default: true): " SKIP_FORKS
SKIP_FORKS=${SKIP_FORKS:-true}

read -p "Reports Directory (default: reports): " REPORTS_DIR
REPORTS_DIR=${REPORTS_DIR:-reports}

echo ""
echo "📄 Creating mcp.json configuration..."

# Create the mcp.json configuration
cat > "$MCP_DIR/mcp.json" << EOF
{
  "mcpServers": {
    "github-scanner": {
      "type": "stdio",
      "command": "node",
      "args": [
        "$MCP_SERVER_PATH"
      ],
      "env": {
        "GITHUB_TOKEN": "$GITHUB_TOKEN",
        "GITHUB_BASE_URL": "$GITHUB_BASE_URL",
        "GITHUB_ORG": "$GITHUB_ORG",
        "CONCURRENT_SCANS": "$CONCURRENT_SCANS",
        "SKIP_ARCHIVED": "$SKIP_ARCHIVED",
        "SKIP_FORKS": "$SKIP_FORKS",
        "REPORTS_DIR": "$REPORTS_DIR"
      }
    }
  }
}
EOF

echo "✅ Configuration file created at: $MCP_DIR/mcp.json"
echo ""

# Also create a .env file for local testing
echo "📄 Creating .env file for local testing..."
cat > "$SCRIPT_DIR/.env" << EOF
GITHUB_TOKEN=$GITHUB_TOKEN
GITHUB_BASE_URL=$GITHUB_BASE_URL
GITHUB_ORG=$GITHUB_ORG
CONCURRENT_SCANS=$CONCURRENT_SCANS
SKIP_ARCHIVED=$SKIP_ARCHIVED
SKIP_FORKS=$SKIP_FORKS
REPORTS_DIR=$REPORTS_DIR
EOF

echo "✅ .env file created for local testing"
echo ""

echo "🎉 Setup Complete!"
echo "=================="
echo ""
echo "Next steps:"
echo "1. Restart VS Code completely (Cmd+Q and reopen)"
echo "2. Open GitHub Copilot Chat"
echo "3. Try asking: 'Scan all repositories for package usage'"
echo ""
echo "Available MCP Tools:"
echo "  • scan_repositories - Scan all repos with fast mode (100-200x faster)"
echo "  • search_package - Find specific packages across repos"
echo "  • code_search - Search for code usage patterns"
echo "  • query_database - Query scan database (stats, outdated, search, etc.)"
echo ""
echo "Configuration file location:"
echo "  $MCP_DIR/mcp.json"
echo ""
echo "To test the server manually:"
echo "  cd $SCRIPT_DIR"
echo "  node build/index.js"
echo ""
echo "Happy scanning! 🚀"
