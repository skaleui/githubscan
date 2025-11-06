#!/bin/bash

# GitHub Enterprise Scanner MCP Server - Claude Desktop Setup Script
# This script configures the MCP server for use with Claude Desktop

set -e

echo "🚀 GitHub Enterprise Scanner MCP Server - Claude Desktop Setup"
echo "==============================================================="
echo ""

# Determine the correct Claude Desktop config directory
if [ "$(uname)" == "Darwin" ]; then
    # macOS
    CLAUDE_CONFIG_DIR="$HOME/Library/Application Support/Claude"
elif [ "$(expr substr $(uname -s) 1 5)" == "Linux" ]; then
    # Linux
    CLAUDE_CONFIG_DIR="$HOME/.config/Claude"
else
    # Windows (Git Bash/WSL)
    CLAUDE_CONFIG_DIR="$APPDATA/Claude"
fi

CONFIG_FILE="$CLAUDE_CONFIG_DIR/claude_desktop_config.json"

echo "📁 Configuration directory: $CLAUDE_CONFIG_DIR"
echo ""

# Create the directory if it doesn't exist
mkdir -p "$CLAUDE_CONFIG_DIR"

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
echo "📄 Creating Claude Desktop configuration..."

# Check if config file exists and has existing servers
if [ -f "$CONFIG_FILE" ]; then
    echo "⚠️  Existing configuration found. Backing up..."
    cp "$CONFIG_FILE" "$CONFIG_FILE.backup.$(date +%Y%m%d_%H%M%S)"
    echo "✅ Backup created"
fi

# Create the Claude Desktop configuration
cat > "$CONFIG_FILE" << EOF
{
  "mcpServers": {
    "github-scanner": {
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

echo "✅ Configuration file created at: $CONFIG_FILE"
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
echo "1. Restart Claude Desktop completely"
echo "2. Open a new conversation"
echo "3. Try asking: 'Scan all repositories for package usage'"
echo ""
echo "Available MCP Tools:"
echo "  • scan_repositories - Scan all repos with fast mode (100-200x faster)"
echo "  • search_package - Find specific packages across repos"
echo "  • code_search - Search for code usage patterns"
echo "  • query_database - Query scan database (stats, outdated, search, etc.)"
echo ""
echo "Configuration file location:"
echo "  $CONFIG_FILE"
echo ""
echo "To test the server manually:"
echo "  cd $SCRIPT_DIR"
echo "  node build/index.js"
echo ""
echo "Happy scanning! 🚀"
