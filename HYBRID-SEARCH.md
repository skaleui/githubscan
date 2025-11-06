# Hybrid Search Functionality

## Overview

The search functionality now uses a **hybrid approach** that provides immediate results from the local database while optionally updating data in the background from GitHub.

## How It Works

### 1. **Database-First Search** 🚀

- **Immediate Response**: Search results are returned instantly from the local database
- **No Rate Limits**: Database queries are fast and don't count against GitHub API limits
- **Historical Data**: Shows package usage based on previous scans

### 2. **Background GitHub Update** 🔄

- **Optional**: Runs automatically by default, can be disabled with `--no-background-search`
- **Non-Blocking**: GitHub search runs asynchronously without delaying report generation
- **Database Update**: Fresh results are automatically stored in the database for future queries

## Usage Examples

### Standard Hybrid Search (Default)

```bash
npm run cli search --package react --org your-org
```

- Returns database results immediately
- Starts GitHub search in background
- Updates database when background search completes

### Database-Only Search

```bash
npm run cli search --package react --org your-org --no-background-search
```

- Returns database results only
- No GitHub API calls
- Fastest option, uses no rate limits

### Force Fresh Search (Full GitHub Scan)

```bash
npm run cli scan --org your-org
```

- Always queries GitHub directly
- Updates entire database
- Use when you need the most current data

## Benefits

### ⚡ **Speed**

- Database queries return results in milliseconds
- No waiting for GitHub API responses
- Immediate report generation

### 🔒 **Rate Limit Friendly**

- Database searches don't consume GitHub API rate limits
- Background searches are optional
- Reduced API load on GitHub Enterprise

### 📊 **Best of Both Worlds**

- Get immediate results from cached data
- Automatically update with fresh data when possible
- Historical tracking of package usage over time

### 🎯 **Workflow Optimization**

- **Quick Checks**: Use database-only mode for rapid queries
- **Regular Updates**: Let background search keep data fresh
- **Deep Analysis**: Run full scans periodically for comprehensive updates

## Search Flow

```
User Request → Database Query → Immediate Report → Background GitHub Search → Database Update
     ↓              ↓                ↓                        ↓                    ↓
   ~0ms           ~10ms            ~100ms                  ~30s                 ~1s
```

## File Outputs

### Database Search Results

- File: `search-{package}-{timestamp}-db.json`
- Contains: Results from local database
- Speed: Instant

### GitHub Search Results

- File: `search-{package}-{timestamp}.json`
- Contains: Fresh results from GitHub (background)
- Speed: Depends on repository count and API limits

## Configuration

### Environment Variables

```bash
# Disable background search globally (optional)
BACKGROUND_SEARCH=false

# Adjust rate limiting for background searches
RATE_LIMIT_DELAY=1000
```

### Command Options

- `--no-background-search`: Disable background GitHub search for this query
- `--reports-dir`: Specify where reports are saved
- All standard search options still apply

## When to Use Each Mode

### Database-Only (`--no-background-search`)

- ✅ Quick status checks
- ✅ Repeated queries for same package
- ✅ Rate limit concerns
- ✅ Offline analysis

### Hybrid (Default)

- ✅ Regular package searches
- ✅ When you want current + fresh data
- ✅ Automated reporting
- ✅ Balanced speed and accuracy

### Full Scan (`scan` command)

- ✅ Initial setup
- ✅ Periodic comprehensive updates
- ✅ When database is empty
- ✅ Audit requirements

## Performance Comparison

| Mode          | Speed               | GitHub API Calls | Data Freshness | Use Case      |
| ------------- | ------------------- | ---------------- | -------------- | ------------- |
| Database-Only | ~10ms               | 0                | Historical     | Quick checks  |
| Hybrid        | ~100ms + background | Minimal          | Mixed          | Regular use   |
| Full Scan     | ~30s-5min           | Many             | Current        | Comprehensive |

This hybrid approach ensures you get the best performance for daily operations while keeping your data up-to-date automatically.
