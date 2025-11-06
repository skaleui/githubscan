# Scan Repositories from UI Feature

## Overview

You can now trigger GitHub Enterprise repository scans directly from the web UI with a single click. The scan runs in the background, automatically updates the database, and refreshes the dashboard with the latest data.

## Features

### 🔍 One-Click Scanning

- **"Scan Repositories" button** in the dashboard header
- Triggers a full GitHub Enterprise scan without leaving the UI
- Uses fast mode by default for optimal performance
- Real-time status updates during the scan

### 🔄 Auto-Reload After Scan

- Automatically copies updated database to web app
- Refreshes dashboard data without page reload
- Seamless transition from scan to updated visualizations

### 📊 Status Indicators

- **Scanning**: Animated spinner with progress messages
- **Success**: Blue notification banner with success message
- **Error**: Red notification banner with error details
- **Auto-dismiss**: Success messages clear after 3 seconds

## How It Works

### Architecture

```
User clicks "Scan Repositories"
         ↓
Frontend sends POST to /api/scan
         ↓
API spawns npm CLI process
         ↓
Scanner runs with --fast flag
         ↓
Generates packages.db.json
         ↓
API copies file to web-app/public/data/
         ↓
Frontend reloads /data/packages.db.json
         ↓
Dashboard updates with new data
```

### Technical Flow

1. **User Action**: Click "Scan Repositories" button
2. **API Request**: POST to `/api/scan` with options
3. **Process Spawn**: API spawns `npm run cli -- scan --fast`
4. **Scan Execution**: CLI scans GitHub Enterprise repositories
5. **Database Update**: Scanner writes to `data/packages.db.json`
6. **File Copy**: API copies database to `web-app/public/data/`
7. **Data Reload**: Frontend fetches updated JSON file
8. **UI Update**: Dashboard re-renders with new data

## UI Components

### Scan Button

Located in the dashboard header, next to "Load Different File":

```tsx
<button
  onClick={handleScanRepositories}
  disabled={scanning}
  className="bg-green-600 hover:bg-green-700 text-white"
>
  🔍 Scan Repositories
</button>
```

**States**:

- **Enabled**: Green button, search icon
- **Scanning**: Gray button, spinning loader, disabled
- **Post-scan**: Re-enabled after completion or error

### Status Messages

#### Success Message (Blue Banner)

```
ℹ️ Scan completed! Reloading data...
ℹ️ Data updated successfully!
```

#### Error Message (Red Banner)

```
⚠️ Missing .env file. Please configure GitHub Enterprise credentials.
⚠️ Scan failed: [error details]
```

## API Endpoint

### POST /api/scan

**Location**: `web-app/src/app/api/scan/route.ts`

**Request Body**:

```json
{
  "fast": true,
  "clearCache": false
}
```

**Options**:

- `fast` (boolean): Enable fast mode (parallel processing, skip security scans)
- `clearCache` (boolean): Clear cache before scanning (force full rescan)

**Response - Success**:

```json
{
  "success": true,
  "message": "Scan completed successfully",
  "output": "...console output...",
  "progressUpdates": [...]
}
```

**Response - Error**:

```json
{
  "success": false,
  "error": "Error message",
  "output": "...console output...",
  "exitCode": 1
}
```

**Configuration**:

```typescript
export const maxDuration = 300; // 5 minutes timeout
```

### Error Handling

#### Missing .env File

```json
{
  "success": false,
  "error": "Missing .env file. Please configure GitHub Enterprise credentials."
}
```

**Fix**: Create `.env` file in project root with:

```env
GITHUB_TOKEN=your_token_here
GITHUB_BASE_URL=https://your-github-enterprise.com/api/v3
GITHUB_ORG=your-organization
```

#### Process Spawn Error

```json
{
  "success": false,
  "error": "spawn npm ENOENT"
}
```

**Fix**: Ensure Node.js and npm are installed and in PATH

#### Scanner Exit Code ≠ 0

```json
{
  "success": false,
  "error": "Scan failed",
  "exitCode": 1
}
```

**Fix**: Check scanner logs for specific error details

## Frontend Implementation

### State Management

```typescript
const [scanning, setScanning] = useState(false);
const [scanStatus, setScanStatus] = useState<string>("");
const [scanError, setScanError] = useState<string | null>(null);
```

### Scan Handler

```typescript
const handleScanRepositories = useCallback(async () => {
  setScanning(true);
  setScanStatus("Initializing scan...");
  setScanError(null);

  try {
    const response = await fetch("/api/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fast: true, clearCache: false }),
    });

    const result = await response.json();

    if (result.success) {
      setScanStatus("Scan completed! Reloading data...");

      // Reload data after 1 second
      setTimeout(async () => {
        const dataResponse = await fetch("/data/packages.db.json");
        const rawData = await dataResponse.json();
        loadDataFromJson(rawData);
        setScanStatus("Data updated successfully!");

        // Clear status after 3 seconds
        setTimeout(() => {
          setScanStatus("");
          setScanning(false);
        }, 3000);
      }, 1000);
    } else {
      setScanError(result.error || "Scan failed");
      setScanning(false);
    }
  } catch (error) {
    setScanError(error.message);
    setScanning(false);
  }
}, [loadDataFromJson]);
```

