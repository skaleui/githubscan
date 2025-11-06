# ✅ Commands Fixed!

## The Issue

The documentation referenced `npm run scanner` but the actual script name in `package.json` is different.

## ✅ Correct Commands

### Use These Commands:

```bash
# Fast scan (recommended - maximum speed)
npm run cli -- scan --fast

# Normal scan (uses your .env settings)
npm run cli -- scan

# Clear cache and rescan
npm run cli -- scan --clear-cache
```

### Or Use Development Mode (No Build Required):

```bash
# Fast scan in dev mode
npm run dev scan --fast

# Normal scan in dev mode
npm run dev scan
```

## 🚀 Try It Now

1. **Make sure your `.env` is configured:**

   ```bash
   GITHUB_TOKEN=your_token_here
   GITHUB_BASE_URL=https://github.company.com/api/v3
   GITHUB_ORG=your-org-name
   ```

2. **Run the fast scan:**
   ```bash
   npm run cli -- scan --fast
   ```

## 📚 Updated Documentation

All documentation files have been automatically updated:

- ✅ `PHASE2_QUICK_REF.md`
- ✅ `PHASE2_OPTIMIZATIONS.md`
- ✅ `PHASE2_IMPLEMENTATION_SUMMARY.md`
- ✅ `OPTIMIZATION_USAGE_GUIDE.md`
- ✅ `SPEED_OPTIMIZATION_GUIDE.md`

## 📋 New File Created

**`COMMANDS.md`** - Quick reference for all available commands

## 🎯 Quick Reference

| What You Want       | Command                                   |
| ------------------- | ----------------------------------------- |
| Fastest scan        | `npm run cli -- scan --fast`              |
| Normal scan         | `npm run cli -- scan`                     |
| Clear cache         | `npm run cli -- scan --clear-cache`       |
| Dev mode (no build) | `npm run dev scan --fast`                 |
| Search package      | `npm run cli -- search --package express` |
| Database stats      | `npm run cli -- db stats`                 |

---

**Ready to scan!** Just run:

```bash
npm run cli -- scan --fast
```
