# 🎯 Correct Commands Reference

## Available NPM Scripts

### Basic Commands

```bash
# Build the project
npm run build

# Run the CLI (after building)
npm start

# Development mode (no build required)
npm run dev

# Direct CLI access with arguments
npm run cli -- [command] [options]
```

## 🚀 Scanner Commands

### Quick Commands (Recommended)

```bash
# Fast scan (maximum speed with all optimizations)
npm run cli -- scan --fast

# Normal scan (uses .env configuration)
npm run cli -- scan

# Clear cache and rescan everything
npm run cli -- scan --clear-cache
```

### Development Commands (No Build Required)

```bash
# Fast scan in dev mode
npm run dev scan --fast

# Normal scan in dev mode
npm run dev scan

# Clear cache in dev mode
npm run dev scan --clear-cache
```

## 📋 Other Commands

### Search Commands

```bash
# Search for a specific package
npm run cli -- search --package express

# Search for package in code
npm run cli -- code-search --package lodash
```

### Database Commands

```bash
# Show database statistics
npm run cli -- db stats

# Show outdated packages
npm run cli -- db outdated

# Search packages in database
npm run cli -- db search --package react
```

## ⚡ Quick Start

**For fastest results, use:**

```bash
npm run cli -- scan --fast
```

## 💡 Tips

1. **Use `npm run dev`** during development (no build step)
2. **Use `npm run cli`** for production (builds first)
3. **Use `--fast` flag** for quickest scans
4. **Use `--clear-cache`** when changing filters

## 🔧 Environment Setup

Make sure your `.env` file is configured:

```bash
# Required
GITHUB_TOKEN=your_token_here
GITHUB_BASE_URL=https://github.company.com/api/v3
GITHUB_ORG=your-org-name

# Optimizations
CONCURRENT_SCANS=15
ENABLE_CACHE=true
SKIP_ARCHIVED=true
SKIP_FORKS=true
FILTER_LANGUAGES=JavaScript,TypeScript
```

Then run:

```bash
npm run cli -- scan --fast
```

---

**Note:** All documentation has been updated to use `npm run cli` instead of `npm run scanner`.