## Configuration

### Default Options

**Fast Mode**: Enabled by default

- Parallel processing (20 concurrent requests)
- Skip security analysis
- Skip archived repositories
- Skip forks

**Cache**: Preserved by default

- Uses cached results for unchanged repositories
- Much faster for incremental scans
- Clear cache option available for full rescan

### Customization

To change default scan options, modify the API request in `handleScanRepositories`:

```typescript
body: JSON.stringify({
  fast: false,        // Disable fast mode
  clearCache: true,   // Clear cache before scan
}),
```

### Environment Variables

Required in project root `.env`:

```env
# GitHub Enterprise Configuration
GITHUB_TOKEN=ghp_xxxxxxxxxxxxx
GITHUB_BASE_URL=https://your-github.com/api/v3
GITHUB_ORG=your-organization

# Optional Performance Tuning
CONCURRENT_SCANS=10
SKIP_ARCHIVED=true
SKIP_FORKS=true
SKIP_INITIAL_SECURITY_SCAN=true
```

## Performance

### Scan Duration

| Repositories | Fast Mode | Normal Mode |
| ------------ | --------- | ----------- |
| 10-50        | 10-30s    | 1-3 min     |
| 50-200       | 30-90s    | 3-10 min    |
| 200-500      | 2-4 min   | 10-30 min   |
| 500+         | 4-8 min   | 30+ min     |

**Note**: Times vary based on repository size, network speed, and GitHub API rate limits.

### Optimization Tips

1. **Use Fast Mode**: 10-20x faster than normal mode
2. **Enable Caching**: Only scans changed repositories
3. **Filter Repositories**: Skip archived and forked repos
4. **Increase Concurrency**: Set `CONCURRENT_SCANS=20` or higher
5. **Incremental Scans**: Don't clear cache unless necessary

### File Size

After scan, `packages.db.json` size varies:

- Small org (10-50 repos): ~1-5 MB
- Medium org (50-200 repos): ~5-50 MB
- Large org (200-500 repos): ~50-150 MB
- Very large org (500+ repos): ~150+ MB

**Browser Impact**: Files over 100MB may take 5-10 seconds to load and parse.

## User Workflows

### Workflow 1: Initial Scan

1. Open web app (shows default data or upload prompt)
2. Click "Scan Repositories"
3. Wait for scan to complete (1-5 minutes)
4. Dashboard automatically updates with latest data

### Workflow 2: Refresh Scan

1. Dashboard showing existing data
2. Click "Scan Repositories" to update
3. Scanner uses cache, only checks changed repos
4. Dashboard updates in 30-60 seconds

### Workflow 3: Full Rescan

1. Need to bypass cache for troubleshooting
2. Modify API call to set `clearCache: true`
3. Click "Scan Repositories"
4. Scanner performs full scan (slower)
5. Dashboard updates with complete fresh data

### Workflow 4: Error Recovery

1. Scan fails with error message
2. Read error message in red banner
3. Fix issue (e.g., add .env file)
4. Dismiss error banner (click X)
5. Click "Scan Repositories" again

## Troubleshooting

### Button Not Working

**Symptom**: Clicking "Scan Repositories" does nothing

**Diagnosis**:

1. Open browser console (F12 → Console tab)
2. Look for JavaScript errors or network errors
3. Check Network tab for `/api/scan` request

**Solutions**:

- Check browser console for errors
- Verify API endpoint exists at `web-app/src/app/api/scan/route.ts`
- Ensure Next.js dev server is running
- Try hard refresh (Cmd+Shift+R / Ctrl+Shift+R)

### Scan Fails with 500 Error

**Symptom**: Red error banner shows "Scan failed"

**Common Causes**:

1. **Missing .env**: Create `.env` with GitHub credentials
2. **Invalid Token**: Check token has required permissions
3. **Network Issue**: Verify connection to GitHub Enterprise
4. **API Rate Limit**: Wait and retry, or increase token quota

**Debug Steps**:

```bash
# Test scanner CLI directly
cd /path/to/enterprise-github-scan
npm run cli -- scan --fast

# Check if .env exists
ls -la .env

# Verify .env contents
cat .env
```

### Data Doesn't Update After Scan

**Symptom**: Scan succeeds but dashboard shows old data

**Diagnosis**:

1. Check if `web-app/public/data/packages.db.json` was updated
2. Check browser Network tab for 304 (cached) response
3. Look for console errors during data reload

**Solutions**:

- Hard refresh browser (Cmd+Shift+R / Ctrl+Shift+R)
- Check file modification time: `ls -l web-app/public/data/packages.db.json`
- Clear browser cache
- Restart Next.js dev server

### Scan Takes Too Long

**Symptom**: Scan runs for 5+ minutes and times out

**Causes**:

