# Quick Start: Scan from UI

## 🚀 How to Use

### 1. Start the Web App

```bash
cd web-app
npm run dev
```

Open browser: `http://localhost:3000`

### 2. Scan Repositories

Click the **"🔍 Scan Repositories"** button in the top-right corner

### 3. Wait for Completion

- Spinner shows during scan (1-5 minutes)
- Blue banner shows progress: "Initializing scan..." → "Scan completed! Reloading data..." → "Data updated successfully!"
- Dashboard automatically updates with latest data

### 4. Done!

Your dashboard now shows the latest package usage data from GitHub Enterprise.

---

## 📋 Button States

| State        | Appearance                   | Description                       |
| ------------ | ---------------------------- | --------------------------------- |
| **Ready**    | 🟢 Green "Scan Repositories" | Click to start scan               |
| **Scanning** | ⚪ Gray with spinner         | Scan in progress, button disabled |
| **Success**  | 🔵 Blue banner               | Scan completed, data reloaded     |
| **Error**    | 🔴 Red banner                | Scan failed, see error message    |

---

## ⚠️ Requirements

Before scanning, ensure:

1. ✅ `.env` file exists in project root
2. ✅ `GITHUB_TOKEN`, `GITHUB_BASE_URL`, `GITHUB_ORG` configured
3. ✅ GitHub token has `repo` and `read:org` permissions

---

## 🔧 Configuration

**Default Settings:**

- ✅ Fast mode enabled (10-20x faster)
- ✅ Cache preserved (incremental scans)
- ✅ Parallel processing (20 concurrent requests)
- ✅ Skip archived/forked repositories

**To modify**, edit the API call in `page.tsx`:

```typescript
body: JSON.stringify({
  fast: true,        // Fast mode
  clearCache: false, // Keep cache
}),
```

---

## 🐛 Troubleshooting

### Error: "Missing .env file"

**Fix**: Create `.env` in project root:

```env
GITHUB_TOKEN=your_token_here
GITHUB_BASE_URL=https://github.yourcompany.com/api/v3
GITHUB_ORG=your-organization
```

### Button Does Nothing

**Fix**:

1. Check browser console (F12 → Console)
2. Verify Next.js dev server is running
3. Hard refresh: Cmd+Shift+R (Mac) or Ctrl+Shift+R (Windows)

### Data Doesn't Update

**Fix**:

1. Check if file was created: `ls -l web-app/public/data/packages.db.json`
2. Hard refresh browser
3. Restart Next.js dev server

---

## 📊 What Gets Updated

After scan completes:

- ✅ `data/packages.db.json` (source database)
- ✅ `web-app/public/data/packages.db.json` (web copy)
- ✅ Dashboard statistics
- ✅ All charts and visualizations
- ✅ Package table data

---

## ⏱️ Expected Duration

| Repositories | Duration      |
| ------------ | ------------- |
| 10-50        | 10-30 seconds |
| 50-200       | 30-90 seconds |
| 200-500      | 2-4 minutes   |
| 500+         | 4-8 minutes   |

**Note**: First scan takes longer. Subsequent scans use cache and are much faster.

---

## 🎯 Tips

1. **First Scan**: Expect 3-5 minutes for initial setup
2. **Regular Updates**: Click "Scan Repositories" weekly to stay current
3. **Incremental Scans**: Don't clear cache unless troubleshooting
4. **Monitor Progress**: Watch blue status banner for updates
5. **Error Recovery**: Read red error banner for specific issues

---

## 📚 Full Documentation

For detailed information, see:

- **[SCAN_FROM_UI.md](./SCAN_FROM_UI.md)** - Complete feature documentation
- **[AUTO_LOAD_FEATURE.md](./AUTO_LOAD_FEATURE.md)** - Auto-load on startup
- **[PERFORMANCE_OPTIMIZATION.md](./PERFORMANCE_OPTIMIZATION.md)** - Speed optimization guide

---

**Quick Help**: If scan fails, check browser console (F12) and see error message in red banner.
