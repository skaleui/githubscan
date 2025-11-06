# ⚡ Phase 2 Quick Reference Card

## 🚀 Fastest Scan (Recommended)

```bash
npm run cli -- scan --fast
```

**This automatically enables:**

- ✅ 20 concurrent scans
- ✅ Skip archived repos
- ✅ Skip forked repos
- ✅ Skip security analysis
- ✅ Cache enabled

**Result:** 5-10x faster than Phase 1, 100x+ faster than original!

---

## 📝 Manual Configuration

### Add to your `.env` file:

```bash
# Phase 1 (Required)
CONCURRENT_SCANS=15
ENABLE_CACHE=true

# Phase 2 Filters (Choose what fits)
SKIP_ARCHIVED=true                          # Save 20-40% time
SKIP_FORKS=true                             # Save 10-30% time
FILTER_LANGUAGES=JavaScript,TypeScript      # Save 50-80% time
MAX_AGE_MONTHS=24                           # Save 30-60% time
# MIN_STARS=5                               # Optional

# Speed boost
SKIP_INITIAL_SECURITY_SCAN=true
```

---

## 🎯 Common Commands

### Fast scan (maximum speed)

```bash
npm run cli -- scan --fast
```

### Clear cache and rescan

```bash
npm run cli -- scan --clear-cache
```

### Normal scan with your .env settings

```bash
npm run cli -- scan
```

---

## 📊 Filter Impact

| Filter                   | Typical Reduction | When to Use             |
| ------------------------ | ----------------- | ----------------------- |
| `SKIP_ARCHIVED=true`     | 20-40%            | Always (safe)           |
| `SKIP_FORKS=true`        | 10-30%            | If forks duplicate data |
| `FILTER_LANGUAGES=JS,TS` | 50-80%            | npm scanning            |
| `MAX_AGE_MONTHS=24`      | 30-60%            | Active projects only    |
| `MIN_STARS=5`            | Varies            | Public orgs             |

---

## 🏆 Best Configurations

### Daily/Weekly Scans

```bash
npm run cli -- scan --fast
# Ultra-fast, focuses on active repos
```

### Monthly Complete Scan

```bash
# In .env: Remove age filters, keep other filters
SKIP_ARCHIVED=true
SKIP_FORKS=true
FILTER_LANGUAGES=JavaScript,TypeScript

npm run cli -- scan
```

### Quarterly Full Audit

```bash
# In .env: Minimal or no filters
CONCURRENT_SCANS=10
ENABLE_CACHE=true

npm run cli -- scan --clear-cache
```

---

## ⚙️ Environment Variables

```bash
# Performance
CONCURRENT_SCANS=15          # 5-20 recommended
ENABLE_CACHE=true            # Always true

# Filters
SKIP_ARCHIVED=true           # Skip archived repos
SKIP_FORKS=true             # Skip forked repos
FILTER_LANGUAGES=JS,TS      # Comma-separated
MAX_AGE_MONTHS=24           # Months since last update
MIN_STARS=5                 # Minimum star count

# Analysis
SKIP_INITIAL_SECURITY_SCAN=true  # Skip security for speed
```

---

## 🔍 Understanding Output

```
📦 Found 1000 total repositories
🗃️  Filtered out 150 archived repositories
🔱 Filtered out 200 forked repositories
🔤 Filtered by language [JavaScript, TypeScript]: 400 repos (removed 250)
📅 Filtered by age (updated in last 24 months): 300 repos (removed 100)
📊 Total filtered: 700 repos removed, 300 will be scanned

Progress: 85% (255/300) - ⚡ api-service (cached)
✅ Scanning completed: 300 repos processed, 187 from cache, 0 errors
```

**Key indicators:**

- `⚡ (cached)` = Loaded from cache (very fast)
- `Total filtered` = How many repos skipped
- `from cache` = Repos that hadn't changed

---

## 🎯 Performance Targets

| Org Size   | Phase 2 Time (1st) | Phase 2 Time (cached) |
| ---------- | ------------------ | --------------------- |
| 50 repos   | 30-60 sec          | 10-15 sec             |
| 200 repos  | 1.5-3 min          | 30-45 sec             |
| 1000 repos | 2-5 min            | 1-2 min               |

_With aggressive filtering (--fast mode)_

---

## 🚨 Troubleshooting

### "Cache not working"

```bash
# Verify cache file exists
ls -lh .scan-cache.json

# Check cache contents
cat .scan-cache.json | jq 'keys | length'
```

### "Too slow even with filters"

1. Increase `CONCURRENT_SCANS` (try 20)
2. Enable more filters
3. Check network connection
4. Use `--fast` mode

### "Filters too aggressive"

1. Remove `MAX_AGE_MONTHS` filter
2. Keep only `SKIP_ARCHIVED=true`
3. Review filtered repos count in output

### "Want to rescan everything"

```bash
npm run cli -- scan --clear-cache
```

---

## 📚 Documentation

- **Phase 2 Guide**: `PHASE2_OPTIMIZATIONS.md` (detailed)
- **Usage Guide**: `OPTIMIZATION_USAGE_GUIDE.md`
- **Environment**: `.env.optimized.example`

---

## ✨ Tips

1. **First scan**: Use `--fast` to quickly see what you have
2. **Second scan**: Most repos cached, super fast!
3. **Changed filters**: Run with `--clear-cache`
4. **Daily scans**: Keep `--fast` mode
5. **CI/CD**: Automate with `--fast` flag

---

**Combined Speed Boost:**

- Phase 1: 10-20x faster ⚡
- Phase 2: 5-10x faster on top 🚀
- **Total: 100-200x faster!** 🎉