- Large number of repositories
- Slow network connection
- GitHub API rate limiting
- Cache was cleared (forcing full scan)

**Solutions**:

- Increase timeout in `route.ts`: `export const maxDuration = 600;`
- Use fast mode (already default)
- Enable repository filtering (skip archived/forks)
- Increase concurrent requests: `CONCURRENT_SCANS=20`
- Let cache build up over multiple scans

### File Not Found in Public Directory

**Symptom**: Error "Default data file not found"

**Fix**:

```bash
# Copy database to public directory
mkdir -p web-app/public/data
cp data/packages.db.json web-app/public/data/

# Verify file exists
ls -l web-app/public/data/packages.db.json
```

## Security Considerations

### GitHub Token Security

- **Never commit** `.env` file to version control
- Use **personal access tokens** with minimum required scopes
- Rotate tokens regularly
- Use different tokens for dev/prod environments

### API Endpoint Security

- API runs on **server-side only** (Next.js API route)
- GitHub token **never exposed** to browser
- Consider adding **authentication** for production
- Implement **rate limiting** to prevent abuse
- Monitor **logs** for suspicious activity

### Production Deployment

For production, consider:

1. **Authentication**: Require login to trigger scans
2. **Authorization**: Restrict to admins only
3. **Rate Limiting**: Max 1 scan per 5 minutes per user
4. **Queue System**: Background job processing for long scans
5. **Webhooks**: Auto-trigger scans on repository changes

## Advanced Features

### Custom Scan Options

Modify the scan button to allow user configuration:

```tsx
const [scanOptions, setScanOptions] = useState({
  fast: true,
  clearCache: false,
});

<button onClick={() => handleScanRepositories(scanOptions)}>
  Scan Repositories
</button>;
```

### Progress Bar

Track scan progress with Server-Sent Events:

```typescript
// In route.ts, stream progress
scanProcess.stdout?.on("data", (data) => {
  // Send SSE events to client
  // Client updates progress bar
});
```

### Scheduled Scans

Auto-scan on schedule using cron jobs:

```bash
# Add to crontab
0 */6 * * * cd /path/to/project && npm run cli -- scan --fast
```

### Notifications

Add browser notifications when scan completes:

```typescript
if (result.success && "Notification" in window) {
  new Notification("Scan Complete", {
    body: "Repository scan finished successfully!",
    icon: "/icon.png",
  });
}
```

## Testing

### Manual Testing

1. **Test Basic Scan**:

   - Click "Scan Repositories"
   - Verify button becomes disabled with spinner
   - Wait for completion
   - Verify success message appears
   - Verify data updates

2. **Test Error Handling**:

   - Rename `.env` to `.env.backup`
   - Click "Scan Repositories"
   - Verify error message appears
   - Restore `.env` file
   - Verify scan works again

3. **Test Data Reload**:
   - Note current package count
   - Run scan
   - Verify package count updates
   - Verify charts update with new data

### Automated Testing (Future)

```typescript
describe("Scan Feature", () => {
  it("should trigger scan on button click", async () => {
    const { getByText } = render(<Dashboard />);
    const button = getByText("Scan Repositories");

    fireEvent.click(button);

    expect(button).toBeDisabled();
    expect(getByText("Scanning...")).toBeInTheDocument();
  });

  it("should show error on scan failure", async () => {
    mockFetch.mockRejectedValueOnce(new Error("Scan failed"));

    const { getByText } = render(<Dashboard />);
    fireEvent.click(getByText("Scan Repositories"));

    await waitFor(() => {
      expect(getByText(/Scan failed/)).toBeInTheDocument();
    });
  });
});
```

## Monitoring

### Log Files

Check logs during scan:

```bash
# API logs (Next.js console)
cd web-app
npm run dev
# Watch for [SCAN] log messages

# Scanner logs (CLI output)
cd /path/to/enterprise-github-scan
npm run cli -- scan --fast
```

### Metrics to Track

- **Scan duration**: Time from start to completion
- **Success rate**: % of scans that complete successfully
- **Error rate**: % of scans that fail
- **Data size**: Growth of packages.db.json over time
- **API response time**: How long API calls take

## Future Enhancements

### Planned Features

1. **Real-time Progress**: Live progress bar with % complete
2. **Scan History**: View past scans with timestamps
3. **Diff View**: Compare current vs previous scan results
4. **Selective Scan**: Choose specific repositories to scan
5. **Background Jobs**: Long scans run in background queue
6. **Email Notifications**: Get notified when scan completes
7. **Scan Scheduler**: Configure auto-scans daily/weekly
8. **Export Scan Logs**: Download scan output for debugging

### Potential Improvements

- Use **WebSockets** for real-time progress streaming
- Implement **queuing system** (BullMQ, Redis) for long scans
- Add **scan history database** to track changes over time
- Create **admin panel** for scan configuration
- Build **dashboard widget** showing scan status

---

**Status**: ✅ Fully Implemented
**Version**: 3.1.0
**Last Updated**: November 4, 2025
**Feature**: Scan repositories from UI with auto-reload
